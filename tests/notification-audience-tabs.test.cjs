const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness() {
    let cursor = 0;
    const states = [],
        cache = new Map();
    const h = {
        admin: true,
        calls: [],
        queries: [],
        dimensions: { width: 390, fontScale: 1 },
        users: { data: [], isSuccess: true },
        rooms: { isSuccess: true },
    };
    h.audience = {
        selection: { kind: 'people', emails: ['a@example.com'] },
        ready: true,
        recipients: ['a@example.com'],
        label: 'Selected people',
        setSelection(value) {
            h.audience.selection = value;
        },
    };
    h.mutation = {
        isPending: false,
        async mutateAsync(payload) {
            h.payload = payload;
            return { accepted: 1, failed: [] };
        },
    };
    const mocks = {
        react: {
            ...React,
            useState(initial) {
                const i = cursor++;
                if (!(i in states)) states[i] = initial;
                return [
                    states[i],
                    (next) => {
                        states[i] =
                            typeof next === 'function' ? next(states[i]) : next;
                    },
                ];
            },
            useRef(initial) {
                const i = cursor++;
                return states[i] ?? (states[i] = { current: initial });
            },
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'TextInput',
                    'TouchableOpacity',
                    'ScrollView',
                    'StatusBar',
                    'ActivityIndicator',
                ].map((n) => [n, n])
            ),
            useWindowDimensions: () => h.dimensions,
            Keyboard: {
                dismiss() {
                    h.calls.push('keyboard');
                },
            },
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/components/ui/ActionButton': { __esModule: true, default: 'Button', LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock('TouchableOpacity'), ButtonLabel: 'Text' },
        '@/components/forms/FormField': 'Field',
        '@/components/ui/SectionCard': 'Card',
        '@/components/feedback/FeatureInfo': 'FeatureInfo',
        './NotificationRecipientPicker': {
            __esModule: true,
            default: 'Picker',
            useNotificationAudience: () => h.audience,
        },
        '@/features/notifications/notification.api': { publishNotification() {} },
        'sonner-native': { toast: { success() {}, warning() {}, error() {} } },
        '@/components/layout/header/HeaderChrome': 'HeaderChrome',
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView: 'HeaderScrollView',
        },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/components/data-display/SectionTitle': { __esModule: true, default: 'SectionTitle' },
        '@/features/notifications/components/AdminNotificationComposer': 'Composer',
        '@/features/notifications/screens/AppNotificationInbox': 'Inbox',
        '@/features/notifications/screens/NotificationCenterScreen': 'Center',
        '@/features/notifications/components/NotificationHistory': (
            props
        ) =>
            props.render
                ? props.render({
                      filters: React.createElement('HistoryFilters'),
                      heading: React.createElement('HistoryHeading'),
                      content: React.createElement('History'),
                  })
                : React.createElement('History'),
        '@/components/layout/header/ScrollHeaderFilters': 'ScrollHeaderFilters',
        '@/components/forms/ManagementListControls': {
            ManagementListTabs: 'Tabs',
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({ hasRole: (role) => h.admin && role === 'ADMIN' }),
        },
        'expo-router': {
            useRouter: () => ({
                back() {
                    h.calls.push('back');
                },
            }),
        },
        '@/features/users/admin-user.api': { getAdminUsers() {} },
        '@/features/residents/manager-resident.api': { getResidentUsers() {} },
        '@/features/rooms/room-management.api': { getRoomManagementData() {} },
        '@/features/rooms/room-management.utils': require('../src/features/rooms/room-management.utils.ts'),
        '@tanstack/react-query': {
            useMutation() {
                return h.mutation;
            },
            useQueryClient() {
                return {
                    invalidateQueries() {
                        return Promise.resolve();
                    },
                };
            },
            useQuery(options) {
                h.queries.push(options);
                return ['admin-users', 'notification-residents'].includes(options.queryKey[0])
                    ? h.users
                    : h.rooms;
            },
        },
    };
    h.load = (file) => {
        if (cache.has(file)) return cache.get(file);
        const module = { exports: {} };
        const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }).outputText;
        vm.runInNewContext(compiled, {
            module,
            exports: module.exports,
            require(name) {
                const queryModule = loadQueryKeyModule(name);
                if (queryModule) return queryModule;
                if (name === 'react/jsx-runtime') return require(name);
                if (name in mocks) return mocks[name];
                if (name === './NotificationAudienceViews')
                    return h.load(
                        'src/features/notifications/components/NotificationAudienceViews.tsx'
                    );
                if (name === './NotificationOptionGroup')
                    return h.load(
                        'src/features/notifications/components/NotificationOptionGroup.tsx'
                    );
                throw Error('Unexpected import ' + name);
            },
        });
        cache.set(file, module.exports);
        return module.exports;
    };
    function expand(node) {
        if (!React.isValidElement(node)) return node;
        if (typeof node.type === 'function')
            return expand(node.type(node.props));
        return React.cloneElement(
            node,
            {},
            ...React.Children.toArray(node.props.children).map(expand)
        );
    }
    h.render = (Component, props = {}) => {
        cursor = 0;
        return expand(React.createElement(Component, props));
    };
    h.hook = (hook) => {
        cursor = 0;
        h.queries = [];
        return hook();
    };
    return h;
}
function nodes(node) {
    return React.isValidElement(node)
        ? [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
}
function text(node) {
    return typeof node === 'string' || typeof node === 'number'
        ? String(node)
        : React.isValidElement(node)
          ? React.Children.toArray(node.props.children).map(text).join(' ')
          : '';
}
const byLabel = (tree, label) =>
    nodes(tree).find(
        (n) => n.props.accessibilityLabel === label || n.props.label === label
    );
function audienceFixture() {
    const accounts = [
        {
            id: 'a',
            email: 'An@example.com',
            fullName: 'Nguyen An',
            roles: ['USER'],
        },
        {
            id: 'b',
            email: 'binh@example.com',
            fullName: 'Le Binh',
            roles: ['USER'],
        },
    ];
    const locations = {
        room: [{ id: 'r', label: 'Block A / Floor 1 / Room 101' }],
        floor: [{ id: 'f', label: 'Block A / Floor 1' }],
        building: [{ id: 'b', label: 'Block A' }],
    };
    const a = {
        selection: { kind: 'people', emails: [] },
        accounts,
        locations: [],
        recipients: [],
        ready: true,
        loading: false,
        failed: false,
        refresh() {
            a.refreshed = true;
        },
        setSelection(next) {
            a.selection = next;
            a.locations = locations[next.kind] ?? [];
            a.label =
                a.locations.find((n) => n.id === next.nodeId)?.label ??
                next.kind;
            a.recipients =
                next.kind === 'people'
                    ? accounts
                          .filter((u) =>
                              next.emails.includes(u.email.toLowerCase())
                          )
                          .map((u) => u.email)
                    : next.nodeId
                      ? ['An@example.com']
                      : [];
        },
    };
    return a;
}
const pickerPath =
    'src/features/notifications/components/NotificationRecipientPicker.tsx';

test('notification routes keep the shared inbox and the operator-only back control', () => {
    const h = harness();
    const student = h.load('src/app/student/(tabs)/notification.tsx');
    const operator = h.load(
        'src/app/manager-dashboard-details/notification-inbox.tsx'
    );
    const center = h.load('src/app/manager-dashboard-details/notifications.tsx');
    assert.equal(student.default, 'Inbox');
    const operatorInbox = operator.default();
    assert.equal(operatorInbox.type, student.default);
    assert.equal(operatorInbox.props.showBack, true);
    assert.equal(center.default, 'Center');
});

test('Admin tabs retain mounted panes/draft ownership, reset scroll and preserve Staff history-only access', () => {
    const h = harness(),
        Screen = h.load(
            'src/features/notifications/screens/NotificationCenterScreen.tsx'
        ).default;
    let tree = h.render(Screen);
    assert.ok(nodes(tree).some((n) => n.type === 'Composer'));
    assert.ok(nodes(tree).some((n) => n.type === 'History'));
    nodes(tree).find((n) => n.type === 'HeaderScrollView').props.ref.current = {
        scrollTo(options) {
            h.calls.push(options.y);
        },
    };
    nodes(tree)
        .find((n) => n.type === 'Tabs')
        .props.onChange('history');
    tree = h.render(Screen);
    assert.equal(
        nodes(tree).find((n) => n.type === 'Tabs').props.value,
        'history'
    );
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.props.importantForAccessibility === 'no-hide-descendants' &&
                n.props.style.display === 'none'
        )
    );
    assert.ok(nodes(tree).some((n) => n.type === 'Composer'));
    assert.deepEqual(h.calls, ['keyboard', 0]);
    nodes(tree)
        .find((n) => n.type === 'Tabs')
        .props.onChange('send');
    tree = h.render(Screen);
    assert.equal(
        nodes(tree).find((n) => n.type === 'Tabs').props.value,
        'send'
    );
    h.admin = false;
    tree = h.render(Screen);
    assert.equal(nodes(tree).filter((n) => n.type === 'Composer').length, 0);
    assert.match(text(tree), /Only an Admin/);
});

test('people search selects normalized emails, clears search and exposes separate removal controls', () => {
    const h = harness(),
        Picker = h.load(pickerPath).default,
        a = audienceFixture();
    let tree = h.render(Picker, { audience: a, disabled: false });
    byLabel(tree, 'Find people').props.onChangeText('nguyen');
    tree = h.render(Picker, { audience: a, disabled: false });
    byLabel(tree, 'Add Nguyen An, An@example.com').props.onPress();
    tree = h.render(Picker, { audience: a, disabled: false });
    assert.equal(a.selection.emails[0], 'an@example.com');
    assert.equal(byLabel(tree, 'Find people').props.value, '');
    assert.match(text(tree), /An@example.com/);
    byLabel(tree, 'Remove An@example.com').props.onPress();
    tree = h.render(Picker, { audience: a, disabled: false });
    assert.equal(a.recipients.length, 0);
    assert.match(text(tree), /Search above to add recipients/);
});

test('room/floor/block choices reset dependent selection/search/preview and retain full location paths', () => {
    const h = harness(),
        Picker = h.load(pickerPath).default,
        a = audienceFixture();
    let tree = h.render(Picker, { audience: a, disabled: false });
    byLabel(tree, 'Find people').props.onChangeText('old search');
    tree = h.render(Picker, { audience: a, disabled: false });
    for (const [scope, name, id, path] of [
        ['Room', 'Choose a room', 'r', 'Block A / Floor 1 / Room 101'],
        ['Floor', 'Choose a floor', 'f', 'Block A / Floor 1'],
        ['Block', 'Choose a block', 'b', 'Block A'],
    ]) {
        byLabel(tree, 'Audience: ' + scope).props.onPress();
        tree = h.render(Picker, { audience: a, disabled: false });
        assert.equal(a.selection.nodeId, '');
        assert.equal(byLabel(tree, name).props.value, '');
        byLabel(tree, 'Select ' + path).props.onPress();
        tree = h.render(Picker, { audience: a, disabled: false });
        assert.equal(a.selection.nodeId, id);
        assert.equal(
            byLabel(tree, 'Select ' + path).props.accessibilityState.selected,
            true
        );
        assert.doesNotMatch(text(tree), /An@example.com/);
        byLabel(tree, 'Preview email list').props.onPress();
        tree = h.render(Picker, { audience: a, disabled: false });
        assert.match(text(tree), /An@example.com/);
    }
});

test('email preview keeps every address, expands/collapses group lists and protects individual removal when pending', () => {
    const h = harness(),
        { RecipientPreview } = h.load(
            'src/features/notifications/components/NotificationAudienceViews.tsx'
        );
    const emails = Array.from(
        { length: 25 },
        (_, i) => `person${i}@example.com`
    );
    const props = {
        emails,
        label: 'Block A',
        individual: false,
        expanded: false,
        disabled: false,
        onToggle() {
            h.calls.push('toggle');
        },
        onRemove() {
            h.calls.push('remove');
        },
    };
    let tree = h.render(RecipientPreview, props);
    assert.doesNotMatch(text(tree), /person24/);
    byLabel(tree, 'Preview email list').props.onPress();
    assert.equal(h.calls[0], 'toggle');
    tree = h.render(RecipientPreview, { ...props, expanded: true });
    assert.equal(
        nodes(tree).filter((n) => n.type === 'Text' && n.props.selectable)
            .length,
        25
    );
    assert.match(text(tree), /person24@example.com/);
    assert.ok(byLabel(tree, 'Hide email list'));
    tree = h.render(RecipientPreview, {
        ...props,
        individual: true,
        disabled: true,
    });
    assert.equal(
        byLabel(tree, 'Remove person0@example.com').props.disabled,
        true
    );
});

test('audience hook preserves active assignment hierarchy, role groups, unique emails and query gating', () => {
    const h = harness(),
        { useNotificationAudience } = h.load(pickerPath);
    const users = [
        { id: 'a', email: 'An@example.com', roles: ['USER'] },
        { id: 'b', email: 'b@example.com', roles: ['ROLE_USER'] },
        { id: 's', email: 's@example.com', roles: ['STAFF'] },
        { id: 'm', email: 'm@example.com', roles: ['ROLE_ADMIN'] },
        { id: 'dup', email: 'AN@EXAMPLE.COM', roles: ['USER'] },
    ];
    h.users.data = users;
    h.rooms.data = {
        nodeTypes: [
            { id: 'B', name: 'Block', level: 1 },
            { id: 'F', name: 'Floor', level: 3 },
            { id: 'R', name: 'Room', level: 4 },
        ],
        nodes: [
            { id: 'block', name: 'A', nodeTypeId: 'B' },
            { id: 'floor', name: '1', nodeTypeId: 'F', parentId: 'block' },
            { id: 'r1', name: '101', nodeTypeId: 'R', parentId: 'floor' },
            { id: 'r2', name: '102', nodeTypeId: 'R', parentId: 'floor' },
        ],
        users,
        assignments: [
            { userId: 'a', roomNodeId: 'r1', startDate: '2020-01-01' },
            { userId: 'b', roomNodeId: 'r2', startDate: '2020-01-01' },
            {
                userId: 's',
                roomNodeId: 'r1',
                startDate: '2019-01-01',
                endDate: '2020-01-01',
            },
            { userId: 'm', roomNodeId: 'r1', startDate: '2999-01-01' },
        ],
    };
    let a = h.hook(useNotificationAudience);
    a.setSelection({ kind: 'room', nodeId: 'r1' });
    a = h.hook(useNotificationAudience);
    assert.equal(a.recipients.length, 1);
    assert.equal(a.recipients[0].toLowerCase(), 'an@example.com');
    assert.equal(
        h.queries.find((q) => q.queryKey[0] === 'notification-residents').enabled,
        false
    );
    a.setSelection({ kind: 'floor', nodeId: 'floor' });
    a = h.hook(useNotificationAudience);
    assert.equal(a.recipients.length, 2);
    a.setSelection({ kind: 'building', nodeId: 'block' });
    a = h.hook(useNotificationAudience);
    assert.equal(a.recipients.length, 2);
    a.setSelection({ kind: 'users' });
    a = h.hook(useNotificationAudience);
    assert.equal(a.recipients.length, 2);
    assert.ok(h.queries.some((q) => q.queryKey[0] === 'notification-residents' && q.enabled));
    a.setSelection({ kind: 'team' });
    a = h.hook(useNotificationAudience);
    assert.equal(a.recipients.length, 2);
    assert.ok(a.recipients.includes('s@example.com'));
    assert.equal(
        h.queries.find((q) => q.queryKey[0] === 'room-management').enabled,
        false
    );
});

test('loading/error hide recipient preview and pending disables search, scopes and selection rows', () => {
    const h = harness(),
        Picker = h.load(pickerPath).default,
        a = audienceFixture();
    a.ready = false;
    a.loading = true;
    let tree = h.render(Picker, { audience: a, disabled: false });
    assert.match(text(tree), /Loading recipients/);
    assert.doesNotMatch(text(tree), /0 recipients/);
    a.loading = false;
    a.failed = true;
    tree = h.render(Picker, { audience: a, disabled: false });
    byLabel(tree, 'Could not load recipients. Tap to retry.').props.onPress();
    assert.equal(a.refreshed, true);
    a.failed = false;
    a.ready = true;
    a.setSelection({ kind: 'room', nodeId: '' });
    tree = h.render(Picker, { audience: a, disabled: true });
    assert.equal(byLabel(tree, 'Choose a room').props.editable, false);
    assert.equal(byLabel(tree, 'Audience: Room').props.disabled, true);
    assert.equal(
        byLabel(tree, 'Select Block A / Floor 1 / Room 101').props.disabled,
        true
    );
});

test('send option groups expose checkbox/radio state and callbacks with disabled protection', () => {
    const h = harness();
    const Group = h.load(
        'src/features/notifications/components/NotificationOptionGroup.tsx'
    ).default;
    const options = [
        { value: 'WEBSOCKET', label: 'In-app' },
        { value: 'EMAIL', label: 'Email' },
    ];
    let tree = h.render(Group, {
        label: 'Channels',
        options,
        selected: ['WEBSOCKET'],
        multiple: true,
        disabled: false,
        onChange: (value) => h.calls.push(value),
    });
    assert.equal(
        byLabel(tree, 'Channels: In-app').props.accessibilityRole,
        'checkbox'
    );
    assert.equal(
        byLabel(tree, 'Channels: In-app').props.accessibilityState.checked,
        true
    );
    assert.equal(
        byLabel(tree, 'Channels: Email').props.accessibilityState.checked,
        false
    );
    byLabel(tree, 'Channels: Email').props.onPress();
    assert.equal(h.calls.at(-1), 'EMAIL');
    tree = h.render(Group, {
        label: 'Priority',
        options: [
            { value: 'Normal', label: 'Normal' },
            { value: 'Emergency', label: 'Emergency', tone: 'danger' },
        ],
        selected: ['Emergency'],
        disabled: true,
        onChange() {},
    });
    assert.equal(
        byLabel(tree, 'Priority: Emergency').props.accessibilityRole,
        'radio'
    );
    assert.equal(
        byLabel(tree, 'Priority: Emergency').props.accessibilityState.checked,
        true
    );
    assert.equal(
        byLabel(tree, 'Priority: Normal').props.accessibilityState.checked,
        false
    );
    assert.equal(byLabel(tree, 'Priority: Emergency').props.disabled, true);
});

test('uniform send fields keep controlled values, channel guards, payload and pending locks', async () => {
    const h = harness();
    const Composer = h.load(
        'src/features/notifications/components/AdminNotificationComposer.tsx'
    ).default;
    let tree = h.render(Composer);
    byLabel(tree, 'Title').props.onChangeText('  Title  ');
    byLabel(tree, 'Message').props.onChangeText('  Message  ');
    tree = h.render(Composer);
    byLabel(tree, 'Channels: In-app').props.onPress();
    tree = h.render(Composer);
    const send = (root) =>
        nodes(root).find(
            (node) =>
                node.type === 'TouchableOpacity' &&
                text(node).includes('Send notification')
        );
    assert.equal(send(tree).props.disabled, true);
    byLabel(tree, 'Channels: Email').props.onPress();
    byLabel(tree, 'Priority: Emergency').props.onPress();
    tree = h.render(Composer);
    assert.equal(send(tree).props.disabled, false);
    assert.equal(byLabel(tree, 'Message').props.multiline, true);
    assert.equal(byLabel(tree, 'Title').props.focusAppearance, 'border');
    await send(tree).props.onPress();
    assert.equal(h.payload.title, 'Title');
    assert.equal(h.payload.message, 'Message');
    assert.equal(h.payload.priority, 'Emergency');
    assert.equal(h.payload.channels.length, 1);
    assert.equal(h.payload.channels[0], 'EMAIL');
    h.mutation.isPending = true;
    tree = h.render(Composer);
    assert.equal(byLabel(tree, 'Title').props.editable, false);
    assert.equal(byLabel(tree, 'Message').props.editable, false);
    assert.equal(byLabel(tree, 'Channels: Email').props.disabled, true);
    assert.equal(byLabel(tree, 'Priority: Normal').props.disabled, true);
});
