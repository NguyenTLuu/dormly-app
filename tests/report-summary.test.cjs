const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness() {
    const cache = new Map();
    const states = [];
    let cursor = 0;
    const calls = [];
    const h = {
        dimensions: { width: 390, fontScale: 1 },
        query: {},
        calls,
    };
    const mocks = {
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'report-operator', roles: ['STAFF'] } }),
        },
        react: {
            ...React,
            useState(initial) {
                const index = cursor++;
                if (!(index in states)) states[index] = initial;
                return [
                    states[index],
                    (next) => {
                        states[index] =
                            typeof next === 'function'
                                ? next(states[index])
                                : next;
                    },
                ];
            },
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'ScrollView',
                    'RefreshControl',
                    'TouchableOpacity',
                ].map((name) => [name, name])
            ),
            useWindowDimensions: () => h.dimensions,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'react-native-svg': {
            default: 'Svg',
            Defs: 'Defs',
            LinearGradient: 'LinearGradient',
            Stop: 'Stop',
            Rect: 'Rect',
            Path: 'Path',
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/ui/ActionButton': { default: 'Button' },
        '@/components/forms/SelectionControls': { FilterChip: 'Chip', filterChipGap: 8 },
        '@/components/layout/header/HeaderChrome': { default: 'HeaderChrome' },
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView: 'HeaderScrollView',
        },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/features/reports/components/MetricTile': { __esModule: true, default: 'Metric' },
        '@/components/data-display/SectionTitle': { __esModule: true, default: 'SectionTitle' },
        '@/features/reports/operational-insights.api': {
            getOperationalInsights: () => {},
        },
        '@tanstack/react-query': {
            useQuery: (options) => {
                h.options = options;
                return h.query;
            },
        },
        'expo-router': {
            useRouter: () => ({
                back: () => calls.push('back'),
                push: (path) => calls.push(path),
            }),
        },
        '@/features/rooms/room-management.utils': require('../src/features/rooms/room-management.utils.ts'),
        '@/features/reports/report-dates.utils': {
            ...require('../src/features/reports/report-dates.utils.ts'),
            vietnamTimeInput: () => '2026-12-09T12:00',
        },
    };
    const files = {
        '@/features/reports/report-summary.utils': 'src/features/reports/report-summary.utils.ts',
        '@/features/reports/operational-insights.utils': 'src/features/reports/operational-insights.utils.ts',
        './ReportCharts': 'src/features/reports/components/ReportCharts.tsx',
        '@/features/reports/components/ReportCharts':
            'src/features/reports/components/ReportCharts.tsx',
        '@/features/reports/components/ReportSummaryContent':
            'src/features/reports/components/ReportSummaryContent.tsx',
        '@/features/reports/components/RoomStatisticsContent':
            'src/features/reports/components/RoomStatisticsContent.tsx',
        './StatisticsKpiBanner':
            'src/features/reports/components/StatisticsKpiBanner.tsx',
        '@/features/reports/components/StatisticsKpiBanner':
            'src/features/reports/components/StatisticsKpiBanner.tsx',
        './StatisticsMetrics':
            'src/features/reports/components/StatisticsMetrics.tsx',
        '@/features/tickets/components/ticket-metrics/TicketStatisticsContent':
            'src/features/tickets/components/ticket-metrics/TicketStatisticsContent.tsx',
        './MonthlyTicketActivity':
            'src/features/tickets/components/ticket-metrics/MonthlyTicketActivity.tsx',
        '@/features/tickets/components/ticket-metrics/MonthlyTicketActivity':
            'src/features/tickets/components/ticket-metrics/MonthlyTicketActivity.tsx',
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
                throw Error(`Unexpected import ${name}`);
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
    h.render = (Component, props) => {
        cursor = 0;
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
    if (typeof node === 'string' || typeof node === 'number')
        return String(node);
    return React.isValidElement(node)
        ? React.Children.toArray(node.props.children).map(text).join(' ')
        : '';
}
function fixture() {
    return {
        rooms: {
            asOf: Date.parse('2026-12-03'),
            nodes: [],
            nodeTypes: [],
            assignments: [],
            users: [],
        },
        tickets: [
            { status: 'OPEN', category: 'MAINTENANCE' },
            { status: 'RESOLVED', category: 'MAINTENANCE' },
            { status: 'REOPENED', category: 'OTHER' },
        ],
        transfers: [{ status: 'PENDING' }, { status: 'APPROVED' }],
    };
}

test('report monthly source falls back when operations is missing/empty and distinguishes missing counts from zero', () => {
    const { reportMonthlySeries } = harness().load(
        'src/features/reports/report-summary.utils.ts'
    );
    const data = fixture();
    data.overview = {
        ticketVolume: [{ month: '2026-01', created: 0, resolved: NaN }],
    };
    data.operations = { resolutionTrends: [] };
    assert.equal(reportMonthlySeries(data)[0].created, 0);
    assert.equal(reportMonthlySeries(data)[0].resolved, null);
    data.operations.resolutionTrends = [
        { month: '2026-02', created: 4, resolved: 2 },
    ];
    assert.equal(reportMonthlySeries(data)[0].month, '2026-02');
    delete data.operations;
    delete data.overview;
    assert.equal(reportMonthlySeries(data).length, 0);
});

test('chart geometry handles zero capacity/overflow and ticket counts retain unknown statuses', () => {
    const { chartRatio, reportTicketStatuses } = harness().load(
        'src/features/reports/report-summary.utils.ts'
    );
    assert.equal(chartRatio(3, 4), 0.75);
    assert.equal(chartRatio(4, 0), 0);
    assert.equal(chartRatio(Infinity, 2), 0);
    assert.equal(chartRatio(-1, 2), 0);
    assert.equal(chartRatio(5, 4), 1);
    const result = reportTicketStatuses(fixture().tickets);
    assert.equal(
        result.reduce((sum, item) => sum + item.count, 0),
        3
    );
    assert.equal(result.find((item) => item.status === 'REOPENED').count, 1);
});

test('monthly comparison uses a common zero baseline, announces values and distinguishes missing counts', () => {
    const h = harness();
    const { MonthlyTicketChart } = h.load(
        'src/features/reports/components/ReportCharts.tsx'
    );
    const props = {
        series: [
            { month: '2026-01', created: 4, resolved: 2 },
            { month: '2026-02', created: 0, resolved: null },
        ],
    };
    let tree = h.render(MonthlyTicketChart, props);
    assert.match(text(tree), /Common scale: 0–4/);
    assert.ok(
        nodes(tree).some(
            (node) =>
                node.props.accessibilityLabel ===
                '2026-02: 0 created, unavailable resolved tickets'
        )
    );
    const heights = nodes(tree)
        .filter((node) => node.props.style?.width === '70%')
        .map((node) => node.props.style.height);
    assert.deepEqual(heights, [112, 56, 0, 0]);
    assert.deepEqual(
        nodes(tree)
            .filter((node) => node.props.style?.width === '70%')
            .map((node) => node.props.style.backgroundColor),
        ['#5A8CD1', '#48978F', '#5A8CD1', '#48978F']
    );
    assert.doesNotMatch(text(tree), /View monthly values/);
    tree = h.render(MonthlyTicketChart, {
        series: [{ month: '2026-03', created: null, resolved: null }],
    });
    assert.match(text(tree), /Some monthly counts are unavailable/);
    assert.doesNotMatch(text(tree), /No tickets created or resolved/);
    tree = h.render(MonthlyTicketChart, {
        series: [{ month: '2026-03', created: 0, resolved: 0 }],
    });
    assert.match(text(tree), /No tickets created or resolved/);
});

test('report content preserves exact overcapacity/counts, labels unavailable capacity and supports large type', () => {
    const h = harness();
    h.dimensions = { width: 320, fontScale: 2 };
    const Content = h.load(
        'src/features/reports/components/ReportSummaryContent.tsx'
    ).default;
    const tree = h.render(Content, {
        data: fixture(),
        stale: true,
        onOpenSla: () => h.calls.push('sla'),
        rooms: {
            totalRooms: 2,
            fullRooms: 1,
            totalBeds: 2,
            occupiedBeds: 3,
            vacantBeds: 0,
            occupancyPercent: 150,
            byBuilding: [
                { id: 'a', name: 'Building A', occupied: 3, beds: 2, rooms: 1 },
                { id: 'b', name: 'Building B', occupied: 0, beds: 0, rooms: 1 },
            ],
        },
    });
    const output = text(tree);
    const periodChoices = nodes(tree).filter((node) => node.type === 'Chip');
    assert.deepEqual(
        periodChoices.map((node) => node.props.label),
        ['3 months', '6 months', '12 months']
    );
    assert.ok(periodChoices[0].props.selected);
    for (const value of [
        '150%',
        'Above capacity',
        'No capacity recorded',
        'Reopened',
        'pending transfers',
        'Monthly activity is unavailable',
        'Refresh failed',
    ])
        assert.ok(output.includes(value), value);
    nodes(tree)
        .find((node) => node.props.label === 'View ticket SLA report')
        .props.onPress();
    assert.deepEqual(h.calls, ['sla']);
});

test('report route retains operational query, back, pull refresh, SLA navigation and cached-error disclosure', () => {
    const h = harness();
    const Screen = h.load(
        'src/features/reports/screens/AnalyticsScreen.tsx'
    ).default;
    h.query = {
        data: fixture(),
        isError: true,
        isRefetching: true,
        refetch: () => h.calls.push('refresh'),
    };
    const tree = h.render(Screen, { mode: 'report' });
    assert.equal(h.options.queryKey[0], 'operational-insights');
    assert.equal(
        nodes(tree).find((node) => node.type === 'Header').props.title,
        'Report Summary'
    );
    nodes(tree)
        .find((node) => node.type === 'Header')
        .props.onBack();
    const refresh = nodes(tree).find((node) => node.type === 'HeaderScrollView')
        .props.refreshControl;
    assert.equal(refresh.props.refreshing, true);
    refresh.props.onRefresh();
    nodes(tree)
        .find((node) => node.props.label === 'View ticket SLA report')
        .props.onPress();
    assert.deepEqual(h.calls, [
        'back',
        'refresh',
        '/operations/ticket-metrics',
    ]);
    assert.match(text(tree), /Showing previously loaded figures/);
});

test('initial report loading/error never fabricate report charts', () => {
    const h = harness();
    const Screen = h.load(
        'src/features/reports/screens/AnalyticsScreen.tsx'
    ).default;
    h.query = { isLoading: true };
    assert.match(
        text(h.render(Screen, { mode: 'report' })),
        /Loading statistics/
    );
    h.query = { isError: true, refetch: () => h.calls.push('retry') };
    const tree = h.render(Screen, { mode: 'report' });
    assert.doesNotMatch(text(tree), /Room occupancy|0 occupied/);
    nodes(tree)
        .find((node) => node.type === 'TouchableOpacity')
        .props.onPress();
    assert.deepEqual(h.calls, ['retry']);
});

function roomSummaryFixture() {
    return {
        totalRooms: 3,
        fullRooms: 1,
        totalBeds: 6,
        occupiedBeds: 3,
        vacantBeds: 3,
        occupancyPercent: 50,
        byBuilding: [
            {
                id: 'a',
                name: 'Building A',
                rooms: 2,
                occupied: 2,
                beds: 4,
                floors: [
                    {
                        id: 'a1',
                        name: 'A / Floor 1',
                        occupied: 2,
                        beds: 4,
                        rooms: 2,
                        fullRooms: 1,
                    },
                ],
            },
            {
                id: 'b',
                name: 'Building B',
                rooms: 1,
                occupied: 1,
                beds: 2,
                floors: [
                    {
                        id: 'b1',
                        name: 'B / Floor 1',
                        occupied: 1,
                        beds: 2,
                        rooms: 1,
                        fullRooms: 0,
                    },
                ],
            },
        ],
    };
}

test('room statistics keeps building/floor counts and independent expand/collapse controls', () => {
    const h = harness();
    const Content = h.load(
        'src/features/reports/components/RoomStatisticsContent.tsx'
    ).default;
    const props = { rooms: roomSummaryFixture() };
    let tree = h.render(Content, props);
    assert.match(text(tree), /50%/);
    assert.doesNotMatch(text(tree), /A \/ Floor 1|B \/ Floor 1/);
    let toggle = nodes(tree).find(
        (node) => node.props.accessibilityLabel === 'Show floors for Building A'
    );
    assert.equal(toggle.props.accessibilityState.expanded, false);
    toggle.props.onPress();
    tree = h.render(Content, props);
    assert.match(text(tree), /A \/ Floor 1/);
    assert.doesNotMatch(text(tree), /B \/ Floor 1/);
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityLabel === 'Show floors for Building B'
        )
        .props.onPress();
    tree = h.render(Content, props);
    assert.match(text(tree), /A \/ Floor 1/);
    assert.match(text(tree), /B \/ Floor 1/);
    toggle = nodes(tree).find(
        (node) => node.props.accessibilityLabel === 'Hide floors for Building A'
    );
    assert.equal(toggle.props.accessibilityState.expanded, true);
    toggle.props.onPress();
    tree = h.render(Content, props);
    assert.doesNotMatch(text(tree), /A \/ Floor 1/);
    assert.match(text(tree), /B \/ Floor 1/);
});

test('room statistics distinguishes no capacity/no floors from zero occupancy and preserves overcapacity', () => {
    const h = harness();
    h.dimensions = { width: 320, fontScale: 2 };
    const Content = h.load(
        'src/features/reports/components/RoomStatisticsContent.tsx'
    ).default;
    const rooms = roomSummaryFixture();
    rooms.totalBeds = 0;
    rooms.occupiedBeds = 0;
    rooms.byBuilding = [
        {
            id: 'z',
            name: 'Unconfigured building',
            rooms: 0,
            occupied: 0,
            beds: 0,
            floors: [],
        },
    ];
    let tree = h.render(Content, { rooms, stale: true });
    assert.match(text(tree), /No bed capacity recorded/);
    assert.match(text(tree), /No floors recorded/);
    assert.match(text(tree), /Refresh failed/);
    assert.doesNotMatch(text(tree), /0%/);
    assert.equal(
        nodes(tree).filter(
            (node) => node.type === 'TouchableOpacity' && !node.props.disabled
        ).length,
        0
    );
    rooms.totalBeds = 2;
    rooms.occupiedBeds = 4;
    rooms.byBuilding[0].beds = 2;
    rooms.byBuilding[0].occupied = 4;
    tree = h.render(Content, { rooms });
    assert.match(text(tree), /200%/);
    assert.match(text(tree), /Above recorded capacity/);
    assert.doesNotMatch(text(tree), /-2 vacant/);
    assert.ok(nodes(tree).some((node) => node.props.style?.width === '100%'));
    rooms.byBuilding = [];
    assert.match(
        text(h.render(Content, { rooms })),
        /No building breakdown available/
    );
    rooms.totalRooms = 0;
    assert.match(
        text(h.render(Content, { rooms })),
        /No rooms or buildings recorded yet/
    );
});

test('room route retains actual assignment aggregates, query, back and pull refresh', () => {
    const h = harness();
    const Screen = h.load(
        'src/features/reports/screens/AnalyticsScreen.tsx'
    ).default;
    const data = fixture();
    data.rooms = {
        asOf: Date.parse('2026-12-03T00:00:00Z'),
        nodeTypes: [
            { id: 'B', name: 'Building', level: 1 },
            { id: 'F', name: 'Floor', level: 3 },
            { id: 'R', name: 'Room', level: 4 },
        ],
        nodes: [
            { id: 'b', name: 'Block A', nodeTypeId: 'B' },
            { id: 'f', name: 'Floor 1', nodeTypeId: 'F', parentId: 'b' },
            {
                id: 'r',
                name: '101',
                nodeTypeId: 'R',
                parentId: 'f',
                maxCapacity: 2,
            },
        ],
        assignments: [
            {
                id: 'current',
                roomNodeId: 'r',
                userId: 'u',
                startDate: '2026-01-01T00:00:00Z',
            },
            {
                id: 'future',
                roomNodeId: 'r',
                userId: 'v',
                startDate: '2027-01-01T00:00:00Z',
            },
        ],
        users: [],
    };
    h.query = {
        data,
        isRefetching: true,
        refetch: () => h.calls.push('refresh'),
    };
    let tree = h.render(Screen, { mode: 'rooms' });
    assert.equal(h.options.queryKey[0], 'operational-insights');
    assert.equal(
        nodes(tree).find((node) => node.type === 'Header').props.title,
        'Room Statistics'
    );
    assert.match(text(tree), /50%/);
    assert.doesNotMatch(text(tree), /100%/);
    nodes(tree)
        .find((node) => node.type === 'Header')
        .props.onBack();
    const refresh = nodes(tree).find((node) => node.type === 'HeaderScrollView')
        .props.refreshControl;
    assert.equal(refresh.props.refreshing, true);
    refresh.props.onRefresh();
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityLabel === 'Show floors for Block A'
        )
        .props.onPress();
    tree = h.render(Screen, { mode: 'rooms' });
    assert.match(text(tree), /Floor 1/);
    assert.deepEqual(h.calls, ['back', 'refresh']);
});

test('room initial loading/error displays retry without invented occupancy', () => {
    const h = harness();
    const Screen = h.load(
        'src/features/reports/screens/AnalyticsScreen.tsx'
    ).default;
    h.query = { isLoading: true };
    assert.match(
        text(h.render(Screen, { mode: 'rooms' })),
        /Loading statistics/
    );
    h.query = { isError: true, refetch: () => h.calls.push('retry') };
    const tree = h.render(Screen, { mode: 'rooms' });
    assert.doesNotMatch(text(tree), /Bed occupancy|0%/);
    nodes(tree)
        .find((node) => node.type === 'TouchableOpacity')
        .props.onPress();
    assert.deepEqual(h.calls, ['retry']);
});

test('ticket statistics preserves all statuses and compares actual categories in descending count order', () => {
    const h = harness();
    h.dimensions = { width: 320, fontScale: 2 };
    const Content = h.load(
        'src/features/tickets/components/ticket-metrics/TicketStatisticsContent.tsx'
    ).default;
    const tree = h.render(Content, {
        data: fixture(),
        onOpenSla: () => h.calls.push('sla'),
    });
    const output = text(tree).replace(/\s+/g, ' ');
    assert.match(output, /3 total tickets/i);
    assert.match(output, /Reopened/);
    assert.match(output, /1 pending transfers/);
    assert.ok(output.indexOf('Maintenance') < output.indexOf('Other'));
    assert.match(output, /Monthly activity is unavailable/);
    assert.doesNotMatch(output, /NaN|Infinity/);
    nodes(tree)
        .find((node) => node.props.label === 'View ticket SLA report')
        .props.onPress();
    assert.deepEqual(h.calls, ['sla']);
});

test('ticket statistics empty data is explicit and does not invent categories or monthly records', () => {
    const h = harness();
    const Content = h.load(
        'src/features/tickets/components/ticket-metrics/TicketStatisticsContent.tsx'
    ).default;
    const data = fixture();
    data.tickets = [];
    data.transfers = [];
    const output = text(
        h.render(Content, { data, stale: true, onOpenSla() {} })
    ).replace(/\s+/g, ' ');
    assert.match(output, /0 total tickets/i);
    assert.match(output, /0 pending transfers/);
    assert.match(output, /No tickets recorded/);
    assert.match(output, /No ticket categories recorded/);
    assert.match(output, /Monthly activity is unavailable/);
    assert.match(output, /Showing previously loaded ticket figures/);
    assert.doesNotMatch(output, /NaN|Infinity|Maintenance/);
});

test('ticket statistics keeps query/back/refresh/SLA and updates monthly activity together', () => {
    const h = harness();
    const Screen = h.load(
        'src/features/reports/screens/AnalyticsScreen.tsx'
    ).default;
    const data = fixture();
    data.operations = {
        resolutionTrends: Array.from({ length: 12 }, (_, index) => ({
            month: `2026-${String(index + 1).padStart(2, '0')}`,
            created: 4,
            resolved: index < 6 ? 5 : index < 9 ? 4 : 2,
        })),
    };
    h.query = {
        data,
        isRefetching: true,
        refetch: () => h.calls.push('refresh'),
    };
    let tree = h.render(Screen, { mode: 'operations' });
    assert.equal(h.options.queryKey[0], 'operational-insights');
    const header = nodes(tree).find((node) => node.type === 'Header');
    assert.equal(header.props.title, 'Ticket Statistics');
    header.props.onBack();
    const refresh = nodes(tree).find((node) => node.type === 'HeaderScrollView')
        .props.refreshControl;
    assert.equal(refresh.props.refreshing, true);
    refresh.props.onRefresh();
    nodes(tree)
        .find((node) => node.props.label === 'View ticket SLA report')
        .props.onPress();
    const activity = (view) => text(view).replace(/\s+/g, ' ');
    assert.doesNotMatch(activity(tree), /View monthly values|Jan 2026/);
    assert.match(activity(tree), /Total created 12 Total resolved 6/);
    assert.match(activity(tree), /Ticket resolution rate 50%/);
    assert.match(activity(tree), /Monthly resolution rates Month Created Resolved Rate \(%\)/);
    const rateRows = (view) => nodes(view).filter((node) =>
        node.props.accessibilityLabel?.includes(', resolution rate ')
    );
    assert.equal(rateRows(tree).length, 3);
    assert.equal(
        rateRows(tree)[0].props.accessibilityLabel,
        'Oct 2026, 4 created, 2 resolved, resolution rate 50%'
    );
    assert.deepEqual(
        nodes(rateRows(tree)[0]).filter((node) => node.type === 'Text')
            .map((node) => node.props.children),
        ['Oct 2026', 4, 2, '50%']
    );
    const table = nodes(tree).find(
        (node) => node.type === 'ScrollView' && node.props.onLayout
    );
    table.props.onLayout({ nativeEvent: { layout: { width: 320 } } });
    const cellGeometry = (row) =>
        nodes(row)
            .filter((node) => node.type === 'Text')
            .map((node) => {
                const style = Object.assign({}, ...node.props.style);
                return [style.width, style.textAlign];
            });
    for (const fontScale of [1, 2]) {
        h.dimensions.fontScale = fontScale;
        tree = h.render(Screen, { mode: 'operations' });
        const body = nodes(tree).find(
            (node) => node.type === 'ScrollView' && node.props.onLayout
        ).props.children;
        const headerGeometry = cellGeometry(React.Children.toArray(body.props.children)[0]);
        const expectedWidth = fontScale === 1 ? 320 : 496;
        assert.equal(body.props.style.width, expectedWidth);
        assert.equal(Math.round(headerGeometry.reduce((sum, [width]) => sum + width, 24)), expectedWidth);
        assert.deepEqual(headerGeometry.slice(1).map(([, alignment]) => alignment), ['right', 'right', 'right']);
        for (const row of rateRows(tree))
            assert.deepEqual(cellGeometry(row), headerGeometry);
    }
    for (const [period, firstMonth, created, resolved, periodRate, firstResolved, firstRate] of [
        [6, 'Jul', 24, 18, 75, 4, 100],
        [12, 'Jan', 48, 48, 100, 5, 125],
    ]) {
        nodes(tree)
            .find((node) => node.props.label === `${period} months`)
            .props.onPress();
        tree = h.render(Screen, { mode: 'operations' });
        assert.ok(nodes(tree).find(
            (node) => node.props.label === `${period} months`
        ).props.selected);
        assert.equal(nodes(tree).filter((node) =>
            node.props.accessibilityLabel?.endsWith('resolved tickets')
        ).length, period);
        assert.match(activity(tree), new RegExp(`${firstMonth} 2026`));
        assert.match(activity(tree), new RegExp(`Total created ${created} Total resolved ${resolved}`));
        assert.match(activity(tree), new RegExp(`Ticket resolution rate ${periodRate}%`));
        const rates = rateRows(tree);
        assert.equal(rates.length, period);
        assert.equal(
            rates[0].props.accessibilityLabel,
            `${firstMonth} 2026, 4 created, ${firstResolved} resolved, resolution rate ${firstRate}%`
        );
        assert.equal(
            rates.at(-1).props.accessibilityLabel,
            'Dec 2026, 4 created, 2 resolved, resolution rate 50%'
        );
    }
    assert.deepEqual(h.calls, [
        'back',
        'refresh',
        '/operations/ticket-metrics',
    ]);
    h.query = { isError: true, refetch: () => h.calls.push('retry') };
    tree = h.render(Screen, { mode: 'operations' });
    assert.doesNotMatch(text(tree), /Ticket overview|0 total tickets/);
    nodes(tree)
        .find((node) => node.type === 'TouchableOpacity')
        .props.onPress();
    assert.equal(h.calls.at(-1), 'retry');
});

test('monthly activity filters calendar months across years and preserves missing counts', () => {
    const { reportMonthlyActivity } = harness().load('src/features/reports/report-summary.utils.ts');
    const currentYear = [
        { month: 'Jan', created: 0, resolved: 1 },
        { month: 'Feb', created: 2, resolved: 5 },
        { month: 'Mar', created: 99, resolved: 99 },
        { month: 'Dec', created: 99, resolved: 99 },
    ];
    const incomplete = reportMonthlyActivity(currentYear, 3, '2026-02');
    assert.equal(incomplete.series[0].month, 'Dec 2025');
    assert.equal(incomplete.series[0].created, null);
    assert.equal(incomplete.created.value, 2);
    assert.equal(incomplete.resolved.value, 6);
    assert.equal(incomplete.resolved.reportedMonths, 2);
    assert.equal(incomplete.rate, null);
    assert.deepEqual(Array.from(incomplete.series, (item) => item.rate), [
        null, null, 250,
    ]);
    const complete = reportMonthlyActivity([
        ...currentYear,
        { month: '2025-12', created: 2, resolved: 3 },
    ], 3, '2026-02');
    assert.equal(complete.rate, 225);
    assert.deepEqual(Array.from(complete.series, (item) => item.rate), [
        150, null, 250,
    ]);
    const zero = reportMonthlyActivity(
        currentYear.slice(0, 3).map((item) => ({ ...item, created: 0 })),
        3,
        '2026-03'
    );
    assert.equal(zero.created.value, 0);
    assert.equal(zero.rate, null);
    assert.ok(zero.series.every((item) => item.rate === null));
    const resolvedZero = reportMonthlyActivity(
        [{ month: 'Mar', created: 10, resolved: 0 }],
        3,
        '2026-03'
    );
    assert.equal(resolvedZero.series.at(-1).rate, 0);
});
