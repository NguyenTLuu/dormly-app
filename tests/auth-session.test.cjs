const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { setImmediate: nextTurn } = require('node:timers/promises');
const { AxiosError, isCancel } = require('axios');
const React = require('react');
const ts = require('typescript');

function token(userId, roles, exp = 4_102_444_800) {
    const body = { id: userId, sub: userId + '@example.com', roles, exp };
    return 'e30.' + Buffer.from(JSON.stringify(body)).toString('base64url') + '.test';
}

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });
    return { promise, resolve };
}

function response(config, data) {
    return { config, data, status: 200, statusText: 'OK', headers: {} };
}

function httpError(config, status) {
    return new AxiosError('HTTP ' + status, undefined, config, undefined, {
        ...response(config), status,
    });
}

function loadApp(mocks) {
    const cache = new Map();
    return function load(file) {
        if (cache.has(file)) return cache.get(file);
        const source = ts.transpileModule(readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022,
                jsx: ts.JsxEmit.ReactJSX,
            },
        }).outputText;
        const exports = {};
        cache.set(file, exports);
        new Function('exports', 'require', 'process', source)(
            exports,
            (name) => {
                if (name in mocks) return mocks[name];
                if (name.startsWith('@/')) {
                    const path = 'src/' + name.slice(2);
                    return load(path + (path.endsWith('/AuthProvider') ? '.tsx' : '.ts'));
                }
                if (name.startsWith('.')) return load(resolve(file, '..', name + '.ts'));
                return require(name);
            },
            { env: { EXPO_PUBLIC_API_URL: 'https://example.test' } }
        );
        return exports;
    };
}

function authHarness(storedToken = null, identity = null) {
    const state = [];
    const effects = [];
    const calls = [];
    let slot = 0;
    let hookMounted = false;
    const load = loadApp({
        '@/services/storage/authStorage': {
            authStorage: {
                getAccessToken: async () => storedToken,
                getIdentity: async () => identity,
                saveAccessToken: async (value) => { storedToken = value; },
                saveIdentity: async (value) => { identity = value; },
                clear: async () => {
                    calls.push('storage.clear');
                    storedToken = identity = null;
                },
            },
        },
        '@/providers/queryClient': {
            queryClient: { clear: () => { calls.push('queryClient.clear'); } },
        },
        react: {
            ...React,
            useState(initial) {
                const index = slot++;
                if (!(index in state)) state[index] = initial;
                return [state[index], (next) => { state[index] = next; }];
            },
            useEffect(fn) { if (!hookMounted) effects.push(fn); },
            useMemo: (fn) => fn(),
            useCallback: (fn) => fn,
        },
    });
    const { AuthProvider } = load('src/providers/AuthProvider.tsx');
    const { axiosClient, publicAxios } = load('src/services/api/axiosClient.ts');
    const render = () => {
        slot = 0;
        const value = AuthProvider({}).props.value;
        hookMounted = true;
        return value;
    };
    return {
        render,
        axiosClient,
        publicAxios,
        calls,
        stored: () => ({ token: storedToken, identity }),
        async mount() {
            assert.equal(render().isBootstrapping, true);
            effects.forEach((start) => start());
            await nextTurn();
            return render();
        },
    };
}

test('restored session uses current JWT roles rather than stale persisted grants', async () => {
    const h = authHarness(token('alex', []), { fullName: 'Alex', roles: ['ADMIN'] });
    const auth = await h.mount();
    assert.equal(auth.isAuthenticated, true);
    assert.equal(auth.isBootstrapping, false);
    assert.equal(auth.session.fullName, 'Alex');
    assert.deepEqual(auth.session.roles, []);
    assert.equal(auth.hasRole('ADMIN'), false);
});

test('bootstrap refresh restores the JWT roles and preserves same-account profile metadata', async () => {
    const renewed = token('alex', ['ROLE_USER']);
    const h = authHarness(token('alex', ['ADMIN'], 1), { fullName: 'Alex', roles: ['ADMIN'] });
    h.publicAxios.defaults.adapter = async (config) => {
        assert.equal(config.url, '/api/v1/auth/refresh');
        assert.equal(config.withCredentials, true);
        assert.equal(config.headers.Authorization, undefined);
        return response(config, { result: { accessToken: renewed } });
    };
    const auth = await h.mount();
    assert.equal(auth.hasRole('USER'), true);
    assert.equal(auth.hasRole('ADMIN'), false);
    assert.equal(auth.session.accessToken, renewed);
    assert.deepEqual(h.stored().identity, {
        userId: 'alex', fullName: 'Alex', roles: ['ROLE_USER'],
    });
});

test('bootstrap without credentials returns to guest when cookie refresh fails', async () => {
    const h = authHarness();
    h.publicAxios.defaults.adapter = async (config) => { throw httpError(config, 401); };
    const auth = await h.mount();
    assert.equal(auth.isBootstrapping, false);
    assert.equal(auth.session, null);
    assert.deepEqual(h.calls, ['queryClient.clear', 'storage.clear']);
});

test('concurrent and delayed protected 401s reuse one refresh and publish the new role', async () => {
    const old = token('alex', ['ADMIN']);
    const fresh = token('alex', ['STAFF']);
    const h = authHarness(old, { fullName: 'Alex' });
    const pending = deferred();
    const refreshing = deferred();
    const late = deferred();
    let renewals = 0;
    await h.mount();
    h.publicAxios.defaults.adapter = async (config) => {
        renewals++;
        refreshing.resolve();
        await pending.promise;
        return response(config, { result: { accessToken: fresh } });
    };
    h.axiosClient.defaults.adapter = async (config) => {
        if (config.headers.Authorization === 'Bearer ' + old) {
            if (config.url === '/late') await late.promise;
            throw httpError(config, 401);
        }
        assert.equal(config.headers.Authorization, 'Bearer ' + fresh);
        return response(config, config.url);
    };
    const requests = ['/one', '/two', '/late'].map((url) => h.axiosClient.get(url));
    await refreshing.promise;
    await nextTurn();
    pending.resolve();
    await Promise.all(requests.slice(0, 2));
    late.resolve();
    assert.deepEqual((await Promise.all(requests)).map(({ data }) => data), ['/one', '/two', '/late']);
    assert.equal(renewals, 1);
    assert.equal(h.render().hasRole('STAFF'), true);
    assert.equal(h.render().hasRole('ADMIN'), false);
    assert.deepEqual(h.calls, []);
});

test('403 stays authoritative and failed refresh clears the session once for concurrent 401s', async () => {
    const h = authHarness(token('alex', ['ADMIN']));
    await h.mount();
    let renewals = 0;
    h.publicAxios.defaults.adapter = async (config) => {
        renewals++;
        throw httpError(config, 401);
    };
    h.axiosClient.defaults.adapter = async (config) => {
        throw httpError(config, config.url === '/restricted' ? 403 : 401);
    };
    await assert.rejects(h.axiosClient.get('/restricted'), (error) => error.response?.status === 403);
    assert.equal(renewals, 0);
    assert.equal(h.render().isAuthenticated, true);
    assert.deepEqual(
        (await Promise.allSettled([h.axiosClient.get('/one'), h.axiosClient.get('/two')]))
            .map(({ status }) => status),
        ['rejected', 'rejected']
    );
    assert.equal(renewals, 1);
    assert.equal(h.render().session, null);
    assert.deepEqual(h.calls, ['queryClient.clear', 'storage.clear']);
    assert.equal(h.stored().token, null);
});

test('a second 401 after retry is returned without another refresh', async () => {
    const h = authHarness(token('alex', ['USER']));
    await h.mount();
    let renewals = 0;
    let attempts = 0;
    h.publicAxios.defaults.adapter = async (config) => {
        renewals++;
        return response(config, { result: { accessToken: token('alex', ['STAFF']) } });
    };
    h.axiosClient.defaults.adapter = async (config) => {
        attempts++;
        throw httpError(config, 401);
    };
    await assert.rejects(h.axiosClient.get('/self'), (error) => error.response?.status === 401);
    assert.equal(renewals, 1);
    assert.equal(attempts, 2);
    assert.equal(h.render().hasRole('STAFF'), true);
});

test('logout invalidates a pending refresh before its response and orders the next login cookie', async () => {
    const old = token('alex', ['ADMIN']);
    const h = authHarness(old, { fullName: 'Alex' });
    const refreshing = deferred();
    const pending = deferred();
    await h.mount();
    h.publicAxios.defaults.adapter = async (config) => {
        h.calls.push(config.url);
        if (config.url.endsWith('/refresh')) {
            refreshing.resolve();
            await pending.promise;
            return response(config, { result: { accessToken: token('alex', ['STAFF']) } });
        }
        if (config.url.endsWith('/logout')) {
            assert.equal(config.headers.Authorization, 'Bearer ' + old);
            return response(config);
        }
        return response(config, { result: { accessToken: token('blair', ['USER']) } });
    };
    let protectedCalls = 0;
    h.axiosClient.defaults.adapter = async (config) => {
        protectedCalls++;
        throw httpError(config, 401);
    };
    const original = assert.rejects(h.axiosClient.get('/old-request'));
    await refreshing.promise;
    const signingOut = h.render().signOut();
    const signingIn = h.render().signIn({ email: 'blair@example.com', password: 'test' });
    await nextTurn();
    assert.equal(h.render().session, null);
    assert.equal(h.stored().token, null);
    pending.resolve();
    await Promise.all([signingOut, signingIn, original]);
    assert.equal(protectedCalls, 1);
    assert.deepEqual(h.calls.filter((name) => name.startsWith('/api/')), [
        '/api/v1/auth/refresh', '/api/v1/auth/logout', '/api/v1/auth/login',
    ]);
    assert.equal(h.render().session.userId, 'blair');
    assert.equal(h.render().session.fullName, undefined);
    assert.equal(h.render().hasRole('ADMIN'), false);
});

test('Student Profile scrolls its logout button and the shared centered confirmation logs out once', async () => {
    const h = authHarness(token('alex', ['USER']));
    const auth = await h.mount();
    const responsePending = deferred();
    const logoutRequest = deferred();
    let requests = 0;
    h.publicAxios.defaults.adapter = async (config) => {
        assert.equal(config.url, '/api/v1/auth/logout');
        requests++;
        logoutRequest.resolve();
        await responsePending.promise;
        return response(config);
    };
    const surfaceMocks = Object.fromEntries([
        'layout/header/HeaderChrome', 'layout/header/DormlyHeader',
        'data-display/ActionRow', 'data-display/InfoRow', 'data-display/StatusBadge',
        'ui/SectionCard',
    ].map((path) => ['@/components/' + path, { default: path.split('/').at(-1) }]));
    const icons = Object.fromEntries([
        'AntDesign', 'Entypo', 'Feather', 'FontAwesome', 'FontAwesome5', 'FontAwesome6',
        'Ionicons', 'MaterialCommunityIcons', 'SimpleLineIcons',
    ].map((name) => ['@expo/vector-icons/' + name, { default: name }]));
    const screenState = [];
    let stateIndex = 0;
    const confirmed = { current: false };
    const load = loadApp({
        ...surfaceMocks,
        ...icons,
        react: {
            useState(initial) {
                const index = stateIndex++;
                if (!(index in screenState)) screenState[index] = initial;
                return [screenState[index], (next) => { screenState[index] = next; }];
            },
            useRef: () => confirmed,
        },
        'react-native': { StatusBar: 'StatusBar', Text: 'Text', TouchableOpacity: 'TouchableOpacity', View: 'View' },
        'expo-image': { Image: 'Image' },
        'expo-router': { Link: 'Link', useRouter: () => ({}) },
        'sonner-native': {},
        '@tanstack/react-query': { useQuery: () => ({}), useMutation: () => ({}), useQueryClient: () => ({}) },
        '@/providers/AuthProvider': { useAuth: () => auth },
        '@/components/ui/ActionButton': { __esModule: true, default: 'ActionButton', LabeledButton: 'LabeledButton' },
        '@/components/forms/FormSheet': { __esModule: true, default: 'FormSheet' },
        '@/features/account/components/LogoutButton': { __esModule: true, default: 'LogoutButton' },
        '@/components/layout/header/HeaderScrollView': { HeaderScrollView: 'HeaderScrollView' },
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'ScrollHeaderScope' },
        '@/features/account/student-profile.api': {},
        '@/features/account/student-contact.utils': {},
        '@/features/account/components': { StudentProfileEditModal: 'StudentProfileEditModal' },
        '@/features/room-assignments/hooks/useStudentRoomOverview': { useStudentRoomOverview: () => ({}) },
        '@/assets/icons/user-icon.png': 1,
        '@/assets/icons/door-icon.png': 2,
    });
    const ProfileScreen = load('src/features/account/screens/StudentProfileScreen.tsx').default;
    const LogoutButton = load('src/features/account/components/LogoutButton.tsx').default;
    function collect(tree) {
        const nodes = [];
        function visit(node) {
            if (!React.isValidElement(node)) return;
            nodes.push(node);
            React.Children.forEach(node.props.children, visit);
        }
        visit(tree);
        return nodes;
    }
    const nodes = collect(ProfileScreen());
    const scroll = nodes.find((node) => node.type === 'HeaderScrollView');
    assert.equal(scroll.props.keyboardShouldPersistTaps, 'handled');
    const entry = collect(scroll).find((node) => node.type === 'LogoutButton');
    assert.equal(entry.props.onSignOut, auth.signOut);
    screenState.length = 0;
    function renderLogout() {
        stateIndex = 0;
        return collect(LogoutButton(entry.props));
    }
    const logout = renderLogout().find((node) => node.type === 'ActionButton' && node.props.label === 'Log out');
    assert.equal(logout.props.size, 'form');
    assert.equal(logout.props.colorStyle, 'saturated');
    assert.equal(logout.props.colorFamily, 'red');
    function sheet() {
        return renderLogout().find((node) => node.type === 'FormSheet');
    }
    logout.props.onPress();
    let confirmation = sheet();
    assert.equal(confirmation.props.title, 'Log out?');
    assert.equal(confirmation.props.centered, true);
    assert.equal(h.render().isAuthenticated, true);
    const cancel = React.Children.toArray(confirmation.props.footer.props.children)
        .find((node) => node.props.label === 'Cancel');
    cancel.props.onPress();
    assert.equal(sheet(), undefined);
    assert.equal(requests, 0);
    assert.equal(h.render().isAuthenticated, true);

    logout.props.onPress();
    confirmation = sheet();
    const confirm = React.Children.toArray(confirmation.props.footer.props.children)
        .find((node) => node.props.label === 'Log out');
    try {
        confirm.props.onPress();
        confirm.props.onPress();
        await logoutRequest.promise;
        assert.equal(h.render().isAuthenticated, false);
        assert.equal(h.stored().token, null);
        assert.equal(requests, 1);
    } finally {
        responsePending.resolve();
    }
});

test('late success or 401 from a previous account cannot update or refresh its replacement', async () => {
    const h = authHarness(token('alex', ['ADMIN']), { fullName: 'Alex' });
    const sent = deferred();
    const pending = deferred();
    let requests = 0;
    const alex = await h.mount();
    h.axiosClient.defaults.adapter = async (config) => {
        if (++requests === 2) sent.resolve();
        await pending.promise;
        if (config.url === '/old-401') throw httpError(config, 401);
        return response(config, 'old-data');
    };
    h.publicAxios.defaults.adapter = async (config) => {
        assert.equal(config.url, '/api/v1/auth/login');
        return response(config, { result: { accessToken: token('blair', ['USER']) } });
    };
    const success = assert.rejects(h.axiosClient.get('/old-read'), isCancel);
    const failure = assert.rejects(h.axiosClient.get('/old-401'));
    await sent.promise;
    await h.render().signIn({ email: 'blair@example.com', password: 'test' });
    await alex.updateProfileName('Old account name');
    pending.resolve();
    await Promise.all([success, failure]);
    assert.equal(requests, 2);
    assert.equal(h.render().session.userId, 'blair');
    assert.equal(h.stored().identity.fullName, undefined);
    assert.deepEqual(h.calls, ['queryClient.clear']);
});

test('refresh cannot change the identity of an existing account', async () => {
    const h = authHarness(token('alex', ['USER']));
    await h.mount();
    h.publicAxios.defaults.adapter = async (config) =>
        response(config, { result: { accessToken: token('blair', ['ADMIN']) } });
    h.axiosClient.defaults.adapter = async (config) => { throw httpError(config, 401); };
    await assert.rejects(h.axiosClient.get('/self'), /different account/);
    assert.equal(h.render().session, null);
    assert.equal(h.stored().token, null);
});

test('root stack and entry preserve guest, student, operator, admin and mixed-role routes', () => {
    const { renderToStaticMarkup } = require('react-dom/server');
    const box = ({ children }) => React.createElement('div', null, children);
    const Stack = Object.assign(box, {
        Screen: ({ name }) => React.createElement('span', { 'data-route': name }),
        Protected: ({ guard, children }) => guard ? children : null,
    });
    const student = ['student', '(user)', 'student-request-details', 'student-profile-details', 'student-services'];
    const operations = ['operations', '(operator)/admin/system', 'dashboard', '(admin)', 'manager-details', 'manager-dashboard-details', 'manager-settings-details', 'admin-details'];
    const admin = ['admin', '(admin-console)'];
    const cases = [
        [null, ['(auth)'], '/(auth)/login'],
        [['ROLE_USER'], student, '/student/home'],
        [['STAFF'], operations, '/operations/dashboard'],
        [['ADMIN'], [...operations, ...admin], '/operations/dashboard'],
        [['USER', 'ADMIN'], [...student, ...operations, ...admin], '/operations/dashboard'],
        [['MANAGER'], [], null],
    ];
    const { hasAnyRole } = require('../src/permissions/routePolicy.ts');
    for (const [roles, routes, destination] of cases) {
        const load = loadApp({
            '@/global.css': {},
            '@/providers/AuthProvider': {
                AuthProvider: box,
                useAuth: () => ({
                    isAuthenticated: roles !== null,
                    isBootstrapping: false,
                    hasRole: (...allowed) => hasAnyRole(roles ?? [], allowed),
                }),
            },
            '@/providers/AppNotificationsProvider': { AppNotificationsProvider: box },
            '@/providers/queryClient': {},
            '@tanstack/react-query': { QueryClientProvider: box },
            'expo-router': {
                Stack,
                Redirect: ({ href }) => React.createElement('a', { href }),
            },
            'expo-router/react-navigation': { ThemeProvider: box },
            'react-native': { View: box, Text: box },
            'react-native-gesture-handler': { GestureHandlerRootView: box },
            'react-native-keyboard-controller': { KeyboardProvider: box },
            'sonner-native': { Toaster: () => null },
            '@/components/ui/ActionButton': { ButtonLabel: box, LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock(box, box) },
        });
        const layout = renderToStaticMarkup(React.createElement(load('src/app/_layout.tsx').default));
        const entry = renderToStaticMarkup(React.createElement(load('src/app/index.tsx').default));
        assert.deepEqual([...layout.matchAll(/data-route="([^"]+)"/g)].map((m) => m[1]), [...routes, 'index']);
        if (destination) assert.ok(entry.includes(`href="${destination}"`));
        else assert.match(entry, /does not have a supported role/);
    }
});
