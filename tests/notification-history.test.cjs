const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness() {
    const states = [],
        cache = new Map();
    let cursor = 0;
    const h = {
        calls: [],
        detailOptions: [],
        details: {},
        dimensions: { width: 390, fontScale: 1 },
    };
    h.logs = {
        data: { pages: [] },
        refetch() {
            h.calls.push('refresh');
        },
        fetchNextPage() {
            h.calls.push('next');
        },
    };
    const mocks = {
        '@/components/forms/SelectionControls': require('./helpers/filter-chip-mock.cjs'),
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
            Keyboard: { dismiss() {} },
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/components/ui/ActionButton': 'Button',
        '@/components/forms/FormField': 'Field',
        '@/components/ui/SemanticBadge': 'Badge',
        '@/features/notifications/components/NotificationPriorityBadge': 'Priority',
        '@/components/ui/SectionCard': 'Card',
        '@/components/layout/header/ListRefreshButton': 'Refresh',
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'ScrollView',
        },
        '@/components/layout/header/HeaderChrome': 'HeaderChrome',
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView: 'HeaderScrollView',
        },
        '@/components/layout/header/ScrollHeaderFilters': 'ScrollHeaderFilters',
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/components/data-display/SectionTitle': { __esModule: true, default: 'SectionTitle' },
        '@/features/notifications/components/AdminNotificationComposer': 'Composer',
        '@/providers/AuthProvider': { useAuth: () => ({ hasRole: () => true }) },
        'expo-router': {
            useRouter: () => ({
                back() {
                    h.calls.push('back');
                },
            }),
        },
        '@/features/notifications/app-notifications.utils': require('../src/features/notifications/app-notifications.utils.ts'),
        '@/features/notifications/notification.api': {
            getNotificationLogs(filters, page) {
                h.calls.push({ filters, page });
            },
            getNotificationLog(id) {
                h.calls.push(id);
            },
        },
        '@tanstack/react-query': {
            useInfiniteQuery(options) {
                h.infinite = options;
                return h.logs;
            },
            useQuery(options) {
                h.detailOptions.push(options);
                return {
                    ...(h.details[options.queryKey[1]] ?? {}),
                    refetch() {
                        h.calls.push('detail-retry');
                    },
                };
            },
        },
    };
    const files = {
        './NotificationHistoryCard':
            'src/features/notifications/components/NotificationHistoryCard.tsx',
        '@/components/forms/ManagementListControls':
            'src/components/forms/ManagementListControls.tsx',
        '@/features/notifications/components/NotificationHistory':
            'src/features/notifications/components/NotificationHistory.tsx',
    };
    h.load = (file) => {
        if (cache.has(file)) return cache.get(file);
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
                if (name === 'react/jsx-runtime') return require(name);
                if (name in mocks) return mocks[name];
                if (name in files) return h.load(files[name]);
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
        h.detailOptions = [];
        return expand(React.createElement(Component, props));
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
        (n) => n.props.label === label || n.props.accessibilityLabel === label
    );
const entry = {
    eventId: 'e1',
    recipient: 'person@example.com',
    subject: 'A notification',
    channel: 'EMAIL',
    status: 'QUEUED',
    message: 'List message',
    sourceService: 'dormly',
    retryCount: 0,
    createdAt: '2026-12-03T10:00:00Z',
};
const historyPath =
    'src/features/notifications/components/NotificationHistory.tsx';

test('history commits exact recipient filters and keeps server codes/pagination/refresh', () => {
    const h = harness(),
        History = h.load(historyPath).default;
    h.logs.data = {
        pages: [
            { content: [entry], totalElements: 22, number: 0, last: false },
            { content: [{ ...entry, eventId: 'e2' }], number: 1, last: false },
        ],
    };
    h.logs.hasNextPage = true;
    let tree = h.render(History);
    assert.match(text(tree), /22/);
    assert.equal(h.infinite.initialPageParam, 0);
    assert.equal(
        h.infinite.getNextPageParam({ last: true, number: 1 }),
        undefined
    );
    byLabel(tree, 'Recipient').props.onChangeText('  EXACT@example.com  ');
    tree = h.render(History);
    assert.equal(h.infinite.queryKey[1].recipient, undefined);
    byLabel(tree, 'Apply').props.onPress();
    byLabel(tree, 'Channel: In-app').props.onPress();
    byLabel(tree, 'Status: Failed').props.onPress();
    tree = h.render(History);
    assert.equal(h.infinite.queryKey[1].recipient, 'EXACT@example.com');
    assert.equal(h.infinite.queryKey[1].channel, 'WEBSOCKET');
    assert.equal(h.infinite.queryKey[1].status, 'FAILED');
    h.infinite.queryFn({ pageParam: 2 });
    assert.equal(h.calls.at(-1).page, 2);
    assert.equal(h.infinite.getNextPageParam({ last: false, number: 1 }), 2);
    nodes(tree)
        .find((n) => n.type === 'Refresh')
        .props.onPress();
    byLabel(tree, 'Load more').props.onPress();
    assert.ok(h.calls.includes('refresh'));
    assert.ok(h.calls.includes('next'));
});

test('Residents filter groups retain selections through collapse in compact and default layouts', () => {
    for (const compact of [false, true]) {
        const h = harness(),
            { ManagementFilterPanel } = h.load(
                'src/components/forms/ManagementListControls.tsx'
            );
        const group = {
            id: 'channel',
            label: 'Channel',
            icon: 'mail-outline',
            value: 'EMAIL',
            onChange: (value) => h.calls.push(value),
            options: [
                { value: 'All', label: 'All' },
                { value: 'EMAIL', label: 'Email' },
            ],
        };
        let tree = h.render(ManagementFilterPanel, {
            compact,
            groups: [group],
        });
        assert.equal(
            byLabel(tree, 'Channel').props.accessibilityState.expanded,
            true
        );
        assert.equal(
            byLabel(tree, 'Channel: Email').props.accessibilityState.selected,
            true
        );
        byLabel(tree, 'Channel').props.onPress();
        tree = h.render(ManagementFilterPanel, { compact, groups: [group] });
        assert.equal(
            byLabel(tree, 'Channel').props.accessibilityState.expanded,
            false
        );
        assert.equal(byLabel(tree, 'Channel: Email'), undefined);
        assert.match(text(tree), /Email/);
        byLabel(tree, 'Channel').props.onPress();
        tree = h.render(ManagementFilterPanel, { compact, groups: [group] });
        byLabel(tree, 'Channel: All').props.onPress();
        assert.equal(h.calls.at(-1), 'All');
    }
});

test('history detail stays lazy/fresh, uses server metadata and preserves retry/full text', () => {
    const h = harness(),
        History = h.load(historyPath).default;
    h.logs.data = { pages: [{ content: [entry], totalElements: 1 }] };
    let tree = h.render(History);
    assert.equal(h.detailOptions[0].enabled, false);
    assert.doesNotMatch(text(tree), /List message/);
    h.details.e1 = {
        data: {
            ...entry,
            status: 'FAILED',
            message: 'Complete fresh message',
            priority: 'Important',
            processedAt: '2026-12-03T11:00:00Z',
            retryCount: 3,
            errorMessage: 'Server failure',
        },
        isError: true,
    };
    byLabel(tree, 'View details for A notification').props.onPress();
    tree = h.render(History);
    assert.equal(h.detailOptions[0].enabled, true);
    assert.equal(h.detailOptions[0].staleTime, 0);
    h.detailOptions[0].queryFn();
    assert.equal(h.calls.at(-1), 'e1');
    const output = text(tree).replace(/\s+/g, ' ');
    assert.match(output, /Complete fresh message/);
    assert.match(output, /Retries: 3/);
    assert.match(output, /Source: dormly/);
    assert.match(output, /Event: e1/);
    assert.match(output, /Processed:/);
    assert.match(output, /Server failure/);
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.type === 'Text' &&
                n.props.selectable &&
                text(n) === 'Complete fresh message'
        )
    );
    byLabel(tree, 'Could not refresh details. Retry').props.onPress();
    assert.equal(h.calls.at(-1), 'detail-retry');
});

test('history distinguishes unavailable totals, empty, cached-error and unknown status/priority', () => {
    const h = harness(),
        History = h.load(historyPath).default;
    h.logs.isLoading = true;
    delete h.logs.data;
    let tree = h.render(History);
    assert.match(text(tree), /—/);
    assert.doesNotMatch(text(tree), /No matching/);
    h.logs.isLoading = false;
    h.logs.data = { pages: [{ content: [], totalElements: 0 }] };
    tree = h.render(History);
    assert.match(text(tree), /No matching notification records/);
    h.logs.isError = true;
    h.logs.data = {
        pages: [
            {
                content: [
                    { ...entry, status: 'UNKNOWN', subject: 'Emergency text' },
                ],
                totalElements: 1,
            },
        ],
    };
    tree = h.render(History);
    assert.ok(
        byLabel(
            tree,
            'Could not refresh history. Showing previous records. Retry'
        )
    );
    assert.equal(
        nodes(tree).find((n) => n.type === 'Badge').props.tone,
        'neutral'
    );
    assert.equal(
        nodes(tree).find((n) => n.type === 'Priority').props.priority,
        undefined
    );
});

test('notification route mounts send draft and uses a direct sticky history heading below filters', () => {
    const h = harness(),
        Screen = h.load(
            'src/features/notifications/screens/NotificationCenterScreen.tsx'
        ).default;
    let tree = h.render(Screen);
    assert.ok(nodes(tree).some((n) => n.type === 'Composer'));
    byLabel(tree, 'Send history').props.onPress();
    tree = h.render(Screen);
    const scroll = nodes(tree).find((n) => n.type === 'HeaderScrollView');
    assert.equal(scroll.props.stickyHeaderIndices[0], 2);
    const direct = React.Children.toArray(scroll.props.children);
    assert.equal(direct.length, 4);
    assert.match(text(direct[2]), /Send history/);
    assert.ok(nodes(direct[1]).some((n) => n.type === 'ScrollHeaderFilters'));
    assert.ok(nodes(tree).some((n) => n.type === 'Composer'));
    byLabel(tree, 'Recipient').props.onChangeText('keep@example.com');
    tree = h.render(Screen);
    byLabel(tree, 'Apply').props.onPress();
    tree = h.render(Screen);
    byLabel(tree, 'Send notification').props.onPress();
    tree = h.render(Screen);
    byLabel(tree, 'Send history').props.onPress();
    tree = h.render(Screen);
    assert.equal(byLabel(tree, 'Recipient').props.value, 'keep@example.com');
    assert.equal(h.infinite.queryKey[1].recipient, 'keep@example.com');
});
