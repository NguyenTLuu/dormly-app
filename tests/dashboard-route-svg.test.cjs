const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
function load(file, mocks, warnings = [], named = false) {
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
        console: { warn: (message) => warnings.push(message) },
        require(name) {
            const queryModule = loadQueryKeyModule(name);
            if (queryModule) return queryModule;
            if (name === '@/permissions/routePolicy') return require('../src/permissions/routePolicy.ts');
            if (name === '@/components/ui/ActionButton') return { LabeledButton: 'TouchableOpacity', ButtonLabel: 'Text' };
            if (name in mocks) return mocks[name];
            const shellMocks = require('./helpers/header-shell-mocks.cjs')(
                mocks
            );
            if (name in shellMocks) return shellMocks[name];
            if (name === './useDormlyHeaderMotion')
                return load('src/components/layout/header/useDormlyHeaderMotion.ts', mocks, warnings, true);
            if (name === 'react' || name === 'react/jsx-runtime')
                return require(name);
            throw Error(`Unexpected import ${name}`);
        },
    });
    return named ? module.exports : module.exports.default;
}
function nodes(node) {
    return React.isValidElement(node)
        ? [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
}
const theme = {
    ...tokens,
    DormlyTypography: tokens.DormlyTypographyPlatforms.default,
};
const native = {
    ...Object.fromEntries(
        [
            'View',
            'Text',
            'TouchableOpacity',
            'ScrollView',
            'RefreshControl',
            'StatusBar',
            'ActivityIndicator',
        ].map((n) => [n, n])
    ),
    useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
};

test('Dashboard routes expose their feature screens and reports keep their modes', () => {
    for (const [route, module] of [
        ['src/app/operations/(tabs)/dashboard.tsx', 'OperationsDashboardScreen'],
        ['src/app/student/(tabs)/home.tsx', 'StudentHomeScreen'],
    ]) {
        const screen = () => null;
        assert.equal(load(route, {
            ['@/features/dashboard/screens/' + module]: { __esModule: true, default: screen },
        }), screen);
    }
    const analytics = () => null;
    for (const [route, mode] of [
        ['report-summary', 'report'],
        ['room-overview', 'rooms'],
        ['issue-complaint-stats', 'operations'],
    ]) {
        const screen = load('src/app/manager-dashboard-details/' + route + '.tsx', {
            '@/features/reports/screens/AnalyticsScreen': {
                __esModule: true,
                default: analytics,
            },
        });
        const element = screen();
        assert.equal(element.type, analytics);
        assert.equal(element.props.mode, mode);
    }
});

test('ADMIN and STAFF land on the operational Dashboard', () => {
    for (const role of ['ADMIN', 'STAFF']) {
        const Index = load('src/app/index.tsx', {
            '@/providers/AuthProvider': {
                useAuth: () => ({
                    isBootstrapping: false,
                    isAuthenticated: true,
                    hasRole: (...roles) => roles.includes(role),
                    signOut() {},
                }),
            },
            'expo-router': { Redirect: 'Redirect' },
            'react-native': native,
        });
        assert.equal(Index().props.href, '/operations/dashboard');
    }
});

test('Operational Dashboard retains both queries, real summaries, all ten links, notification inbox and refetches', () => {
    const options = [],
        calls = [];
    const api = { getManagerTickets() {}, getManagerTransfers() {} };
    let dimensions = { width: 390, fontScale: 1 };
    const Dashboard = load('src/features/dashboard/screens/OperationsDashboardScreen.tsx', {
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { userId: 'operator', roles: ['STAFF'] },
                hasRole: () => true,
            }),
        },
        react: { ...React, useMemo: (fn) => fn() },
        'react-native': {
            ...native,
            useWindowDimensions: () => dimensions,
        },
        '@/theme/theme': theme,
        '@/components/feedback/AsyncState': 'AsyncState',
        '@/components/ui/SectionCard': 'Card',
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/features/reports/components/MetricTile': { __esModule: true, default: 'Metric' },
        '@/components/data-display/SectionTitle': { __esModule: true, default: 'Section' },
        '@/features/dashboard/components/DetailLinkCard': { __esModule: true, default: 'Link' },
        '@/providers/AppNotificationsProvider': {
            useAppNotifications: () => ({ unread: 7 }),
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'expo-router': {
            useRouter: () => ({ push: (href) => calls.push(href) }),
        },
        '@/features/tickets/manager-ticket.api': api,
        '@/features/transfers/manager-transfer.api': api,
        '@tanstack/react-query': {
            useQuery: (o) => {
                options.push(o);
                return {
                    data:
                        o.queryKey[0] === 'manager-tickets'
                            ? [
                                  { status: 'OPEN' },
                                  { status: 'IN_PROGRESS' },
                                  { status: 'CLOSED' },
                              ]
                            : [{ status: 'PENDING' }, { status: 'APPROVED' }],
                    isLoading: false,
                    isError: false,
                    refetch: () => calls.push(o.queryKey[0]),
                };
            },
        },
    });
    const tree = nodes(Dashboard());
    assert.deepEqual(
        options.map((o) => Array.from(o.queryKey)),
        [
            ['manager-tickets', { userId: 'operator', roles: ['STAFF'] }],
            ['manager-transfers', { userId: 'operator', roles: ['STAFF'] }],
        ]
    );
    assert.equal(options[0].queryFn, api.getManagerTickets);
    assert.equal(options[1].queryFn, api.getManagerTransfers);
    const metrics = tree.filter((n) => n.type === 'Metric');
    assert.deepEqual(
        metrics.map((n) => n.props.value),
        ['2', '1']
    );
    assert.ok(metrics.every((n) => n.props.presentation === undefined));
    assert.ok(metrics.every((n) => n.props.compactTypography === true));
    assert.ok(metrics.every((n) => n.props.className === 'flex-1'));
    assert.equal(metrics[0].props.caption, '1 pending · 1 in progress');
    for (const section of tree.filter((node) => node.type === 'Section')) {
        assert.equal(section.props.textStyle.fontSize, 14);
        assert.equal(section.props.textStyle.lineHeight, 20);
    }
    const links = tree.filter((n) => n.type === 'Link');
    assert.deepEqual(
        links.map((n) => n.props.href),
        [
            '/operations/requests',
            '/operations/requests',
            '/operations/dashboard/report-summary',
            '/operations/dashboard/room-overview',
            '/operations/dashboard/issue-complaint-stats',
            '/operations/invoices',
            '/operations/dashboard/notifications',
            '/operations/dashboard/incidents',
            '/operations/dashboard/noticeboard',
            '/admin/account-requests',
        ]
    );
    assert.ok(links.every((n) => n.props.presentation === undefined));
    assert.ok(
        tree
            .filter((n) => n.type === 'Card')
            .every((n) => n.props.variant === undefined)
    );
    const bell = tree.find((n) => n.type === 'Header').props.rightAction;
    assert.ok(
        nodes(bell).some((n) => n.type === 'Text' && n.props.children === 7)
    );
    bell.props.onPress();
    assert.equal(calls.pop(), '/operations/dashboard/notification-inbox');
    tree.find(
        (n) => n.type === 'ScrollView'
    ).props.refreshControl.props.onRefresh();
    assert.deepEqual(calls, ['manager-tickets', 'manager-transfers']);
    for (dimensions of [{ width: 320, fontScale: 1 }, { width: 390, fontScale: 1.5 }]) {
        const stacked = nodes(Dashboard()).filter((node) => node.type === 'Metric');
        assert.equal(stacked.length, 2);
        assert.ok(stacked.every((node) => node.props.className === 'w-full'));
    }
});

test('Actual SVG gradient parser reproduces .57 string warning and accepts both corrected header stops', () => {
    const warnings = [];
    const extract = load(
        'node_modules/react-native-svg/src/lib/extract/extractGradient.ts',
        {
            'react-native': { processColor: () => 0xff000000 },
            './extractOpacity': () => 1,
            './extractTransform': () => [],
            '../units': { objectBoundingBox: 0 },
        },
        warnings
    );
    extract(
        {
            id: 'broken',
            children: [
                React.createElement('Stop', {
                    offset: '.57',
                    stopColor: '#3474CB',
                }),
            ],
        },
        {}
    );
    assert.ok(
        warnings.some((w) =>
            w.includes('".57" is not a valid number or percentage string.')
        )
    );
    warnings.length = 0;
    const Header = load('src/components/layout/header/DormlyHeader.tsx', {
        '@/theme/theme': theme,
        react: {
            ...React,
            useId: () => 'gradient-id',
            useState: (initial) => [
                typeof initial === 'function' ? initial() : initial,
                () => {},
            ],
            useEffect() {},
            useCallback: (fn) => fn,
        },
        'react-native': {
            ...native,
            StyleSheet: { create: (styles) => styles, absoluteFill: {} },
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'expo-router': { useFocusEffect() {} },
        './ScrollHeaderScope': { useScrollHeader: () => null },
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({ top: 24, bottom: 0 }),
        },
        'react-native-svg': {
            __esModule: true,
            default: 'Svg',
            Defs: 'Defs',
            LinearGradient: 'LinearGradient',
            Stop: 'Stop',
            Path: 'Path',
            Rect: 'Rect',
        },
    });
    const gradients = nodes(Header({ title: 'Dashboard' })).filter(
        (n) => n.type === 'LinearGradient'
    );
    assert.equal(gradients.length, 2);
    for (const gradient of gradients) {
        const stops = React.Children.toArray(gradient.props.children);
        assert.equal(stops[1].props.offset, 0.57);
        const parsed = extract({ ...gradient.props, children: stops }, {});
        assert.deepEqual(
            Array.from(parsed.gradient).filter((_, index) => index % 2 === 0),
            [0, 0.57, 1]
        );
    }
    assert.deepEqual(warnings, []);
});

test('Dashboard links keep their layout and destination with standard type sizes', () => {
    const Card = load('src/features/dashboard/components/DetailLinkCard.tsx', {
        'react-native': native,
        '@/theme/theme': theme,
        'expo-router': { Link: 'Link' },
        '@expo/vector-icons': { Ionicons: 'Icon' },
    });
    const props = {
        href: '/operations/requests',
        title: 'Tickets',
        subtitle: 'Maintenance',
        icon: 'ticket-outline',
        accentColor: '#F97316',
        rightText: '2 open',
    };
    const card = Card(props);
    assert.equal(
        card.props.children.props.className,
        'flex-row items-center py-3.5 border-b border-gray-100'
    );
    assert.equal(card.props.href, props.href);
    assert.equal(card.props.asChild, true);
    const text = nodes(card).filter((n) => n.type === 'Text');
    assert.deepEqual(
        text.map((node) => [
            node.props.children,
            node.props.style.fontSize,
            node.props.style.lineHeight,
        ]),
        [['Tickets', 16, 22], ['Maintenance', 12, 16], ['2 open', 13, 18]]
    );
});

test('Dashboard metrics show whole labels and use standard type sizes', () => {
    const MetricTile = load('src/features/reports/components/MetricTile.tsx', {
        'react-native': native,
        '@/theme/theme': theme,
        '@expo/vector-icons': { Ionicons: 'Icon' },
    });
    const text = nodes(MetricTile({
        compactTypography: true,
        label: 'Pending transfers',
        value: '12',
        caption: '4 approved',
        icon: 'swap-horizontal-outline',
    })).filter((node) => node.type === 'Text');
    assert.deepEqual(
        text.map((node) => [
            node.props.children,
            node.props.style.fontSize,
            node.props.style.lineHeight,
        ]),
        [['Pending transfers', 13, 18], ['12', 16, 22], ['4 approved', 12, 16]]
    );
    assert.ok(text.every((node) => node.props.numberOfLines === undefined));
});

test('MetricTile card, row and hero retain their existing default presentation', () => {
    const MetricTile = load('src/features/reports/components/MetricTile.tsx', {
        'react-native': native,
        '@/theme/theme': theme,
        '@expo/vector-icons': { Ionicons: 'Icon' },
    });
    for (const variant of ['card', 'row', 'hero']) {
        const elements = nodes(MetricTile({
            variant, label: 'Legacy metric', value: '123', caption: 'Legacy caption',
            icon: 'people-outline', color: '#2563EB', bgColor: '#DBEAFE',
        }));
        assert.ok(elements.some((node) => node.type === 'Text' && node.props.children === 'Legacy metric'));
        assert.ok(elements.some((node) => node.type === 'Text' && node.props.children === '123'));
        if (variant !== 'hero') {
            assert.ok(elements.some((node) => node.type === 'Text' && node.props.numberOfLines === 1));
        }
    }
});
