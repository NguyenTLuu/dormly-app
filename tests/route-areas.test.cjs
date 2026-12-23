const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const React = require('react');
const ts = require('typescript');
const { getRoutes } = require('expo-router/build/getRoutesCore');
const { getReactNavigationConfig } = require('expo-router/build/getReactNavigationConfig');
const { getStateFromPath } = require('expo-router/build/fork/getStateFromPath');
const { resolveHref } = require('expo-router/build/link/href');
const { hasAnyRole } = require('../src/permissions/routePolicy.ts');

const files = readdirSync('src/app', { recursive: true })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => './' + file.replaceAll('\\', '/'))
    .sort();
const context = Object.assign(() => ({ default: () => null }), { keys: () => files });
const tree = getRoutes(context, { skipGenerated: true, ignoreEntryPoints: true });
const config = getReactNavigationConfig(tree);

function match(href) {
    let state = getStateFromPath(href, config);
    const routes = [];
    let route;
    while (state) {
        route = state.routes[state.index ?? state.routes.length - 1];
        routes.push(route.name);
        state = route.state;
    }
    return { routes, params: route?.params };
}

function loadRoute(file, { roles, params, mocks = {} } = {}) {
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const exports = {};
    new Function('exports', 'require', outputText)(exports, (name) => {
        if (name in mocks) return mocks[name];
        if (name === 'expo-router') {
            const Tabs = Object.assign(() => null, { Screen: () => null });
            return { Redirect: 'Redirect', Unmatched: 'Unmatched', useLocalSearchParams: () => params, Tabs };
        }
        if (name === '@/providers/AuthProvider') {
            return { useAuth: () => ({
                isAuthenticated: roles !== null,
                hasRole: (...allowed) => hasAnyRole(roles ?? [], allowed),
            }) };
        }
        if (name.startsWith('@/navigation/')) {
            const path = 'src/' + name.slice(2);
            return loadRoute(path + (name.endsWith('legacyTabRedirect') ? '.tsx' : '.ts'), { roles, params });
        }
        if (name === '@/permissions/routePolicy') return require('../src/permissions/routePolicy.ts');
        return require(name);
    });
    return exports;
}

test('public routes are unique and each canonical tab and detail has the expected Expo navigator', () => {
    const seen = new Set();
    function verify(node, groups = []) {
        const parts = [...groups, ...node.route.split('/').filter(Boolean)];
        if (node.children.length) {
            node.children.forEach((child) => verify(child, parts));
            return;
        }
        const url = parts.filter((part) => !part.startsWith('(') && part !== 'index').join('/');
        assert.ok(!seen.has(url), 'Duplicate public URL: /' + url);
        seen.add(url);
    }
    verify(tree);
    for (const [url, names] of [
        ['/student/home', ['student', '(tabs)', 'home']],
        ['/student/requests/tickets', ['student', 'requests', 'tickets/index']],
        ['/operations/dashboard', ['operations', '(tabs)', 'dashboard']],
        ['/operations/settings', ['operations', '(tabs)', 'settings']],
        ['/operations/settings/change-password', ['operations', 'settings/change-password']],
        ['/operations/dashboard/report-summary', ['operations', 'dashboard/report-summary']],
        ['/admin/account-requests', ['admin', 'account-requests']],
        ['/admin/activity-log', ['admin', 'activity-log']],
        ['/admin/system', ['(operator)/admin/system']],
        ['/admin-details/system', ['admin-details', 'system']],
    ]) assert.deepEqual(match(url).routes, names, url);
});

test('legacy and canonical deep links retain encoded parameters, query data and resource-specific stacks', () => {
    for (const [oldPath, newPath, param] of [
        ['/student-request-details/incidents/', '/student/requests/incidents/', 'id'],
        ['/student-services/invoices/payment/', '/student/services/invoices/payment/', 'id'],
        ['/manager-dashboard-details/noticeboard/', '/operations/dashboard/noticeboard/', 'id'],
        ['/manager-details/room/', '/operations/details/room/', 'code'],
        ['/admin-details/ticket/', '/operations/ticket/', 'id'],
    ]) {
        for (const pathname of [oldPath, newPath]) {
            const link = new URL('dormlyapp://' + pathname.slice(1) + 'A%2FB%20%26%20C?from=inbox');
            const parsed = match('/' + link.host + link.pathname + link.search);
            assert.equal(parsed.params[param], 'A/B & C', pathname);
            assert.equal(parsed.params.from, 'inbox', pathname);
        }
    }
});

test('legacy and qualified dashboards retain their intended role-gated destinations', () => {
    const cases = [
        ['/dashboard', ['ADMIN'], '/operations/dashboard'],
        ['/dashboard', ['STAFF'], '/operations/dashboard'],
        ['/(admin)/dashboard', ['ADMIN'], '/operations/dashboard'],
        ['/(admin)/dashboard', ['USER'], '/'],
        ['/(admin)/dashboard', null, '/'],
    ];
    for (const [url, roles, expected] of cases) {
        const { routes, params } = match(url + '?from=bookmark');
        const route = loadRoute('src/app/' + routes[0] + '.tsx', { roles, params }).default;
        const result = route();
        assert.equal(result.type, 'Redirect', url);
        assert.equal(resolveHref(result.props.href), expected + '?from=bookmark', url);
    }
    const fallback = match('/missing/path');
    const unmatched = loadRoute('src/app/+not-found.tsx', { roles: ['ADMIN'], params: fallback.params });
    assert.equal(unmatched.default().type, 'Unmatched');
});

test('legacy tab URLs redirect to the corresponding canonical tabs with query data', () => {
    for (const [path, to] of [
        ['/home', '/student/home'],
        ['/(user)/profile', '/student/profile'],
        ['/notification', '/student/notification'],
        ['/(admin)/requests', '/operations/requests'],
        ['/settings', '/operations/settings'],
    ]) {
        const { routes, params } = match(path + '?from=legacy');
        const redirect = loadRoute('src/app/' + routes.join('/') + '.tsx', { params }).default();
        assert.equal(resolveHref(redirect.props.href), to + '?from=legacy', path);
    }
});

test('static web retains the qualified Operations bookmark with query and hash intact', () => {
    const html = readFileSync('public/(admin)/dashboard.html', 'utf8');
    const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
    let redirected;
    vm.runInNewContext(script, {
        location: {
            search: '?from=bookmark',
            hash: '#overview',
            replace(href) { redirected = href; },
        },
    });
    assert.equal(redirected, '/operations/dashboard?from=bookmark#overview');
});

test('removed Console tabs and their legacy URLs no longer resolve to screens', () => {
    for (const url of [
        '/admin/dashboard', '/admin/users', '/admin/tickets', '/admin/invoices', '/admin/announcements',
        '/(admin-console)/dashboard', '/(admin-console)/users', '/users', '/tickets', '/invoices', '/announcements',
    ]) {
        const { routes, params } = match(url);
        assert.deepEqual(routes, ['+not-found'], url);
        const fallback = loadRoute('src/app/+not-found.tsx', { roles: ['ADMIN'], params }).default;
        assert.equal(fallback().type, 'Unmatched', url);
    }
});

test('canonical tab layout preserves names, order and the student unread badge', () => {
    for (const [area, expected] of [
        ['student', ['Home', 'Room', 'Notification', 'Profile']],
        ['operations', ['Dashboard', 'Requests', 'Manage', 'Resident', 'Settings']],
    ]) {
        const { default: Layout } = loadRoute('src/app/' + area + '/(tabs)/_layout.tsx', { mocks: {
            '@expo/vector-icons': { Ionicons: () => null },
            'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 8 }) },
            '@/providers/AppNotificationsProvider': { useAppNotifications: () => ({ unread: 3 }) },
        } });
        const tabs = React.Children.toArray(Layout().props.children);
        assert.deepEqual(tabs.map((tab) => tab.props.options.title), expected);
        if (area === 'student') assert.equal(tabs[2].props.options.tabBarBadge, 3);
    }
});
