const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

const ticketData = [
    {
        id: 'ticket-one',
        code: 'TKT-001',
        title: 'Hỏng bóng đèn điện',
        category: 'ELECTRICITY',
        status: 'OPEN',
        priority: 'URGENT',
        reporterName: 'Nguyễn Thị Ánh',
        createdAt: '2026-11-20T12:00:00Z',
    },
    {
        id: 'ticket-two',
        code: 'TKT-002',
        title: 'Leaking pipe',
        category: 'PLUMBING',
        status: 'OPEN',
        priority: 'LOW',
        reporterName: 'Nam',
    },
    {
        id: 'ticket-three',
        code: 'TKT-003',
        title: 'Hỏng quạt điện',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        priority: 'URGENT',
        reporterName: 'Nguyễn Thị Ánh',
    },
    {
        id: 'ticket-four',
        code: 'TKT-004',
        title: 'Repair door',
        category: 'MAINTENANCE',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
    },
    {
        id: 'ticket-five',
        code: 'TKT-005',
        title: 'Old issue',
        category: 'MAINTENANCE',
        status: 'CLOSED',
        priority: 'MEDIUM',
    },
    {
        id: 'ticket-six',
        code: 'TKT-006',
        title: 'Other issue',
        category: 'PLUMBING',
        status: 'REJECTED',
        priority: 'LOW',
    },
];
const transferData = [
    {
        id: 'abcd1234-5678-4000-8000-123456789012',
        status: 'PENDING',
        reason: 'Muốn chuyển phòng cùng bạn',
        fromRoomId: 'room-a201',
        toRoomId: 'room-b302',
        createdAt: '2026-11-20',
    },
    {
        id: 'efgh5678-1234-4000-8000-123456789012',
        status: 'APPROVED',
        reason: 'Need quiet room',
    },
    {
        id: 'ijkl9012-1234-4000-8000-123456789012',
        status: 'REJECTED',
        reason: 'Other room',
    },
];

function harness({
    width = 390,
    fontScale = 1,
    tickets: ticketFlags = {},
    transfers: transferFlags = {},
} = {}) {
    const calls = [],
        queryOptions = [],
        state = new Map(),
        cache = new Map();
    let frame;
    const query = (name, data, flags) => ({
        data,
        isLoading: false,
        isError: false,
        isRefetching: false,
        refetch: () => calls.push(name),
        ...flags,
    });
    const tickets = query('tickets-refetch', ticketData, ticketFlags);
    const transfers = query('transfers-refetch', transferData, transferFlags);
    const api = { getManagerTickets() {}, getManagerTransfers() {} };
    const interopComponents = new Map([['Pressable', 'InteropPressable']]);
    const wrapModule = { exports: {} };
    // Execute the installed JSX wrapper, including its cssInterop=false decision.
    vm.runInNewContext(
        fs.readFileSync(
            'node_modules/react-native-css-interop/dist/runtime/wrap-jsx.js',
            'utf8'
        ),
        {
            module: wrapModule,
            exports: wrapModule.exports,
            process: { env: { NODE_ENV: 'test' } },
            require: (name) =>
                name === './api'
                    ? { interopComponents }
                    : { maybeHijackSafeAreaProvider: (type) => type },
        }
    );
    const realJSX = require('react/jsx-runtime');
    const jsxRuntime = {
        ...realJSX,
        jsx: wrapModule.exports.default(realJSX.jsx),
        jsxs: wrapModule.exports.default(realJSX.jsxs),
    };
    const mocks = {
        '@/features/account/components/ServicePage': {
            __esModule: true,
            default: 'ServicePage',
            ServiceFilters: 'ServiceFilters',
            ServiceState: 'ServiceState',
        },
        '@/features/account/hooks/useStudentServiceQuery': {
            useStudentServiceQuery: () => ({ data: [{
                ...transferData[1],
                executionStatus: 'MOVED',
                reviewNote: 'Move approved for next week',
                createdAt: '2026-11-20T12:00:00',
            }] }),
        },
        '@/features/transfers/transfer.api': { getMyTransfers() {} },
        '@/components/feedback/FeatureInfo': { __esModule: true, default: 'FeatureInfo' },
        '@/components/forms/SelectionControls': require('./helpers/filter-chip-mock.cjs'),
        react: {
            ...React,
            useMemo: (fn) => fn(),
            useState(initial) {
                const key = `${frame.path}:${frame.cursor++}`;
                if (!state.has(key))
                    state.set(
                        key,
                        typeof initial === 'function' ? initial() : initial
                    );
                return [
                    state.get(key),
                    (next) =>
                        state.set(
                            key,
                            typeof next === 'function'
                                ? next(state.get(key))
                                : next
                        ),
                ];
            },
        },
        'react-native-css-interop/jsx-runtime': jsxRuntime,
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'Pressable',
                    'ScrollView',
                    'TouchableOpacity',
                    'TextInput',
                    'ActivityIndicator',
                    'RefreshControl',
                ].map((n) => [n, n])
            ),
            Keyboard: { dismiss: () => calls.push('dismiss-keyboard') },
            useWindowDimensions: () => ({ width, fontScale }),
        },
        '@/theme/theme': {
            ...tokens,
            resolveButtonColors: require('../src/theme/button-colors.ts').resolveButtonColors,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/features/tickets/manager-ticket.api': api,
        '@/features/transfers/manager-transfer.api': api,
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'operator', roles: ['STAFF'] } }),
        },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: ({ rightAction, ...props }) =>
                React.createElement('Header', props, rightAction) },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'KeyboardScroll',
        },
        'expo-router': {
            useRouter: () => ({ push: (route) => calls.push(route) }),
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
        '@tanstack/react-query': {
            useQuery: (options) => {
                queryOptions.push(options);
                return options.queryKey[0] === 'manager-tickets'
                    ? tickets
                    : transfers;
            },
        },
    };
    function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                jsxImportSource: 'react-native-css-interop',
            },
        }).outputText;
        vm.runInNewContext(code, {
            module,
            exports: module.exports,
            require(name) {
                if (name in mocks) return mocks[name];
                const shellMocks = require('./helpers/header-shell-mocks.cjs')(
                    mocks
                );
                if (name in shellMocks) return shellMocks[name];
                if (name.startsWith('@/') || name.startsWith('.')) {
                    const target = name.startsWith('@/')
                        ? path.resolve('src', name.slice(2))
                        : path.resolve(path.dirname(file), name);
                    const ext = ['.tsx', '.ts', '.js'].find((ext) =>
                        fs.existsSync(target + ext)
                    );
                    return load(target + ext);
                }
                return require(name);
            },
        });
        return module.exports;
    }
    let nodes = [],
        components = [];
    function walk(element, scope = 'root') {
        if (!React.isValidElement(element)) return;
        if (typeof element.type === 'function') {
            components.push({ name: element.type.name, props: element.props });
            const prior = frame;
            frame = { path: `${scope}/${element.type.name}`, cursor: 0 };
            const result = element.type(element.props);
            frame = prior;
            return walk(result, `${scope}/result`);
        }
        nodes.push(element);
        React.Children.forEach(element.props.children, (child, index) =>
            walk(child, `${scope}/${child?.key ?? index}`)
        );
    }
    const Screen = load('src/features/requests/screens/RequestsScreen.tsx').default;
    function render(Component = Screen, props = {}) {
        nodes = [];
        components = [];
        walk(React.createElement(Component, props));
        return { nodes, components };
    }
    const h = {
        calls,
        queryOptions,
        api,
        tickets,
        transfers,
        load,
        render,
        get nodes() {
            return nodes;
        },
        get components() {
            return components;
        },
        find(label) {
            const node = nodes.find(
                (n) => n.props.accessibilityLabel === label
            );
            assert.ok(node, `Missing control: ${label}`);
            return node;
        },
        press(label) {
            h.find(label).props.onPress();
            render();
        },
        search(value) {
            nodes.find((n) => n.type === 'TextInput').props.onChangeText(value);
            render();
        },
        input() {
            return nodes.find((n) => n.type === 'TextInput');
        },
        rows() {
            return nodes.filter(
                (n) =>
                    (n.type === 'Pressable' || n.type === 'TouchableOpacity') &&
                    n.props.accessibilityLabel !== 'Open ticket SLA report' &&
                    /^(Open ticket|Review room transfer)/.test(
                        n.props.accessibilityLabel
                    )
            );
        },
        states() {
            return components.filter((n) => n.name === 'AsyncState');
        },
        texts() {
            return nodes
                .filter((n) => n.type === 'Text')
                .flatMap((n) => [n.props.children].flat(Infinity))
                .join(' ');
        },
    };
    render();
    return h;
}
const flat = (styles) =>
    Object.assign({}, ...[styles].flat(Infinity).filter(Boolean));

function component(h, name) {
    const c = h.components.find((c) => c.name === name);
    assert.ok(c, name);
    return c;
}
function textOf(node) {
    return React.isValidElement(node)
        ? React.Children.toArray(node.props.children).map(textOf).join('')
        : String(node ?? '');
}
function button(h, prefix) {
    const n = h.nodes.find(
        (n) => ['TouchableOpacity', 'Pressable'].includes(n.type) && textOf(n).toLowerCase().startsWith(prefix.toLowerCase())
    );
    assert.ok(n, prefix);
    return n;
}
function select(h, prefix) {
    button(h, prefix).props.onPress();
    h.render();
}
function statusCount(h, value) {
    return component(h, 'StatusRow').props.counts.filter(
        (i) => i.status === value
    ).length;
}

test('Requests uses Dashboard-colored full-width groups and retains legacy search/filters/SLA/query functions', () => {
    const h = harness();
    assert.equal(h.find('Tickets').props.accessibilityState.selected, true);
    assert.equal(h.find('Tickets').props.style.flex, 1);
    assert.equal(h.find('Tickets').props.style.backgroundColor, '#FFEDD5');
    assert.equal(h.find('Tickets').props.style.borderBottomColor, '#F97316');
    assert.equal(h.find('Tickets').props.style.minHeight, 48);
    assert.equal(h.find('Tickets').props.style.borderBottomWidth, 3);
    assert.notEqual(typeof h.find('Tickets').props.style, 'function');
    assert.equal(component(h, 'RequestSearchBar').props.variant, undefined);
    assert.equal(component(h, 'FilterRow').props.value, 'ALL');
    assert.equal(component(h, 'PriorityFilterRow').props.value, 'ALL');
    assert.equal(component(h, 'StatusRow').props.value, 'OPEN');
    assert.deepEqual(
        JSON.parse(JSON.stringify(h.queryOptions.map((o) => o.queryKey))),
        [
            ['manager-tickets', { userId: 'operator', roles: ['STAFF'] }],
            ['manager-transfers', { userId: 'operator', roles: ['STAFF'] }],
        ]
    );
    assert.equal(h.queryOptions[0].queryFn, h.api.getManagerTickets);
    assert.equal(h.queryOptions[1].queryFn, h.api.getManagerTransfers);
    assert.deepEqual(Array.from(component(h, 'StatusRow').props.options), [
        'OPEN',
        'IN_PROGRESS',
        'RESOLVED',
        'REJECTED',
        'CLOSED',
    ]);
    assert.deepEqual(Array.from(component(h, 'FilterRow').props.options), [
        'ALL',
        'ELECTRICITY',
        'PLUMBING',
        'MAINTENANCE',
    ]);
    assert.equal(
        h.nodes.find((n) => n.type === 'KeyboardScroll').props.className,
        'px-4'
    );
    assert.ok(
        !h.components.some((c) =>
            ['GroupTabs', 'FilterStrip', 'AsyncState'].includes(
                c.name
            )
        )
    );
    h.find('Open ticket SLA report').props.onPress();
    assert.equal(h.calls.pop(), '/operations/ticket-metrics');
    h.input().props.onSubmitEditing();
    assert.deepEqual(h.calls.splice(0), ['dismiss-keyboard']);
    h.press('Transfers');
    assert.equal(h.find('Transfers').props.style.backgroundColor, '#DBEAFE');
    assert.ok(h.nodes.some((node) => node.props.accessibilityElementsHidden && node.props.style?.opacity === 0));
    assert.equal(component(h, 'StatusRow').props.value, 'PENDING');
    assert.deepEqual(Array.from(component(h, 'StatusRow').props.options), [
        'PENDING',
        'APPROVED',
        'REJECTED',
    ]);
});

test('Independent search, status, category and priority survive group switching and group-scoped Clear', () => {
    const h = harness();
    h.search(' HONG anh ');
    select(h, 'ELECTRICITY');
    select(h, 'URGENT');
    select(h, 'RESOLVED');
    assert.equal(h.rows().length, 1);
    assert.ok(h.rows()[0].props.accessibilityLabel.includes('TKT-003'));
    h.press('Transfers');
    assert.equal(h.input().props.value, '');
    h.search(' CHUYEN a201 ');
    assert.equal(h.rows().length, 1);
    select(h, 'APPROVED');
    assert.equal(h.rows().length, 0);
    h.press('Tickets');
    assert.equal(h.input().props.value, ' HONG anh ');
    assert.equal(component(h, 'StatusRow').props.value, 'RESOLVED');
    assert.equal(component(h, 'FilterRow').props.value, 'ELECTRICITY');
    assert.equal(component(h, 'PriorityFilterRow').props.value, 'URGENT');
    h.press('Clear tickets search');
    assert.equal(h.input().props.value, '');
    assert.equal(component(h, 'StatusRow').props.value, 'RESOLVED');
    assert.equal(component(h, 'FilterRow').props.value, 'ELECTRICITY');
    h.press('Transfers');
    assert.equal(h.input().props.value, ' CHUYEN a201 ');
    assert.equal(component(h, 'StatusRow').props.value, 'APPROVED');
    assert.deepEqual(h.calls, []);
});

test('Legacy filters retain all priority options and count after search/category/priority before selected status', () => {
    const h = harness();
    for (const label of ['All priorities', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'])
        assert.ok(button(h, label));
    h.search('hong anh');
    assert.equal(statusCount(h, 'OPEN'), 1);
    assert.equal(statusCount(h, 'RESOLVED'), 1);
    assert.equal(statusCount(h, 'CLOSED'), 0);
    assert.equal(h.rows().length, 1);
    select(h, 'LOW');
    assert.equal(statusCount(h, 'OPEN'), 0);
    assert.equal(statusCount(h, 'RESOLVED'), 0);
    assert.equal(h.input().props.value, 'hong anh');
    assert.ok(component(h, 'EmptyState').props.label.startsWith('No matches'));
    h.press('Clear tickets search');
    assert.equal(component(h, 'PriorityFilterRow').props.value, 'LOW');
    assert.equal(h.rows().length, 1);
});

test('Legacy loading/error keeps header, controlled search, filters and empty-state gating', () => {
    for (const flags of [
        { data: undefined, isLoading: true },
        { data: undefined, isError: true },
    ]) {
        const h = harness({ tickets: flags });
        h.search('needle');
        assert.ok(
            h.nodes.some(
                (n) => n.type === 'Header' && n.props.title === 'Requests'
            )
        );
        assert.equal(h.input().props.value, 'needle');
        assert.ok(component(h, 'StatusRow'));
        assert.ok(!h.components.some((c) => c.name === 'EmptyState'));
        if (flags.isLoading)
            assert.ok(h.nodes.some((n) => n.type === 'ActivityIndicator'));
        else assert.ok(h.texts().includes('Could not load requests.'));
    }
});

test('Legacy cached records remain on read failure and manual Refresh refetches both queries only', () => {
    const h = harness({ tickets: { isError: true, data: ticketData } });
    assert.equal(h.rows().length, 2);
    assert.deepEqual(h.calls, []);
    assert.equal(
        h.nodes.find((n) => n.type === 'KeyboardScroll').props.refreshControl,
        undefined
    );
    h.nodes
        .find((n) => n.props.accessibilityLabel === 'Refresh list')
        .props.onPress();
    assert.deepEqual(h.calls, ['tickets-refetch', 'transfers-refetch']);
    const mixed = harness({ transfers: { isError: true, data: undefined } });
    assert.equal(mixed.rows().length, 2);
    assert.ok(!mixed.components.some((c) => c.name === 'EmptyState'));
});

test('Requests sticky Refresh row stays correctly indexed across loading and error states', () => {
    for (const flags of [
        {},
        { tickets: { isLoading: true } },
        { tickets: { isError: true } },
        { tickets: { isLoading: true, isError: true } },
    ]) {
        const h = harness(flags);
        const scroll = h.nodes.find((node) => node.type === 'KeyboardScroll');
        const children = React.Children.toArray(scroll.props.children);
        const sticky = children[scroll.props.stickyHeaderIndices[0]];
        assert.equal(sticky.props.nativeID, 'requests-refresh-row');
        assert.equal(sticky.props.style.backgroundColor, '#F4FAFD');
        assert.equal(scroll.props.refreshControl, undefined);
    }
});

test('Legacy empty/no-match copy and search Clear preserve caller state and never auto-clear', () => {
    const empty = harness({ tickets: { data: [] } });
    assert.equal(
        component(empty, 'EmptyState').props.label,
        'No tickets match this view.'
    );
    const h = harness();
    h.search('nothing-matches');
    assert.ok(component(h, 'EmptyState').props.label.startsWith('No matches'));
    assert.equal(h.input().props.value, 'nothing-matches');
    assert.deepEqual(h.calls, []);
    h.press('Clear tickets search');
    assert.equal(h.rows().length, 2);
});

test('Kept ticket component preserves full metadata, semantic status/priority, long text and exact detail route', () => {
    const h = harness();
    const Row = h.load(
        'src/features/requests/components/RequestListRows.tsx'
    ).TicketRequestRow;
    for (const status of [
        'OPEN',
        'IN_PROGRESS',
        'RESOLVED',
        'CLOSED',
        'REJECTED',
        'UNKNOWN',
    ]) {
        const item = {
            ...ticketData[0],
            title: 'Hỏng bóng đèn điện '.repeat(12),
            status,
        };
        h.render(Row, { item, isLast: true });
        assert.deepEqual(
            h.components
                .filter((c) => c.name === 'DomainStatusBadge')
                .map((c) => c.props.domain),
            ['ticket', 'ticketPriority']
        );
        for (const text of [
            item.title,
            'TKT-001',
            'Nguyễn Thị Ánh',
            'ELECTRICITY',
        ])
            assert.ok(h.texts().includes(text));
        assert.ok(
            !h.nodes.some(
                (n) => n.type === 'Text' && n.props.numberOfLines !== undefined
            )
        );
        h.rows()[0].props.onPress();
        assert.equal(h.calls.at(-1).pathname, '/operations/ticket/[id]');
        assert.equal(h.calls.at(-1).params.id, item.id);
        const badge = h
            .load('src/components/data-display/DomainStatusBadge.tsx')
            .domainBadgeDisplay('ticket', status);
        assert.equal(
            badge.tone,
            status === 'RESOLVED'
                ? 'warning'
                : status === 'CLOSED'
                  ? 'success'
                  : status === 'UNKNOWN'
                    ? 'neutral'
                    : status === 'REJECTED'
                      ? 'danger'
                      : 'info'
        );
    }
});

test('Kept ticket row bypasses NativeWind JSX substitution and retains pressed fill and dimensions', () => {
    const h = harness();
    const row = h.rows()[0];
    assert.equal(row.type, 'Pressable');
    const normal = row.props.style({ pressed: false }),
        pressed = row.props.style({ pressed: true });
    assert.equal(normal.minHeight, 48);
    assert.equal(normal.padding, 16);
    assert.notEqual(normal.backgroundColor, pressed.backgroundColor);
    assert.equal(normal.padding, pressed.padding);
    assert.equal(normal.minHeight, pressed.minHeight);
    assert.equal(component(h, 'TicketRequestRow').props.isLast, true);
    assert.ok(!h.components.some((c) => c.name === 'TransferRequestRow'));
});

test('Restored transfer cards retain prefix/reason/date/status and original navigation', () => {
    const h = harness();
    h.press('Transfers');
    assert.equal(
        component(h, 'TransferCard').props.item.id,
        transferData[0].id
    );
    assert.ok(h.texts().includes('ABCD1234'));
    assert.ok(h.texts().includes(transferData[0].reason));
    assert.ok(h.texts().includes('Requested'));
    const row = h.rows()[0];
    assert.equal(row.type, 'TouchableOpacity');
    row.props.onPress();
    assert.equal(h.calls.at(-1).pathname, '/operations/details/transfer/[id]');
    assert.equal(h.calls.at(-1).params.id, transferData[0].id);
});

test('My transfers uses the shared transfer card and the Primary/Form create action', () => {
    const h = harness();
    const Screen = h.load('src/features/transfers/screens/MyTransfersScreen.tsx').default;
    h.render(Screen);

    const item = transferData[1];
    const card = component(h, 'TransferRequestCard');
    assert.equal(card.props.item.id, item.id);
    assert.match(h.texts(), /EFGH5678.*Need quiet room.*Room transfer completed.*Move approved for next week.*Requested\s+Nov 20, 2026/);
    const action = h.find('New transfer request');
    assert.equal(flat(action.props.style).minHeight, tokens.DormlyButton.sizes.form.minHeight);
    action.props.onPress();
    h.find(`Open room transfer efgh5678, Approved, ${item.reason}, Room transfer completed`).props.onPress();
    assert.equal(h.calls.at(-2), '/student/requests/transfer');
    assert.equal(h.calls.at(-1).pathname, '/student/requests/transfers/[id]');
    assert.equal(h.calls.at(-1).params.id, item.id);
});

test('Filters remain compact and SLA uses header-specific button density', () => {
    const h = harness();
    assert.equal(component(h, 'SlaReportButton').props.variant, undefined);
    assert.equal(
        h.find('Open ticket SLA report').props.style.borderColor,
        'rgba(255, 255, 255, 0.35)'
    );
    assert.equal(
        h.find('Open ticket SLA report').props.style.minHeight,
        36
    );
    assert.equal(
        button(h, 'URGENT').props.accessibilityRole,
        'radio'
    );
    assert.equal(
        button(h, 'OPEN').props.accessibilityRole,
        'radio'
    );
    assert.equal(h.find('Tickets').props.style.flex, 1);
    assert.equal(h.find('Transfers').props.style.flex, 1);
    assert.equal(
        h.input().props.className,
        'min-w-0 flex-1 text-[#1E293B]'
    );
});
