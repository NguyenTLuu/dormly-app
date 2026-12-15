const { test } = require('node:test'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    path = require('node:path'),
    vm = require('node:vm'),
    ts = require('typescript');
const React = require('react'),
    { renderToStaticMarkup } = require('react-dom/server');
const tokens = require('../src/theme/dormly-tokens');
const stats = {
    asOf: '2026-11-16T08:00:00Z',
    timezone: 'UTC',
    firstResponse: { medianMinutes: 0, sampleCount: 1 },
    firstResolution: { medianMinutes: null, sampleCount: 0 },
    latestResolution: { medianMinutes: 60, sampleCount: 2 },
    responseSla: {
        breachRate: 0,
        eligibleCount: 2,
        breachedCount: 0,
        excludedCount: 1,
    },
    resolutionSla: {
        breachRate: null,
        eligibleCount: 0,
        breachedCount: 0,
        excludedCount: 2,
    },
    ticketSla: {
        breachRate: 0.25,
        eligibleTicketCount: 4,
        breachedTicketCount: 1,
    },
    rework: { reworkRate: 0, eligibleTicketCount: 2, reworkTicketCount: 0 },
    closedReopen: {
        reopenRate: null,
        eligibleClosureCount: 0,
        reopenRequestCount: 0,
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
    },
    closure: {
        totalClosures: 2,
        studentConfirmedCount: 1,
        autoClosedCount: 1,
        adminClosedCount: 0,
    },
    backlog: {
        openCount: 1,
        inProgressCount: 2,
        unassignedCount: 1,
        resolvedAwaitingConfirmationCount: 0,
        closedAwaitingReviewCount: 0,
    },
};
function harness({
    expanded = false,
    metric = 'TICKET_SLA',
    error = false,
} = {}) {
    let boolIndex = 0,
        cursor = 0,
        recordQuery,
        summaryQuery,
        sheet,
        pushes = [];
    const states = [],
        controls = new Map();
    const host =
        (tag) =>
        ({ children }) =>
            React.createElement(tag, null, children);
    const control = (tag, name) => (props) => {
        if (props[name]) controls.set(props[name], props);
        if (props.accessibilityLabel)
            controls.set(props.accessibilityLabel, props);
        return React.createElement(tag, null, props.children ?? props.label);
    };
    const native = {
        View: host('div'),
        Text: host('span'),
        TouchableOpacity: control('button', 'accessibilityLabel'),
        TextInput: () => null,
        ActivityIndicator: () => null,
        RefreshControl: () => null,
        useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
    };
    const mocks = {
        '@/components/forms/SelectionControls': {
            FilterChip: control('button', 'accessibilityLabel'),
            filterChipGap: 8,
        },
        react: {
            ...React,
            useState: (initial) => {
                const index = cursor++;
                if (!(index in states))
                    states[index] =
                        typeof initial === 'boolean'
                            ? boolIndex++ === 0
                                ? expanded
                                : initial
                            : initial === 'TICKET_SLA'
                              ? metric
                              : typeof initial === 'function'
                                ? initial()
                                : initial;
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
        'react-native': native,
        '@expo/vector-icons': { Ionicons: () => null },
        'expo-router': {
            useRouter: () => ({
                push: (value) => pushes.push(value),
                back() {},
            }),
            useIsFocused: () => true,
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'account-A' } }),
        },
        '@/components/layout/header/AdminHeader': { __esModule: true, default: ({ rightAction }) =>
                React.createElement('header', null, rightAction) },
        '@/components/forms/FormSheet': {
            __esModule: true,
            default: (props) => {
                sheet = props;
                return React.createElement(
                    'section',
                    { role: 'dialog' },
                    props.title,
                    props.children,
                    props.footer
                );
            },
        },
        '@/components/forms/FormField': {
            __esModule: true,
            default: control('span', 'label'),
        },
        '@/components/ui/ActionButton': {
            LabeledButton: native.TouchableOpacity, ButtonLabel: native.Text,
            __esModule: true,
            default: control('button', 'label'),
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: host('main'),
        },
        'sonner-native': { toast: {} },
        '@/features/incidents/incident.api': {},
        '@/features/room-assignments/student-stay.api': {},
        '@/components/forms/ManagementFormControls': {
            ManagementChoice: control('div', 'label'),
        },
        '@/features/tickets/ticket-insights.api': { getMetricRecords: (...args) => args },
        '@tanstack/react-query': {
            useQuery: (options) => {
                if (options.queryKey[0] !== 'ticket-metrics')
                    return { data: [], isError: false, isPending: false };
                summaryQuery = options;
                return { data: stats, isError: error, isPending: false };
            },
            useInfiniteQuery: (options) => {
                recordQuery = options;
                return {
                    data: { pages: [{ content: [] }] },
                    isPending: false,
                    isError: false,
                };
            },
        },
    };
    const cache = new Map();
    function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        vm.runInNewContext(
            ts.transpileModule(fs.readFileSync(file, 'utf8'), {
                compilerOptions: {
                    module: ts.ModuleKind.CommonJS,
                    jsx: ts.JsxEmit.ReactJSX,
                },
            }).outputText,
            {
                module,
                Error,
                exports: module.exports,
                require(name) {
                    if (name in mocks) return mocks[name];
                    const shellMocks =
                        require('./helpers/header-shell-mocks.cjs')(mocks);
                    if (name in shellMocks) return shellMocks[name];
                    if (name.startsWith('@/') || name.startsWith('.')) {
                        let p = name.startsWith('@/')
                            ? path.resolve('src', name.slice(2))
                            : path.resolve(path.dirname(file), name);
                        return load(
                            p + (fs.existsSync(p + '.ts') ? '.ts' : '.tsx')
                        );
                    }
                    return require(name);
                },
            }
        );
        return module.exports;
    }
    const Screen = load('src/features/tickets/screens/TicketMetricsScreen.tsx').default;
    return {
        render: () => {
            cursor = 0;
            boolIndex = 0;
            controls.clear();
            sheet = undefined;
            const html = renderToStaticMarkup(React.createElement(Screen));
            states.length = cursor;
            return html;
        },
        query: () => recordQuery,
        summary: () => summaryQuery,
        control: (name) => controls.get(name),
        sheet: () => sheet,
    };
}
test('SLA report starts with three breach metrics and does not fetch hidden ticket records', () => {
    const h = harness();
    const html = h.render();
    assert.match(html, /25.0%/);
    assert.match(html, /0.0%/);
    assert.match(html, /—/);
    assert.doesNotMatch(
        html,
        /First response|First resolution|Latest resolution|Report timezone|supporting tickets/
    );
    assert.equal(h.query().enabled, false);
    assert.deepEqual(Array.from(h.query().queryKey).slice(0, 2), [
        'ticket-metric-records',
        'account-A',
    ]);
});
test('supporting records are fetched only when expanded and not when summary fails', () => {
    const opened = harness({ expanded: true });
    assert.match(opened.render(), /supporting tickets/);
    assert.equal(opened.query().enabled, true);
    assert.equal(opened.query().queryKey.at(-2), stats.asOf);
    assert.equal(opened.query().queryFn({ pageParam: 3 })[3], stats.asOf);
    const failed = harness({ expanded: true, error: true });
    const html = failed.render();
    assert.match(html, /Report unavailable/);
    assert.doesNotMatch(html, /25.0%|supporting tickets/);
    assert.equal(failed.query().enabled, false);
});
test('speed group preserves a measured zero and missing sample distinction', () => {
    const h = harness({ metric: 'FIRST_RESPONSE' });
    const html = h.render();
    assert.match(html, /0.0 min/);
    assert.match(html, /—/);
    assert.match(html, /Time to respond/);
    assert.doesNotMatch(html, /25.0%/);
});

test('SLA filter modal applies validated draft values and reopens with the applied filters', () => {
    const h = harness({ expanded: true });
    const report = h.render();
    assert.doesNotMatch(report, /role="dialog"|Apply filters/);
    assert.doesNotMatch(
        report.match(/<header>.*?<\/header>/)?.[0] ?? '',
        /Filters/
    );
    assert.match(report, /<main>.*All tickets.*Filters/);
    h.control('Open filters').onPress();
    assert.match(h.render(), /role="dialog".*SLA report filters/);
    h.control('From date').onChangeText('10122026');
    h.control('To date').onChangeText('09122026');
    h.render();
    h.control('Apply filters').onPress();
    assert.match(h.render(), /End time must be after start time/);
    assert.deepEqual(Object.keys(h.summary().queryKey[2]), []);
    h.control('From date').onChangeText('09122026');
    h.control('Priority: High').onPress();
    h.control('Assignee').onChange('UNASSIGNED');
    h.render();
    h.control('Apply filters').onPress();
    assert.doesNotMatch(h.render(), /role="dialog"/);
    assert.deepEqual(
        { ...h.summary().queryKey[2] },
        {
            from: '2026-12-08T17:00:00.000Z',
            to: '2026-12-09T17:00:00.000Z',
            priority: 'HIGH',
            unassigned: true,
        }
    );
    assert.equal(h.query().enabled, false);
    h.control('Open filters, 4 active').onPress();
    h.render();
    assert.equal(h.control('From date').value, '09/12/2026');
    assert.equal(h.control('To date').value, '09/12/2026');
    assert.equal(h.control('Priority: High').selected, true);
    assert.equal(h.control('Assignee').value, 'UNASSIGNED');
    h.control('From date').onChangeText('01122026');
    h.sheet().onClose();
    h.render();
    h.control('Open filters, 4 active').onPress();
    h.render();
    assert.equal(h.control('From date').value, '09/12/2026');
    h.control('Reset filters').onPress();
    assert.doesNotMatch(h.render(), /role="dialog"/);
    assert.deepEqual(Object.keys(h.summary().queryKey[2]), []);
});
