const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function load(file, mocks = {}) {
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
    }).outputText;
    vm.runInNewContext(code, {
        module,
        exports: module.exports,
        require(name) {
            const queryModule = loadQueryKeyModule(name);
            if (queryModule) return queryModule;
            if (Object.hasOwn(mocks, name)) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
            const boundaryModule = loadApiBoundaryModule(name, (file) => load(file, mocks));
            if (boundaryModule) return boundaryModule;
            if (name === 'react/jsx-runtime') return require(name);
            throw new Error(`Unexpected import ${name} in ${file}`);
        },
    });
    return module.exports;
}
const helpers = load('src/features/residents/resident-account-form.utils.ts');

test('existing Residents tab route forwards the feature screen as its default export', () => {
    const screen = () => null;
    const route = load('src/app/operations/(tabs)/resident.tsx', {
        '@/features/residents/screens/ResidentsScreen': {
            __esModule: true,
            default: screen,
        },
    });
    assert.equal(route.default, screen);
});

const plain = (value) => JSON.parse(JSON.stringify(value));
const roles = [
    { id: 'u', name: 'USER' },
    { id: 's', name: 'ROLE_STAFF' },
    { id: 'a', name: 'ADMIN' },
];
const draft = {
    fullName: ' An ',
    email: ' an@example.com ',
    password: ' pass12 ',
    phoneNumber: '',
};

test('account validation matches create constraints and leaves password intact', () => {
    assert.deepEqual(plain(helpers.validateResidentAccountDraft(draft)), {});
    assert.deepEqual(plain(helpers.residentAccountInput(draft, ['USER'])), {
        fullName: 'An',
        email: 'an@example.com',
        password: ' pass12 ',
        roles: ['USER'],
    });
    const bad = helpers.validateResidentAccountDraft({
        fullName: '',
        email: 'bad',
        password: '123',
        phoneNumber: '+123456789012345',
    });
    assert.deepEqual(Object.keys(bad).sort(), [
        'email',
        'fullName',
        'password',
        'phoneNumber',
    ]);
    assert.equal(
        helpers.validateResidentAccountDraft({
            ...draft,
            phoneNumber: '+84912345678',
        }).phoneNumber,
        undefined
    );
});

test('role registry preserves actual names, deduplicates aliases; only authenticated ADMIN can edit other accounts', () => {
    assert.deepEqual(
        plain(
            helpers.residentAccountRoleOptions([
                ...roles,
                { id: 'dup', name: 'STAFF' },
                { id: 'x', name: 'CUSTOM' },
            ])
        ),
        roles
    );
    assert.equal(
        helpers.canManageResidentAccount(true, 'actor', 'target'),
        true
    );
    assert.equal(helpers.canManageResidentAccount(true, 'actor'), true);
    assert.equal(
        helpers.canManageResidentAccount(true, 'actor', 'actor'),
        false
    );
    assert.equal(helpers.canManageResidentAccount(true, undefined), false);
    assert.equal(
        helpers.canManageResidentAccount(false, 'actor', 'target'),
        false
    );
});

test('API uses existing endpoints and role-only PUT never sends profile/password/activation', async () => {
    const calls = [];
    const client = Object.fromEntries(
        ['get', 'post', 'put'].map((method) => [
            method,
            async (...args) => {
                calls.push([method, ...plain(args)]);
                return { data: { result: { id: 'saved' } } };
            },
        ])
    );
    const api = load('src/features/residents/manager-resident.api.ts', {
        '@/services/api/axiosClient': { axiosClient: client },
    });
    await api.getResidentAccountRoles();
    await api.createResidentAccount(
        helpers.residentAccountInput(draft, ['USER'])
    );
    await api.updateResidentAccountRoles('target', ['USER', 'ROLE_STAFF']);
    assert.deepEqual(calls, [
        ['get', '/api/roles'],
        [
            'post',
            '/api/users',
            {
                fullName: 'An',
                email: 'an@example.com',
                password: ' pass12 ',
                roles: ['USER'],
            },
        ],
        ['put', '/api/users/target', { roles: ['USER', 'ROLE_STAFF'] }],
    ]);
});

function harness({
    user,
    role = 'ADMIN',
    screen = 'editor',
    roleFlags = {},
    rejectRefresh = false,
    documents = [],
} = {}) {
    const state = new Map(),
        calls = [],
        queries = [],
        pending = [];
    let frame,
        nodes = [],
        error,
        closed = 0;
    const slot = (initial) => {
        const key = `${frame.path}:${frame.cursor++}`;
        if (!state.has(key))
            state.set(key, typeof initial === 'function' ? initial() : initial);
        return [
            state.get(key),
            (value) =>
                state.set(
                    key,
                    typeof value === 'function' ? value(state.get(key)) : value
                ),
        ];
    };
    const api = {
        getResidentAccountRoles() {},
        getResidentUsers() {},
        getResidentDocuments() {},
        async toggleResidentAccount(id) {
            calls.push(['toggle', id]);
            return { id };
        },
        updateResidentDocumentStatus() {},
        async createResidentAccount(input) {
            calls.push(['create', plain(input)]);
            if (error) throw error;
            return { id: 'new' };
        },
        async updateResidentAccountRoles(id, names) {
            calls.push(['roles', id, plain(names)]);
            if (error) throw error;
            return { id };
        },
    };
    const client = Object.fromEntries(
        ['get', 'put', 'post', 'delete'].map((method) => [
            method,
            async (...args) => {
                calls.push([method, ...plain(args)]);
                return { data: { result: [] } };
            },
        ])
    );
    const accounts = ['actor', 'student', 'staff', 'admin'].map((id, i) => ({
        id,
        fullName: id,
        email: `${id}@example.com`,
        roles: [i === 2 ? 'STAFF' : i === 0 || i === 3 ? 'ADMIN' : 'USER'],
        isActive: true,
    }));
    const mocks = {
        '@/components/layout/header/HeaderActionButton': {
            __esModule: true,
            default: ({ label, ...props }) =>
                React.createElement('TouchableOpacity', props, label),
        },
        '@/components/forms/SelectionControls': require('./helpers/filter-chip-mock.cjs'),
        react: {
            ...React,
            useState: slot,
            useRef: (initial) => slot(() => ({ current: initial }))[0],
            useMemo: (fn) => fn(),
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'TextInput',
                    'TouchableOpacity',
                    'Modal',
                    'ActivityIndicator',
                    'RefreshControl',
                ].map((x) => [x, x])
            ),
            Keyboard: { dismiss() {} },
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({
                hasRole: (requested) => role === requested,
                session: { userId: 'actor' },
            }),
        },
        '@/features/residents/manager-resident.api': api,
        '@/features/rooms/components/managementError': { accessError: () => undefined },
        '@/services/api/axiosClient': { axiosClient: client },
        '@/features/residents/resident-account-form.utils': helpers,
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        axios: { isAxiosError: (err) => Boolean(err.isAxiosError) },
        'sonner-native': {
            toast: {
                success: (message) => calls.push(['success', message]),
                error: (message) => calls.push(['error', message]),
            },
        },
        'expo-router': {
            useRouter: () => ({ push: (path) => calls.push(['push', path]) }),
        },
        '@/components/OperationalSearchField': { __esModule: true, default: 'SearchField' },
        '@/components/ui/ActionButton': {
            __esModule: true,
            default: 'Action',
            ButtonLabel: 'Text',
            LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock('TouchableOpacity'),
        },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: ({ rightAction, ...props }) =>
                React.createElement('Header', props, rightAction) },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'ScrollView',
        },
        '@/features/residents/components/ResidentAccountEditor': {
            __esModule: true,
            default: 'Editor',
        },
        '@/features/residents/components/ResidentDocumentPreview': {
            __esModule: true,
            default: 'Preview',
        },
        '@tanstack/react-query': {
            useQueryClient: () => ({
                invalidateQueries: async ({ queryKey }) => {
                    calls.push(['invalidate', plain(queryKey)]);
                    if (rejectRefresh) throw Error('refresh failed');
                },
            }),
            useQuery(options) {
                queries.push(options);
                return {
                    data:
                        options.queryKey[0] === 'resident-account-roles'
                            ? roles
                            : options.queryKey[0] === 'manager-resident-users'
                              ? accounts
                              : options.queryKey[0] === 'manager-resident-documents'
                                ? documents
                                : options.queryKey[0] === 'system-administration'
                                ? {
                                      roles: [
                                          {
                                              id: 'u',
                                              name: 'USER',
                                              permissions: ['users:READ'],
                                          },
                                      ],
                                      permissions: [
                                          {
                                              id: 'p',
                                              code: 'users:READ',
                                              resource: 'users',
                                              action: 'READ',
                                          },
                                      ],
                                  }
                                : [],
                    isLoading: false,
                    isError: false,
                    refetch: () => calls.push(['refetch']),
                    ...(options.queryKey[0] === 'resident-account-roles'
                        ? roleFlags
                        : {}),
                };
            },
            useMutation(options) {
                const record = slot(() => ({ isPending: false }))[0];
                return {
                    isPending: record.isPending,
                    mutate(value) {
                        record.isPending = true;
                        pending.push(
                            (async () => {
                                try {
                                    const saved =
                                        await options.mutationFn(value);
                                    await options.onSuccess?.(saved);
                                } catch (err) {
                                    options.onError?.(err);
                                } finally {
                                    record.isPending = false;
                                    options.onSettled?.();
                                }
                            })()
                        );
                    },
                };
            },
        },
    };
    for (const [name, host] of Object.entries({
        'feedback/AsyncState': 'AsyncState',
        'forms/FormField': 'Field',
        'forms/FormSheet': 'Sheet',
        'feedback/FeatureInfo': 'Info',
    }))
        mocks[`@/components/${name}`] = { __esModule: true, default: host };
    const file =
        screen === 'editor'
            ? 'src/features/residents/components/ResidentAccountEditor.tsx'
            : screen === 'resident'
              ? 'src/features/residents/screens/ResidentsScreen.tsx'
              : 'src/features/users/screens/SystemAdministrationScreen.tsx';
    mocks['@/components/forms/ManagementListControls'] = load(
        'src/components/forms/ManagementListControls.tsx',
        mocks
    );
    for (const component of [
        'ResidentDirectoryCards',
        'ResidentDirectoryControls',
        'ResidentDocumentRejection',
    ]) {
        const alias = '@/features/residents/components/' + component;
        const utilities = '@/features/residents/resident-directory.utils';
        mocks[utilities] ??= load('src/features/residents/resident-directory.utils.ts');
        mocks[alias] = load('src' + alias.slice(1) + '.tsx', mocks);
    }
    mocks['@/features/users/components/SystemAdministrationChoices'] = load(
        'src/features/users/components/SystemAdministrationChoices.tsx',
        mocks
    );
    mocks['@/components/forms/ManagementFormControls'] = {
        ManagementConfirm: 'Confirm',
    };
    mocks['@/features/users/components/AccountStatusConfirmation'] = load(
        'src/features/users/components/AccountStatusConfirmation.tsx',
        mocks
    );
    const Component = load(file, mocks).default;
    function walk(element, scope = 'root') {
        if (!React.isValidElement(element)) return;
        if (typeof element.type === 'function') {
            const previous = frame;
            frame = { path: scope, cursor: 0 };
            const result = element.type(element.props);
            frame = previous;
            walk(result, `${scope}/result`);
            return;
        }
        if (element.type === 'Modal' && element.props.visible === false) return;
        if (element.type === 'Field' && element.props.ref) {
            element.props.ref.current = {
                focus: () => calls.push(['focus', element.props.label]),
            };
        }
        nodes.push(element);
        if (element.type === 'Sheet') walk(element.props.footer, `${scope}/footer`);
        React.Children.forEach(element.props.children, (child, i) =>
            walk(child, `${scope}/${child?.key ?? i}`)
        );
    }
    const h = {
        calls,
        queries,
        render() {
            nodes = [];
            walk(
                React.createElement(Component, {
                    user,
                    onClose: () => closed++,
                })
            );
        },
        get nodes() {
            return nodes;
        },
        get closed() {
            return closed;
        },
        role(value) {
            role = value;
        },
        error(value) {
            error = value;
        },
        find(type, label) {
            const n = nodes.find(
                (n) =>
                    n.type === type &&
                    (!label ||
                        n.props.label === label ||
                        n.props.accessibilityLabel === label)
            );
            assert.ok(n, `${type}: ${label}`);
            return n;
        },
        change(label, value) {
            h.find('Field', label).props.onChangeText(value);
            h.render();
        },
        press(label) {
            const n = nodes.find(
                (n) =>
                    (n.props.label === label ||
                        n.props.accessibilityLabel === label) &&
                    n.props.onPress
            );
            assert.ok(n, label);
            n.props.onPress();
            h.render();
        },
        pressText(label) {
            const text = (value) =>
                React.isValidElement(value)
                    ? React.Children.toArray(value.props.children)
                          .map(text)
                          .join('')
                    : String(value ?? '');
            const n = nodes.find((n) => n.props.onPress && text(n) === label);
            assert.ok(n, `Button: ${label}`);
            n.props.onPress();
            h.render();
        },
        fill() {
            for (const [label, value] of [
                ['Full name', draft.fullName],
                ['Email', draft.email],
                ['Password', draft.password],
            ])
                h.change(label, value);
            h.press('USER');
        },
        async flush() {
            await Promise.all(pending.splice(0));
            await new Promise((resolve) => setImmediate(resolve));
            h.render();
        },
    };
    h.render();
    return h;
}

test('create form validates, submits once, blocks close during write, invalidates and closes even if refresh fails', async () => {
    const h = harness({ rejectRefresh: true });
    h.press('Create account');
    assert.equal(h.calls.length, 0);
    h.fill();
    const save = h.find('Action', 'Create account').props.onPress;
    save();
    save();
    h.find('Sheet').props.onClose();
    assert.equal(h.closed, 0);
    await h.flush();
    assert.equal(h.calls.filter((c) => c[0] === 'create').length, 1);
    assert.deepEqual(h.calls.find((c) => c[0] === 'create')[1], {
        fullName: 'An',
        email: 'an@example.com',
        password: ' pass12 ',
        roles: ['USER'],
    });
    assert.equal(h.closed, 1);
    assert.ok(
        h.calls.some(
            (c) => c[0] === 'invalidate' && c[1][0] === 'manager-resident-users'
        )
    );
});

test('account form waits for deliberate focus, keeps contained fields and Next focus chain across draft renders', () => {
    const h = harness();
    const fields = h.nodes.filter((n) => n.type === 'Field');
    assert.equal(fields.length, 4);
    assert.ok(
        fields.every(
            (n) =>
                n.props.style.fontSize === 14 &&
                n.props.style.paddingVertical === 14 &&
                n.props.style.minHeight === 48 &&
                n.props.labelStyle.fontSize === 12
        )
    );
    assert.ok(
        fields.every(
            (n) => !n.props.autoFocus && n.props.focusAppearance === 'border'
        )
    );
    h.change('Full name', 'New name');
    h.find('Field', 'Full name').props.onSubmitEditing();
    h.change('Email', 'new@example.com');
    h.find('Field', 'Email').props.onSubmitEditing();
    h.find('Field', 'Password').props.onSubmitEditing();
    assert.deepEqual(
        h.calls.filter((c) => c[0] === 'focus'),
        [
            ['focus', 'Email'],
            ['focus', 'Password'],
            ['focus', 'Phone number'],
        ]
    );
    assert.equal(h.find('Field', 'Full name').props.value, 'New name');
});

test('Resident actions use standard density and preserve role selection semantics', () => {
    const resident = harness({ screen: 'resident' });
    const create = resident.find('TouchableOpacity', 'Create account');
    const readText = (node) =>
        React.isValidElement(node)
            ? React.Children.toArray(node.props.children).map(readText).join('')
            : String(node ?? '');
    assert.equal(readText(create), 'New');
    assert.equal(create.props.icon, 'person-add-outline');
    const edit = resident.find('TouchableOpacity', 'Edit roles for student');
    assert.equal(edit.props.style.justifyContent, 'center');
    const label = resident.nodes.find((n) => n.type === 'Text' && readText(n) === 'Edit roles');
    const profile = resident.nodes.find(
        (n) => n.type === 'Text' && readText(n) === 'View resident profile'
    );
    assert.equal(edit.props.size, 'standard');
    const actionRow = resident.nodes.find((n) =>
        n.props.className === 'mt-3 flex-row gap-2' &&
        React.Children.toArray(n.props.children).some(
            (child) => child.props.accessibilityLabel === 'Edit roles for student'
        )
    );
    assert.deepEqual(
        React.Children.toArray(actionRow.props.children).map((child) => child.props.style.flex),
        [1, 1]
    );
    assert.deepEqual(
        React.Children.toArray(actionRow.props.children).map((child) => child.props.size),
        ['standard', 'standard']
    );
    const deactivate = resident.nodes.find(
        (n) => n.type === 'TouchableOpacity' && readText(n) === 'Deactivate'
    );
    assert.equal(deactivate.props.colorStyle, 'saturated');
    assert.equal(deactivate.props.colorFamily, 'red');
    assert.ok(label);
    assert.ok(profile);
    const editor = harness({
        user: { id: 'target', email: 'x@example.com', roles: ['USER'] },
    });
    const selected = editor.find('TouchableOpacity', 'USER');
    assert.equal(selected.props.accessibilityRole, 'checkbox');
    assert.equal(selected.props.accessibilityState.checked, true);
    assert.equal(selected.props.style.borderWidth, undefined);
    assert.equal(selected.props.style.backgroundColor, undefined);
    assert.equal(
        selected.props.style.minHeight + 2 * selected.props.hitSlop,
        48
    );
    editor.press('STAFF');
    assert.equal(
        editor.find('TouchableOpacity', 'STAFF').props.accessibilityState
            .checked,
        true
    );
});

test('document preview sits under its status and pending decisions still require review', () => {
    const h = harness({
        screen: 'resident',
        documents: [
            { id: 'approved', residentName: 'Student A', residentEmail: 'a@example.com', documentType: 'OTHER', status: 'APPROVED', fileUrl: '/a.pdf' },
            { id: 'pending', residentName: 'Student B', residentEmail: 'b@example.com', documentType: 'OTHER', status: 'PENDING', fileUrl: '/b.pdf' },
        ],
    });
    const readText = (node) =>
        React.isValidElement(node)
            ? React.Children.toArray(require('./helpers/labeled-button-mock.cjs').labeledChildren(node.props.children)).map(readText).join('')
            : String(node ?? '');
    h.pressText('Documents');
    h.press('Review status: ALL');
    const column = h.nodes.find(
        (node) => node.props.className === 'ml-2 max-w-[48%] items-end gap-1' &&
            React.Children.toArray(node.props.children)[0]?.props.label === 'APPROVED'
    );
    assert.ok(column);
    const preview = React.Children.toArray(column.props.children)[1];
    assert.equal(readText(preview), 'View file');
    for (const label of ['Approve', 'Reject']) {
        const action = h.nodes.find((node) => node.type === 'TouchableOpacity' && readText(node) === label);
        assert.equal(action.props.disabled, true);
    }
});

test('editing sends only selected raw role names and retains unknown existing roles', async () => {
    const h = harness({
        user: {
            id: 'target',
            email: 'x@example.com',
            roles: ['USER', 'CUSTOM'],
        },
    });
    assert.equal(
        h.nodes.some((n) => n.type === 'Field'),
        false
    );
    h.press('STAFF');
    h.press('USER');
    h.press('Save roles');
    await h.flush();
    assert.deepEqual(
        h.calls.find((c) => c[0] === 'roles'),
        ['roles', 'target', ['ROLE_STAFF', 'CUSTOM']]
    );
});

test('server failure retains values and permits explicit retry; cancel writes nothing', async () => {
    const h = harness();
    h.fill();
    h.error({
        isAxiosError: true,
        response: { data: { message: 'Duplicate email' } },
    });
    h.press('Create account');
    await h.flush();
    assert.equal(h.closed, 0);
    assert.equal(h.find('Field', 'Email').props.value, draft.email);
    assert.ok(
        h.calls.some((c) => c[0] === 'error' && c[1] === 'Duplicate email')
    );
    h.error(undefined);
    h.press('Create account');
    await h.flush();
    assert.equal(h.closed, 1);
    const cancel = harness();
    cancel.press('Cancel');
    assert.equal(cancel.closed, 1);
    assert.equal(cancel.calls.length, 0);
});

test('role registry loading/error blocks writes; retry is explicit and keeps draft', () => {
    for (const roleFlags of [
        { isLoading: true },
        { isError: true },
        { data: [] },
    ]) {
        const h = harness({ roleFlags });
        h.change('Full name', 'Keep me');
        assert.equal(h.find('Action', 'Create account').props.disabled, true);
        h.press('Create account');
        assert.equal(h.calls.length, 0);
        if (roleFlags.isError) {
            h.find('AsyncState').props.action.onPress();
            assert.deepEqual(h.calls, [['refetch']]);
        }
        assert.equal(h.find('Field', 'Full name').props.value, 'Keep me');
    }
});

test('editor guards non-admin, self-edit and stale ADMIN callbacks', () => {
    for (const options of [
        { role: 'STAFF' },
        { role: 'USER' },
        { user: { id: 'actor', roles: ['ADMIN'] } },
    ]) {
        const h = harness(options);
        assert.equal(h.nodes.length, 0);
        assert.equal(h.queries[0].enabled, false);
    }
    const h = harness();
    h.fill();
    const save = h.find('Action', 'Create account').props.onPress;
    h.role('STAFF');
    save();
    h.render();
    assert.equal(h.calls.length, 0);
    assert.equal(h.nodes.length, 0);
});

test('Resident shows new-account and other-account role actions only for ADMIN, and activation only for ADMIN, preserving profile controls', async () => {
    for (const role of ['ADMIN', 'STAFF', 'USER']) {
        const h = harness({ screen: 'resident', role });
        const labels = h.nodes
            .map((n) => n.props.accessibilityLabel)
            .filter(Boolean);
        assert.equal(labels.includes('Create account'), role === 'ADMIN');
        assert.equal(
            labels.includes('Edit roles for student'),
            role === 'ADMIN'
        );
        assert.equal(labels.includes('Edit roles for actor'), false);
        h.pressText('View resident profile');
        assert.ok(h.calls.some((c) => c[0] === 'push'));
        if (role === 'ADMIN') {
            h.pressText('Deactivate');
            assert.equal(h.calls.some((c) => c[0] === 'toggle'), false);
            assert.equal(h.find('Confirm').props.title, 'Deactivate account?');
            assert.equal(h.find('Confirm').props.destructive, true);
            h.find('Confirm').props.onCancel();
            h.render();
            assert.equal(h.calls.some((c) => c[0] === 'toggle'), false);
            h.pressText('Deactivate');
            h.find('Confirm').props.onConfirm();
            await h.flush();
            assert.ok(h.calls.some((c) => c[0] === 'toggle'));
            h.press('Edit roles for student');
            assert.equal(h.find('Editor').props.user.id, 'student');
            h.find('Editor').props.onClose();
            h.render();
            h.press('Create account');
            assert.equal(h.find('Editor').props.user, undefined);
        } else {
            assert.throws(() => h.pressText('Deactivate'));
            assert.equal(h.calls.some((c) => c[0] === 'toggle'), false);
        }
    }
});

test('Resident manual Refresh retains all cache invalidations without pull-to-refresh', async () => {
    const h = harness({ screen: 'resident', role: 'ADMIN' });
    assert.ok(h.nodes.filter((node) => node.type === 'ScrollView').every((node) => node.props.refreshControl === undefined));
    h.press('Refresh list');
    await h.flush();
    assert.deepEqual(h.calls.filter((call) => call[0] === 'invalidate').map((call) => call[1]), [
        ['manager-resident-users'], ['manager-resident-documents'], ['admin-users'], ['room-management'], ['notification-residents'], ['inactive-resident-accounts'],
    ]);
});

test('Resident keeps its current heading and Refresh as the first sticky scroll child on both tabs', () => {
    const h = harness({ screen: 'resident', role: 'ADMIN' });
    for (const tab of ['Accounts', 'Documents']) {
        if (tab === 'Documents') h.pressText('Documents');
        const scroll = h.nodes.find((node) => node.props.stickyHeaderIndices);
        assert.deepEqual(Array.from(scroll.props.stickyHeaderIndices), [0]);
        const sticky = React.Children.toArray(scroll.props.children)[0];
        assert.equal(sticky.props.nativeID, 'resident-refresh-row');
        assert.equal(sticky.props.style.backgroundColor, '#F4FAFD');
        assert.ok(h.nodes.some((node) => node.props.accessibilityLabel === 'Refresh list'));
    }
});

test('System permissions create and confirmed deletion retain existing API contracts', async () => {
    const h = harness({ screen: 'system' });
    h.press('Permissions');
    h.press('Create permission');
    h.change('Resource', ' rooms ');
    h.press('Save');
    await h.flush();
    assert.deepEqual(
        h.calls.find((c) => c[0] === 'post'),
        [
            'post',
            '/api/permissions',
            { resource: 'rooms', action: 'READ', roleIds: [] },
        ]
    );
    h.press('Delete');
    assert.equal(
        h.calls.some((c) => c[0] === 'delete'),
        false
    );
    h.press('Confirm delete');
    await h.flush();
    assert.deepEqual(
        h.calls.find((c) => c[0] === 'delete'),
        ['delete', '/api/permissions/p']
    );
});

test('System administration loads only roles and permissions and retains role-permission editing', async () => {
    const h = harness({ screen: 'system' });
    await h.queries[0].queryFn();
    assert.deepEqual(
        h.calls.filter((c) => c[0] === 'get'),
        [
            ['get', '/api/roles'],
            ['get', '/api/permissions'],
        ]
    );
    const roleRow = h.nodes.find(
        (node) =>
            node.type === 'View' &&
            node.props.className === 'flex-row items-center gap-2' &&
            React.Children.toArray(node.props.children).some(
                (child) => child.props?.accessibilityLabel === 'Edit USER'
            )
    );
    assert.ok(roleRow);
    h.press('Edit');
    assert.equal(h.find('Field', 'Role name').props.editable, false);
    h.press('Save');
    await h.flush();
    assert.deepEqual(
        h.calls.find((c) => c[0] === 'put'),
        ['put', '/api/roles/u', { name: 'USER', permissionIds: ['p'] }]
    );
    const staff = harness({ screen: 'system', role: 'STAFF' });
    assert.equal(staff.queries[0].enabled, false);
});

test('resident directory and documents work without access to the account registry', async () => {
    const calls = [];
    const resident = { id: 'r1', fullName: 'Resident One', email: 'r1@example.com', isActive: false, studentCode: 'SV1' };
    const api = load('src/features/residents/manager-resident.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(path) {
                    calls.push(path);
                    if (path === '/api/residents')
                        return { data: { result: [resident] } };
                    if (path === '/api/users/me/documents/grouped-by-user-id')
                        return { data: { result: { r1: [{ id: 'doc' }], missing: [{ id: 'other' }] } } };
                    throw Object.assign(new Error('Forbidden'), { response: { status: 403 } });
                },
            },
        },
    });
    const [entry] = await api.getResidentUsers();
    assert.equal(entry.roles.join(','), 'USER');
    assert.equal(entry.studentCode, 'SV1');
    assert.equal(entry.gender, undefined);
    assert.equal(entry.isActive, false);
    const [document, unknown] = await api.getResidentDocuments();
    assert.equal(document.residentName, 'Resident One');
    assert.equal(unknown.residentName, 'Dorm resident');
    assert.deepEqual(calls, ['/api/residents', '/api/residents', '/api/users/me/documents/grouped-by-user-id']);
    await assert.rejects(api.getAccountUsers(), /Forbidden/);
});
