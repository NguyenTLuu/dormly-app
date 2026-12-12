const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(file, mocks) {
    const exports = {};
    const code = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
        },
    }).outputText;
    new Function('exports', 'require', code)(exports, (name) => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name === 'react/jsx-runtime') return require(name);
        assert.ok(name in mocks, `Unexpected import ${name}`);
        const mock = mocks[name];
        return 'default' in mock ? { __esModule: true, ...mock } : mock;
    });
    return exports;
}

test('incident routes keep their operator and Student screen exports', () => {
    const operatorRoot = 'src/app/manager-dashboard-details/incidents';
    const studentRoot = 'src/app/student-request-details/incidents';
    const screens = '@/features/incidents/screens';
    const routes = [
        [operatorRoot, 'index', 'OperatorIncidents', 'OperatorIncidentsScreen'],
        [operatorRoot, '[id]', 'OperatorIncidentScreen', 'OperatorIncidentScreen'],
        [operatorRoot, 'create', 'CreateIncidentScreen', 'CreateIncidentScreen'],
        [operatorRoot, 'metrics', 'IncidentMetricsScreen', 'default'],
        [studentRoot, 'index', 'StudentIncidents', 'StudentIncidentsScreen'],
        [studentRoot, '[id]', 'StudentIncidents', 'StudentIncidentScreen'],
    ];
    for (const [root, entry, module, name] of routes) {
        const Screen = () => null;
        const route = `${root}/${entry}.tsx`;
        assert.equal(load(route, { [`${screens}/${module}`]: { [name]: Screen } }).default, Screen, route);
    }
});

test('linked ticket opens the incident detail for the current audience', () => {
    const destinations = [];
    const LinkedIncidentButton = load('src/features/incidents/components/LinkedIncidentButton.tsx', {
        '@/components/ui/ActionButton': { default: () => null },
        '@/features/tickets/student-tickets.utils': { ticketLabel: (status) => status },
        'expo-router': { useRouter: () => ({ push: (target) => destinations.push(target) }) },
    }).default;
    const item = { id: 'incident-1', code: 'INC-001', title: 'Water supply', status: 'IN_PROGRESS' };
    LinkedIncidentButton({ item }).props.onPress();
    LinkedIncidentButton({ item, operator: true }).props.onPress();
    assert.deepEqual(destinations, [
        { pathname: '/student/requests/incidents/[id]', params: { id: item.id } },
        { pathname: '/operations/dashboard/incidents/[id]', params: { id: item.id } },
    ]);
});

const make = React.createElement;
const view =
    (tag) =>
    ({ children, className }) =>
        make(tag, { className }, children);
const copy = (value) =>
    value
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
const content = {
    id: 'X',
    code: 'INC-001',
    title: 'Water supply interrupted in the east wing',
    type: 'WATER',
    status: 'IN_PROGRESS',
    severity: 'HIGH',
    owner: { id: 'contact', fullName: 'Facilities team' },
    areas: [{ path: ['Building A', 'Floor 3'] }],
    linkedTicketCount: 1,
    nextUpdateDueAt: '2026-12-07 10:00',
    estimatedRestoreAt: null,
    updateOverdue: true,
};
const native = {
    View: view('div'),
    Text: view('span'),
    Pressable: view('button'),
};
const time = { ticketLabel: copy, ticketTime: (value) => value };
const icons = { Ionicons: () => null };
const controls = {
    areaName: (item) => item.path.join(' / '),
    IncidentPage: view('main'),
    IncidentState: ({ empty }) => make('p', null, empty),
    useIncidentReferences: () => ({ areas: [], owners: [] }),
    incidentOptions: (values) =>
        values.map((value) => ({ value, label: copy(value) })),
};
const Card = load('src/features/incidents/components/IncidentListCard.tsx', {
    '@/components/ui/SemanticBadge': {
        default: ({ label, tone }) =>
            make('span', { 'data-tone': tone }, label),
    },
    '@/theme/theme': { DormlyColors: { action: {}, text: {} } },
    '@/features/tickets/student-tickets.utils': time,
    '@expo/vector-icons': icons,
    'react-native': native,
    './IncidentControls': controls,
}).default;

test('operator incident card has one tap target and surfaces impact and overdue deadline', () => {
    const onOpen = () => {};
    const card = Card({ item: content, onOpen });
    const markup = renderToStaticMarkup(card);
    assert.equal(card.props.onPress, onOpen);
    assert.equal((markup.match(/<button/g) ?? []).length, 1);
    assert.match(markup, /INC-001 · Water/);
    assert.match(markup, /In Progress/);
    assert.match(markup, /Building A \/ Floor 3/);
    assert.match(markup, /Facilities team · 1 linked ticket/);
    assert.match(markup, /Update overdue/);
    assert.doesNotMatch(markup, /Estimated restoration/);
});

test('filtered mobile list preserves create, metrics, pagination and API filters when a loaded-page search has no match', () => {
    const filters = {
        status: 'IN_PROGRESS',
        updateOverdue: true,
        areaNodeId: undefined,
    };
    const states = [filters, 'electric', false, false];
    let metricsOpen = false;
    const pushed = [];
    let request;
    let nextPage = 0;
    const screen = load('src/features/incidents/screens/OperatorIncidents.tsx', {
        '@/features/incidents/incident.api': { getIncidents: (...args) => args },
        '@/features/tickets/operator-ticket.api': {},
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'staff' } }),
        },
        '@/components/ui/ActionButton': {
            default: ({ label }) => make('button', null, label),
            IconButton: ({ accessibilityLabel }) =>
                make('button', { 'aria-label': accessibilityLabel }),
        },
        '@/components/layout/header/HeaderActionButton': { default: view('button') },
        '@/components/forms/SearchField': {
            default: ({ value }) => make('input', { defaultValue: value }),
        },
        '@/components/ui/SectionCard': {},
        '@/components/forms/ManagementFormControls': {},
        '@/features/incidents/hooks/useIncidentCommand': {},
        '@/features/incidents/incident.types': {},
        '@/features/incidents/incidents.utils': {},
        '@/features/tickets/student-tickets.utils': time,
        '@expo/vector-icons': icons,
        '@tanstack/react-query': {
            useInfiniteQuery(options) {
                request = options;
                return {
                    data: { pages: [{ content: [content] }] },
                    hasNextPage: true,
                    isSuccess: true,
                    fetchNextPage: () => nextPage++,
                };
            },
        },
        axios: {},
        'expo-router': {
            useRouter: () => ({ push: (path) => pushed.push(path) }),
            useIsFocused: () => true,
        },
        react: {
            useState: () => [
                states.shift(),
                (value) => {
                    metricsOpen = value;
                },
            ],
        },
        'react-native': {
            ...native,
            useWindowDimensions: () => ({ width: 320, fontScale: 1.35 }),
        },
        '@/features/incidents/components/IncidentControls': controls,
        '@/features/incidents/components/IncidentForm': {},
        '@/features/incidents/screens/IncidentMetricsScreen': { default: view('section') },
        '@/features/incidents/components/IncidentListCard': { default: Card },
        '@/features/incidents/components/IncidentListFilters': {
            default: view('div'),
            IncidentQuickFilters: view('div'),
        },
    }).OperatorIncidentsScreen();
    const [toolbar, search, , , , , , , loadMore] = screen.props.children;
    toolbar.props.onPress();
    assert.equal(
        screen.props.rightAction.props.accessibilityLabel,
        'Incident metrics'
    );
    assert.equal(screen.props.rightAction.props.label, 'Metrics');
    assert.equal(screen.props.rightAction.props.icon, 'stats-chart-outline');
    assert.equal(toolbar.props.size, 'form');
    assert.equal(toolbar.props.colorStyle, 'primary');
    assert.equal(toolbar.props.colorFamily, 'blue');
    screen.props.rightAction.props.onPress();
    loadMore.props.onPress();
    assert.equal(nextPage, 1);
    assert.match(screen.props.subtitle, /Wi-Fi/);
    assert.equal(toolbar.props.style, undefined);
    assert.equal(search.props.children[0].props.style.paddingVertical, 6);
    assert.equal(search.props.children[0].props.style.minHeight, 48);
    assert.equal(
        search.props.children[0].props.containerProps.style.minHeight,
        48
    );
    assert.equal(loadMore.props.style.minHeight, 48);
    assert.equal(search.props.children[1].props.label, undefined);
    assert.equal(
        search.props.children[1].props.accessibilityLabel,
        'Area and contact filters'
    );
    assert.equal(search.props.children[1].props.variant, 'outline');
    assert.deepEqual(pushed, ['/operations/dashboard/incidents/create']);
    assert.equal(metricsOpen, true);
    assert.deepEqual(request.queryFn({ pageParam: 2 }), [filters, 2]);
    assert.equal(request.refetchInterval, 60_000);
    const markup = renderToStaticMarkup(screen);
    assert.match(markup, /No matches in the incidents loaded so far/);
    assert.match(markup, /Load more incidents/);
});

test('horizontal quick chips and advanced Area/Contact choices preserve the API values', () => {
    let expanded = 'area';
    const changes = [];
    const { default: Filter, IncidentQuickFilters } = load(
        'src/features/incidents/components/IncidentListFilters.tsx',
        {
            '@/components/ui/ActionButton': { default: view('button') },
            '@/components/forms/FormSheet': { default: view('section') },
            './IncidentScopeControls': {
                IncidentScopeOptions: view('div'),
                IncidentScopeTabs: view('div'),
                incidentSheetHeight: '88%',
            },
            '@/components/forms/SelectionControls': require('./helpers/filter-chip-mock.cjs'),
            '@/theme/theme': require('../src/theme/dormly-tokens.js'),
            '@/components/forms/ManagementFormControls': {
                ManagementChoice: view('div'),
            },
            '@expo/vector-icons': icons,
            react: {
                useState: () => [
                    expanded,
                    (value) => {
                        expanded = value;
                    },
                ],
            },
            'react-native': {
                ...native,
                ScrollView: view('div'),
            },
            './IncidentControls': {
                ...controls,
                useIncidentReferences: () => ({
                    areas: [{ value: 'floor-3', label: 'Floor 3' }],
                    owners: [{ value: 'staff-1', label: 'Facilities team' }],
                }),
            },
        }
    );
    const filters = { status: 'IN_PROGRESS' };
    const render = () =>
        Filter({ filters, onChange: (value) => changes.push(value) }).props
            .children;
    const [status, type, timing] = IncidentQuickFilters({
        filters: { ...filters, type: 'WIFI', updateOverdue: true },
        onChange: (value) => changes.push(value),
    }).props.children.map((row) => row.type(row.props));
    assert.ok([status, type, timing].every((strip) => strip.props.horizontal));
    const selected = [status, type, timing].map((row) =>
        row.props.children.find((chip) => chip.props.selected)
    );
    assert.deepEqual(
        selected.map((chip) => chip.props.label),
        ['In progress', 'Wi-Fi', 'Overdue only']
    );
    assert.equal(
        new Set(selected.map((chip) => chip.props.selectedPalette.fill)).size,
        3
    );
    selected[2].props.onPress();
    assert.deepEqual(changes.at(-1), {
        status: 'IN_PROGRESS',
        type: 'WIFI',
        updateOverdue: true,
    });

    assert.equal(render()[0].props.value, 'area');
    render()[2].props.onChange('floor-3');
    assert.deepEqual(changes.at(-1), {
        status: 'IN_PROGRESS',
        areaNodeId: 'floor-3',
    });
    render()[0].props.onChange('contact');
    assert.equal(render()[2].props.label, 'Contact');
    render()[2].props.onChange('staff-1');
    assert.deepEqual(changes.at(-1), {
        status: 'IN_PROGRESS',
        ownerId: 'staff-1',
    });
});

test('metrics modal queries Area KPIs and uses the incident list for selected contacts', () => {
    let slot = 0;
    let values = [];
    const queries = [];
    const Sheet = view('section');
    const getIncidents = (...args) => args;
    const source = load('src/features/incidents/screens/IncidentMetricsScreen.tsx', {
        '@/features/incidents/incident.api': { getIncidents },
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'staff' } }),
        },
        '@/components/ui/ActionButton': { default: view('button') },
        '@/components/ui/SectionCard': { default: view('div') },
        '@/components/forms/SelectionControls': require('./helpers/filter-chip-mock.cjs'),
        '@/features/incidents/components/IncidentMetricReport': {},
        '@/components/forms/FormSheet': { default: Sheet },
        '@/features/incidents/components/IncidentListCard': { default: Card },
        '@/features/incidents/components/IncidentScopeControls': {
            IncidentScopeOptions: view('div'),
            IncidentScopeTabs: view('div'),
            incidentSheetHeight: '88%',
        },
        '@/components/forms/ManagementFormControls': {},
        '@/features/incidents/incident.types': { incidentTypes: [] },
        '@/features/reports/report-dates.utils': require('../src/features/reports/report-dates.utils.ts'),
        '@/features/tickets/student-tickets.utils': time,
        '@tanstack/react-query': {
            useQuery: (query) => {
                queries.push(query);
                return {};
            },
            useInfiniteQuery: (query) => {
                queries.push(query);
                return {};
            },
        },
        'expo-router': { useRouter: () => ({ push() {} }) },
        react: {
            useState(initial) {
                const key = slot++;
                return [
                    key in values
                        ? values[key]
                        : typeof initial === 'function'
                          ? initial()
                          : initial,
                    () => {},
                ];
            },
        },
        'react-native': native,
        '@/features/incidents/components/IncidentControls': controls,
    }).default;
    const render = (...initial) => {
        slot = 0;
        values = initial;
        queries.length = 0;
        return source({ onClose() {} });
    };
    assert.equal(render('area').type, Sheet);
    assert.equal(render('area').props.fixedHeight, '88%');
    assert.equal(queries[0].enabled, true);
    assert.equal(queries[2].enabled, false);
    assert.equal(render('contact', 'staff-1').props.fixedHeight, '88%');
    assert.equal(queries[0].enabled, false);
    assert.equal(queries[1].enabled, false);
    assert.equal(queries[2].enabled, true);
    assert.deepEqual(queries[2].queryFn({ pageParam: 2 }), [
        { ownerId: 'staff-1' },
        2,
    ]);
});

test('scope pickers reuse the notification recipient rows as single-select lists', () => {
    const { IncidentScopeOptions } = load(
        'src/features/incidents/components/IncidentScopeControls.tsx',
        {
            '@/features/notifications/components/NotificationAudienceViews':
                { AudienceOptions: view('section') },
            '@/components/ui/ActionButton': { default: view('button') },
            '@/components/forms/SearchField': { default: view('input') },
            '@expo/vector-icons': icons,
            react: { useState: (value) => [value, () => {}] },
            'react-native': native,
            './IncidentControls': controls,
        }
    );
    const changes = [];
    const props = {
        options: [{ value: 'one', label: 'Example' }],
        value: 'one',
        onChange: (id) => changes.push(id),
    };
    const picker = (label) =>
        IncidentScopeOptions({ ...props, label }).props.children[2].props;
    const area = picker('Area');
    const contact = picker('Contact');
    assert.deepEqual([area.kind, contact.kind], ['building', 'contact']);
    assert.deepEqual(
        [area.selectionRole, contact.selectionRole],
        ['radio', 'radio']
    );
    assert.equal(area.selectedId, 'one');
    assert.equal(contact.options[0][1].label, 'All contacts');
    area.onSelect('one');
    assert.deepEqual(changes, ['one']);
});

test('metric report distinguishes zero from unavailable data and opens record details on demand', () => {
    let expanded = false;
    const { IncidentMetricSummary, IncidentMetricRecordRow } = load(
        'src/features/incidents/components/IncidentMetricReport.tsx',
        {
            '@/components/ui/ActionButton': {
                default: ({ label }) => make('button', null, label),
            },
            '@/components/ui/SectionCard': { default: view('section') },
            '@/components/ui/SemanticBadge': {
                default: ({ label }) => make('span', null, label),
            },
            '@/features/incidents/incident.types': {
                incidentMetrics: {
                    FIRST_NOTICE: 'Detection to first notice',
                    CREATED_TO_FIRST_NOTICE: 'Creation to first notice',
                    FIRST_TICKET_TO_NOTICE: 'First linked ticket to notice',
                    RESTORE: 'Detection to restoration',
                },
            },
            '@/features/tickets/student-tickets.utils': time,
            '@expo/vector-icons': icons,
            react: {
                useState: () => [
                    expanded,
                    (value) => {
                        expanded = value;
                    },
                ],
            },
            'react-native': {
                ...native,
                TouchableOpacity: view('button'),
                useWindowDimensions: () => ({ width: 320, fontScale: 1.4 }),
            },
            './IncidentControls': controls,
            './IncidentScopeControls': {},
        }
    );
    const absent = { medianSeconds: null, sampleCount: 0 };
    const summary = renderToStaticMarkup(
        IncidentMetricSummary({
            data: {
                asOf: 'Snapshot date',
                incidentCount: 2,
                cancelledCount: 1,
                affectedResidentCount: null,
                affectedResidentSampleCount: 0,
                notifiedResidentCount: 0,
                readResidentCount: 0,
                firstNotice: { medianSeconds: 0, sampleCount: 1 },
                createdToFirstNotice: absent,
                firstTicketToNotice: absent,
                restore: absent,
                updatePromises: {
                    rate: null,
                    met: 0,
                    eligibleCount: 0,
                    missed: 0,
                },
                notices: [],
            },
        })
    );
    assert.match(summary, /Resident impact/);
    assert.match(summary, /Timing and delivery/);
    assert.match(summary, /0.0 min/);
    assert.match(summary, /—/);
    let opened = 0;
    const record = {
        incidentId: 'test',
        code: 'INC-001',
        status: 'IN_PROGRESS',
        included: false,
        reason: 'MISSING_EVENT',
        seconds: 0,
        dueAt: 'Due date',
        affectedResidentCount: 0,
    };
    const render = () =>
        IncidentMetricRecordRow({ record, onOpen: () => opened++ });
    const collapsed = render();
    assert.match(renderToStaticMarkup(collapsed), /Excluded/);
    assert.doesNotMatch(
        renderToStaticMarkup(collapsed),
        /Due date|Open incident/
    );
    collapsed.props.children[0].props.onPress();
    const details = render().props.children[1];
    assert.match(renderToStaticMarkup(details), /Due date/);
    details.props.children.at(-1).props.onPress();
    assert.equal(opened, 1);
});
