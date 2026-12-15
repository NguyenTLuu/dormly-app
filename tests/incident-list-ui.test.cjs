const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const FactDividerStub = () => null;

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
        if (name === '@/components/data-display/DetailFacts') return { FactDivider: FactDividerStub, ...mocks[name] };
        if (name === '@/utils/date-time-input') return require('../src/utils/date-time-input.ts');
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

test('New incident fields expose the existing type and severity values as accessible choices', () => {
    const changes = [];
    let fontScale = 1;
    const PublishFields = load('src/features/incidents/components/IncidentPublishFields.tsx', {
        '@/components/forms/FormField': { default: 'FormField' },
        '@/features/incidents/incident.types': require('../src/features/incidents/incident.types.ts'),
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons/MaterialCommunityIcons': { default: 'Icon' },
        'react-native': {
            Pressable: 'Pressable', Text: 'Text', View: 'View',
            StyleSheet: { create: (styles) => styles, hairlineWidth: 1 },
            useWindowDimensions: () => ({ width: 390, fontScale }),
        },
        './IncidentControls': { incidentInputStyle: {} },
        './IncidentFieldHeading': { default: 'FieldHeading' },
    }).default;
    const props = {
        type: 'WATER',
        severity: 'MEDIUM',
        title: 'Water leak',
        onTypeChange: (value) => changes.push(value),
        onSeverityChange: (value) => changes.push(value),
        onTitleChange: (value) => changes.push(value),
    };
    function readFields(disabled) {
        const fields = [];
        function visit(node) {
            if (!React.isValidElement(node)) return;
            fields.push(node);
            React.Children.forEach(node.props.children, visit);
        }
        visit(PublishFields({ ...props, disabled }));
        return fields;
    }
    const fields = readFields(false);
    const dividers = fields.filter((node) => node.type === FactDividerStub);
    assert.deepEqual(dividers.map((node) => [node.props.style].flat()[0].marginBottom), [16, 16, 16]);
    assert.ok(fields.every((node) => node.props.name !== 'check-circle'));
    const types = fields.find((node) => node.props.accessibilityLabel === 'Type');
    const choices = fields.filter((node) => node.props.accessibilityRole === 'radio');
    const input = fields.find((node) => node.type === 'FormField');
    assert.match(types.props.className, /\bflex-row\b/);
    assert.deepEqual(choices.map((node) => node.props.accessibilityLabel), [
        'Electricity', 'Water', 'Wi-Fi', 'Low', 'Medium', 'High',
    ]);
    assert.deepEqual(choices.filter((node) => node.props.accessibilityState.checked)
        .map((node) => node.props.accessibilityLabel), ['Water', 'Medium']);
    const { DormlyColors: colors } = require('../src/theme/dormly-tokens.js');
    for (const choice of choices) {
        const surface = [choice.props.style].flat()[0];
        assert.equal(surface.borderColor, choice.props.accessibilityState.checked
            ? colors.action.primary : colors.border.decorative);
    }
    choices[2].props.onPress();
    choices[5].props.onPress();
    assert.equal(input.props.value, 'Water leak');
    assert.equal(input.props.renderLabel('title-id').props.nativeID, 'title-id');
    input.props.onChangeText('Wi-Fi outage');
    assert.deepEqual(changes, ['WIFI', 'HIGH', 'Wi-Fi outage']);

    fontScale = 1.5;
    const locked = readFields(true);
    assert.doesNotMatch(locked.find((node) => node.props.accessibilityLabel === 'Type').props.className, /\bflex-row\b/);
    assert.equal(locked.find((node) => node.type === 'FormField').props.disabled, true);
    assert.ok(locked.filter((node) => node.props.accessibilityRole === 'radio').every((node) => node.props.disabled));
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

test('incident details assigns distinct sibling keys to the ticket and delivery tabs', () => {
    const screens = Object.fromEntries([
        'OperatorIncidentOverview', 'IncidentQuickActions', 'IncidentForm',
        'IncidentDeliveries', 'IncidentLinkedTickets',
    ].map((component) => [`@/features/incidents/components/${component}`, { default: () => null }]));
    const { OperatorIncidentScreen } = load('src/features/incidents/screens/OperatorIncidentScreen.tsx', {
        ...screens,
        '@/features/incidents/incident.api': {},
        '@/features/incidents/components/IncidentControls': controls,
        '@/features/incidents/components/IncidentDetailSections': { IncidentTimeline: () => null },
        '@/features/tickets/student-tickets.utils': time,
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'staff' } }) },
        '@/components/ui/ActionButton': { default: () => null },
        '@tanstack/react-query': { useQuery: () => ({ data: content }), useQueryClient: () => ({}) },
        axios: { isAxiosError: () => false },
        'expo-router': { useLocalSearchParams: () => ({ id: content.id }) },
        'react-native': native,
        react: { useState: (value) => [value, () => {}], useRef: (current) => ({ current }) },
    });
    const children = OperatorIncidentScreen().props.children[1].props.children;
    const keys = children.filter((child) => child?.key != null).map((child) => child.key);
    assert.equal(keys.length, 2);
    assert.equal(new Set(keys).size, keys.length);
    assert.ok(keys.every((key) => key.endsWith(`:${content.id}`)));
});

test('delivery filters apply only on confirmation and retain the existing API values', () => {
    const state = [];
    let cursor = 0, queryIndex = 0;
    const requests = [];
    const saved = { userId: '1', fullName: 'Resident', roomName: 'Room 201', updateSequence: 3, channel: 'IN_APP', status: 'FAILED', attempts: 1, lastError: 'Could not deliver', sentAt: 'Timestamp' };
    const Deliveries = load('src/features/incidents/components/IncidentDeliveries.tsx', {
        '@/components/forms/FormSheet': { default: 'Sheet' },
        '@/components/forms/ManagementFormControls': { ManagementChoice: 'Choice' },
        '@/components/forms/SelectionControls': { FilterChip: 'Chip' },
        '@/components/ui/ActionButton': { default: 'Action' },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/ui/SemanticBadge': { default: 'Badge' },
        '@/features/incidents/incident.api': { getIncidentDeliveries: (...request) => requests.push(request) },
        '@/features/incidents/incident.types': require('../src/features/incidents/incident.types.ts'),
        '@/features/tickets/student-tickets.utils': time,
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'staff' } }) },
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        '@tanstack/react-query': { useInfiniteQuery(options) {
            const forUpdates = queryIndex++ === 0;
            if (!forUpdates) options.queryFn({ pageParam: 0 });
            return { data: { pages: [{ content: forUpdates ? [
                { id: 'public', sequence: 3, kind: 'PROGRESS', visibility: 'PUBLIC' },
                { id: 'internal', sequence: 2, kind: 'INTERNAL_NOTE', visibility: 'INTERNAL' },
            ] : [saved] }] } };
        } },
        react: { useState(initial) {
            const index = cursor++;
            if (!(index in state)) state[index] = initial;
            return [state[index], (value) => { state[index] = value; }];
        } },
        'react-native': { ...native, useWindowDimensions: () => ({ width: 400, fontScale: 1 }) },
        './IncidentControls': controls,
        './IncidentFieldHeading': { default: 'FieldHeading' },
    }).default;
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
    function render() {
        cursor = queryIndex = 0;
        return collect(Deliveries({ id: 'incident', visible: true }));
    }
    render().find((node) => node.props.label === 'Filters').props.onPress();
    render().find((node) => node.props.label === 'In-app').props.onPress();
    render().find((node) => node.props.label === 'Failed').props.onPress();
    const fields = render();
    const choice = fields.find((node) => node.type === 'Choice');
    const headings = [...fields.filter((node) => node.type === 'FieldHeading'), choice.props.renderLabel()];
    assert.deepEqual(headings.map((node) => node.props.title), ['Channel', 'Delivery status', 'Update']);
    assert.ok(headings.every((node) => node.props.icon));
    assert.equal(choice.props.selectedBorder, true);
    assert.deepEqual(choice.props.options.map((option) => option.value), ['', 'public']);
    choice.props.onChange('public');
    const sheet = render().find((node) => node.type === 'Sheet');
    assert.deepEqual(requests.at(-1), ['incident', 0, {}]);
    sheet.props.footer.props.children[0].props.onPress();
    const nodes = render();
    assert.deepEqual(requests.at(-1), ['incident', 0, { channel: 'IN_APP', status: 'FAILED', updateId: 'public' }]);
    assert.ok(nodes.some((node) => node.props.label === 'Filters (3)'));
    const delivery = nodes.find((node) => node.props.item === saved);
    const card = collect(delivery.type(delivery.props));
    const [header, divider, metadata] = card[0].props.children;
    assert.ok(collect(header).some((node) => node.type === 'Badge' && node.props.label === 'Failed'));
    assert.equal(divider.type, FactDividerStub);
    assert.deepEqual(collect(metadata).map((node) => node.props.label).filter(Boolean), ['In-app', '1 attempt', 'Timestamp']);
    assert.ok(card.some((node) => node.props.children === saved.lastError));
});

test('incident updates reuse Ticket History rows with their original visibility and recipient data', () => {
    const updates = [
        { id: 'a', sequence: 2, kind: 'PROGRESS', visibility: 'PUBLIC', actor: { fullName: 'Facilities' }, recipientCount: 1, occurredAt: '2026-12-14T10:00:00Z', toStatus: 'IN_PROGRESS', message: 'Repair underway' },
        { id: 'b', sequence: 1, kind: 'INTERNAL_NOTE', visibility: 'INTERNAL', recipientCount: 0, message: 'Internal note' },
    ];
    const { IncidentTimeline } = load('src/features/incidents/components/IncidentDetailSections.tsx', {
        '@/features/incidents/incident.api': {},
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'staff' } }) },
        '@/components/ui/ActionButton': { default: 'Action' },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/forms/ManagementFormControls': { ManagementChoice: 'Choice' },
        '@/features/incidents/incident.types': require('../src/features/incidents/incident.types.ts'),
        '@/features/tickets/student-tickets.utils': time,
        '@/features/tickets/components/TicketHistoryItems': { HistoryEventItem: 'HistoryEventItem' },
        '@/features/incidents/components/IncidentControls': controls,
        '@tanstack/react-query': { useInfiniteQuery: () => ({ data: { pages: [{ content: updates }] } }) },
        'react-native': native,
        react: {},
    });
    const [, card] = IncidentTimeline({ id: 'incident', visible: true }).props.children;
    const [publicRow, internalRow] = card.props.children;
    assert.equal(publicRow.type, 'HistoryEventItem');
    assert.equal(publicRow.props.entry.note, 'Repair underway');
    assert.equal(publicRow.props.entry.toStatus, 'IN_PROGRESS');
    assert.equal(publicRow.props.entry.actorName, 'Facilities');
    assert.equal(publicRow.props.detail, '1 recipient');
    assert.equal(publicRow.props.spacingAfter, 16);
    assert.equal(internalRow.props.entry.visibility, 'INTERNAL');
    assert.equal(internalRow.props.detail, undefined);
    assert.equal(internalRow.props.spacingAfter, undefined);
});

test('Student incident detail presents resident information and opens only its linked tickets', () => {
    const Content = load('src/features/incidents/components/StudentIncidentDetailContent.tsx', {
        '@/components/data-display/DetailFacts': { DetailFact: 'Fact' },
        '@/components/data-display/DomainStatusBadge': { default: 'TicketBadge' },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/ui/SemanticBadge': { default: 'Badge' },
        '@/features/incidents/incident-presentation': require('../src/features/incidents/incident-presentation.ts'),
        '@/features/tickets/components/TicketHistoryItems': { HistoryEventItem: 'HistoryEvent' },
        '@/features/tickets/student-tickets.utils': time,
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        'react-native': { ...native, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
        './IncidentControls': { ...controls, IncidentState: 'IncidentState' },
        './IncidentFieldHeading': { default: 'FieldHeading' },
    }).default;
    const item = {
        title: 'Water cut', code: 'SC-001', type: 'WATER', status: 'IN_PROGRESS',
        severity: 'MEDIUM', affectsMyRoom: true, contactName: 'Residence desk',
        areas: [{ path: ['Building A'] }], workaround: 'Use the lobby tap.',
        myLinkedTickets: [{ id: 'own-ticket', code: 'T-01', status: 'OPEN' }],
        updates: [{ id: 'update', sequence: 1, kind: 'PROGRESS', message: 'Repairs underway', occurredAt: 'Timestamp' }],
    };
    const opened = [];
    function nodes(node) {
        if (!React.isValidElement(node)) return [];
        return [node, ...React.Children.toArray(node.props.children).flatMap(nodes)];
    }
    const detail = nodes(Content({ item, onOpenTicket: (id) => opened.push(id) }));
    assert.ok(detail.some((node) => node.props.label === 'Affects your room'));
    assert.ok(detail.some((node) => node.props.label === 'Workaround' && node.props.selectable));
    const update = detail.find((node) => node.type === 'HistoryEvent');
    assert.equal(update.props.entry.note, 'Repairs underway');
    assert.equal(update.props.showActor, false);
    detail.find((node) => node.type === native.Pressable).props.onPress();
    assert.deepEqual(opened, ['own-ticket']);
    const empty = nodes(Content({ item: { ...item, myLinkedTickets: [], updates: [] }, onOpenTicket() {} }));
    assert.ok(empty.some((node) => node.props.empty === 'No public updates yet'));
    assert.ok(!empty.some((node) => node.props.title === 'Your linked tickets'));
});

test('the Student incidents list card opens details and shows room impact and overdue timing', () => {
    const Card = load('src/features/incidents/components/StudentIncidentListCard.tsx', {
        '@/components/data-display/DetailFacts': { DetailFact: 'Fact' },
        '@/components/ui/SemanticBadge': { default: 'Badge' },
        '@/features/incidents/incident-presentation': require('../src/features/incidents/incident-presentation.ts'),
        '@/features/tickets/student-tickets.utils': time,
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        'react-native': native,
        './IncidentControls': controls,
    }).default;
    let opened = 0;
    const tree = Card({
        item: {
            title: 'Water cut', code: 'SC-1', type: 'WATER', status: 'IN_PROGRESS',
            affectsMyRoom: true, areas: [{ path: ['Building A'] }],
            nextUpdateDueAt: 'Timestamp', updateOverdue: true,
        },
        onOpen: () => opened++,
    });
    function nodes(node) {
        if (!React.isValidElement(node)) return [];
        return [node, ...React.Children.toArray(node.props.children).flatMap(nodes)];
    }
    const elements = nodes(tree);
    assert.equal(elements.filter((node) => node.props.accessibilityRole === 'button').length, 1);
    assert.ok(elements.some((node) => node.props.label === 'Affects your room'));
    assert.ok(elements.some((node) => node.props.label === 'Affected areas' && node.props.value === 'Building A'));
    assert.ok(elements.some((node) => node.props.label === 'Next update (overdue)' && node.props.value === 'Timestamp'));
    tree.props.onPress();
    assert.equal(opened, 1);
});

test('linked ticket rows open the existing route and modal actions preserve link and unlink commands', () => {
    const state = [];
    let cursor = 0, query = 0;
    const routes = [], commands = [];
    const link = { ticketId: 'linked', code: 'T-01', title: 'Water leak', status: 'OPEN' };
    const IncidentLinkedTickets = load('src/features/incidents/components/IncidentLinkedTickets.tsx', {
        '@/components/data-display/DomainStatusBadge': { default: 'Badge' },
        '@/components/feedback/AsyncState': { default: 'AsyncState' },
        '@/components/forms/FormField': { default: 'Field' },
        '@/components/forms/FormSheet': { default: 'Sheet' },
        '@/components/ui/ActionButton': { default: 'Action', IconButton: 'IconAction' },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/features/incidents/hooks/useIncidentCommand': { useIncidentCommand: () => ({ submit: (value) => commands.push(value) }) },
        '@/features/incidents/incident.api': {},
        '@/features/incidents/incidents.utils': { incidentText: (value) => value.trim() },
        '@/features/tickets/operator-ticket.api': {},
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'staff' } }) },
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        '@tanstack/react-query': {
            useQuery: () => ({
                isSuccess: true,
                data: query++ === 0 ? [link] : [
                    { id: 'linked', status: 'OPEN' }, { id: 'rejected', status: 'REJECTED' },
                    { id: 'new', status: 'OPEN', code: 'T-02', title: 'Low pressure' },
                ],
            }),
        },
        'expo-router': { useRouter: () => ({ push: (value) => routes.push(value) }) },
        'react-native': native,
        react: { useState(initial) {
            const index = cursor++;
            if (!(index in state)) state[index] = initial;
            return [state[index], (value) => { state[index] = value; }];
        } },
        './IncidentControls': controls,
        './IncidentAudienceMultiChoice': { default: 'MultiChoice' },
    }).default;
    function render(allowedActions = ['LINK_TICKETS']) {
        cursor = query = 0;
        const tree = IncidentLinkedTickets({ item: { id: 'incident', allowedActions }, visible: true });
        const nodes = [];
        function visit(node) {
            if (!React.isValidElement(node)) return;
            nodes.push(node);
            React.Children.forEach(node.props.children, visit);
        }
        visit(tree);
        return nodes;
    }
    const rows = render([]);
    assert.ok(!rows.some((node) => node.type === 'IconAction' || node.props.label === 'Link tickets'));
    rows.find((node) => node.props.accessibilityLabel?.startsWith('Open ticket')).props.onPress();
    assert.deepEqual(routes, [{ pathname: '/operations/ticket/[id]', params: { id: 'linked' } }]);
    render().find((node) => node.props.label === 'Link tickets').props.onPress();
    let modal = render().find((node) => node.type === 'Sheet');
    assert.equal(modal.props.centered, true);
    const picker = render().find((node) => node.type === 'MultiChoice');
    assert.equal(picker.props.selectedLabel, 'Selected tickets');
    assert.deepEqual(picker.props.options.map((value) => value.value), ['new']);
    picker.props.onChange(['new']);
    modal = render().find((node) => node.type === 'Sheet');
    modal.props.footer.props.onPress();
    modal.props.onClose();
    render().find((node) => node.props.accessibilityLabel === 'Unlink ticket T-01').props.onPress();
    render().find((node) => node.type === 'Field').props.onChangeText('  Linked in error  ');
    render().find((node) => node.type === 'Sheet').props.footer.props.onPress();
    assert.deepEqual(commands, [
        { action: 'link', id: 'incident', body: { ticketIds: ['new'] } },
        { action: 'unlink', id: 'incident', ticketId: 'linked', body: { reason: 'Linked in error' } },
    ]);
});

test('incident quick actions use primary and grouped buttons without exposing disallowed actions', () => {
    const utils = load('src/features/incidents/incidents.utils.ts', {
        '@/features/reports/report-dates.utils': require('../src/features/reports/report-dates.utils.ts'),
    });
    let fontScale = 1;
    const QuickActions = load('src/features/incidents/components/IncidentQuickActions.tsx', {
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/ui/ActionButton': { default: 'Action' },
        '@/features/incidents/incidents.utils': utils,
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        'react-native': { ...native, useWindowDimensions: () => ({ width: 390, fontScale }) },
    }).default;
    const selected = [];
    const render = (allowedActions) => QuickActions({ allowedActions, onAction: (action) => selected.push(action) });
    assert.equal(render(['LINK_TICKETS']), null);
    const allowed = ['CANCEL', 'START_PROGRESS', 'POST_UPDATE', 'RESTORE', 'ADD_INTERNAL_NOTE', 'EDIT_DETAILS'];
    const [heading, primary, rows] = render(allowed).props.children;
    assert.equal(heading.props.children[1].props.children, 'Incident actions');
    assert.equal(primary.props.label, 'Start work');
    assert.equal(primary.props.colorStyle, 'primary');
    assert.deepEqual(rows.map((row) => row.props.children.map((button) => button.props.label)), [
        ['Add internal note', 'Publish update'], ['Mark restored', 'Cancel incident'], ['Edit incident details'],
    ]);
    assert.deepEqual(rows[1].props.children.map((button) => button.props.colorFamily), ['green', 'red']);
    assert.equal(primary.props.size, 'form');
    assert.ok(rows.flatMap((row) => row.props.children).every(
        (button) => button.props.size === 'standard' && button.props.textStyle.textAlign === 'left'
    ));
    assert.ok(rows.flatMap((row) => row.props.children).every((button) => button.props.colorStyle === 'saturated'));
    rows[0].props.children[1].props.onPress();
    assert.deepEqual(selected, ['POST_UPDATE']);
    fontScale = 1.5;
    assert.ok(render(allowed).props.children[2].every((row) => row.props.children.length === 1));
});

test('incident action forms open in a sheet and protect pending or uncertain work from dismissal', () => {
    const dates = require('../src/features/reports/report-dates.utils.ts');
    const utils = load('src/features/incidents/incidents.utils.ts', { '@/features/reports/report-dates.utils': dates });
    let write = {};
    const placeholders = Object.fromEntries([
        'features/incidents/components/IncidentPublishAudience', 'features/incidents/components/IncidentPublishDetails',
        'features/incidents/components/IncidentPublishFields', 'features/incidents/components/IncidentRecipientPreview',
        'components/ui/ActionButton', 'components/feedback/AsyncState', 'components/ui/SectionCard',
        'components/forms/FormSheet', 'components/forms/DateTimeFields',
    ].map((path) => ['@/' + path, { default: path.split('/').at(-1) }]));
    const Form = load('src/features/incidents/components/IncidentForm.tsx', {
        ...placeholders,
        '@/features/incidents/incident.api': {},
        '@/features/incidents/incident.types': require('../src/features/incidents/incident.types.ts'),
        '@/features/incidents/incidents.utils': utils,
        '@/features/reports/report-dates.utils': dates,
        '@/features/incidents/hooks/useIncidentCommand': { useIncidentCommand: () => write },
        '@/components/forms/ManagementFormControls': { ManagementChoice: 'Choice', ManagementInput: 'Input' },
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        '@tanstack/react-query': { useMutation: () => ({}) },
        axios: {},
        react: { useState: (value) => [typeof value === 'function' ? value() : value, () => {}] },
        'react-native': native,
        './IncidentControls': controls,
    }).default;
    const onClose = () => {};
    const render = (action = 'EDIT_DETAILS') => Form({
        detail: { ...content, allowedActions: [action] },
        action, onClose, onSaved() {},
    });
    assert.equal(Form({ onSaved() {} }).type, 'SectionCard');
    assert.equal(render().type, 'FormSheet');
    assert.equal(render().props.title, 'Edit incident details');
    assert.equal(render().props.centered, true);
    assert.equal(render().props.onClose, onClose);
    for (const action of ['ADD_INTERNAL_NOTE', 'RESTORE', 'CANCEL'])
        assert.equal(render(action).props.fixedHeight, undefined);
    const editFields = render().props.children.props.children;
    assert.equal(editFields.find((field) => field?.type === 'IncidentPublishFields').props.showType, false);
    assert.equal(editFields.find((field) => field?.type === 'IncidentPublishAudience').props.showAreas, false);
    const areaFields = render('CHANGE_AREAS').props.children.props.children;
    assert.equal(areaFields.find((field) => field?.type === 'IncidentPublishAudience').props.showContact, false);
    assert.equal(areaFields.find((field) => field?.type === 'IncidentPublishDetails').props.mode, 'areas');
    write = { pending: true };
    assert.equal(render().props.busy, true);
    write = { uncertain: true };
    assert.equal(render().props.busy, true);
});

test('operator incident overview combines details and opens notification deliveries', () => {
    const Overview = load('src/features/incidents/components/OperatorIncidentOverview.tsx', {
        '@/components/ui/SectionCard': { default: view('section') },
        '@/components/ui/SemanticBadge': { default: ({ label }) => make('span', null, label) },
        '@/features/tickets/student-tickets.utils': time,
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons': icons,
        'react-native-svg': { default: view('svg'), Path: () => null },
        'react-native': { ...native, StyleSheet: { absoluteFill: {}, create: (styles) => styles, hairlineWidth: 1 }, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
        './IncidentControls': controls,
    }).default;
    let opened = 0;
    const props = {
        item: {
            ...content, needsReassignment: true, detectedAt: 'Detected date',
            lastRecipientCount: 1, workaround: 'Use the west wing',
        },
        onOpenDeliveries: () => opened++,
    };
    const html = renderToStaticMarkup(make(Overview, props));
    for (const label of [content.title, 'Affected areas', 'Linked tickets', 'Detected at', 'Next update', 'Latest notification · 1 recipient', 'Choose an active contact.', 'Use the west wing'])
        assert.ok(html.includes(label), label);
    Overview(props).props.children.at(-1).props.onPress();
    assert.equal(opened, 1);
});

test('New incident shows field-specific errors beside the corresponding publish inputs', () => {
    const utils = load('src/features/incidents/incidents.utils.ts', {
        '@/features/reports/report-dates.utils': require('../src/features/reports/report-dates.utils.ts'),
    });
    const Details = load('src/features/incidents/components/IncidentPublishDetails.tsx', {
        '@/components/forms/FormField': { default: 'FormField' },
        '@/features/incidents/incidents.utils': utils,
        'react-native': { ...native, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
        './IncidentControls': controls,
        './IncidentFieldHeading': { default: 'FieldHeading' },
    }).default;
    const changes = [];
    const empty = { date: '', time: '' };
    const values = {
        detected: empty, message: 'Short',
        due: { date: '31/04/2026', time: '24:00' },
        estimate: empty, workaround: '',
    };
    const tree = Details({
        values, errors: { message: 'Message is too short.' },
        onChangeText: (...args) => changes.push(args),
        onChangeTime: (...args) => changes.push(args), disabled: false,
    });
    const [, message, due, estimate, workaround] = tree.props.children;
    assert.equal(message.props.error, 'Message is too short.');
    assert.equal(workaround.props.requirement, 'optional');
    assert.match(estimate.props.children[0].props.title, /optional/);
    const [date, time] = due.props.children[1].props.children;
    assert.equal(date.props.keyboardType, 'number-pad');
    assert.equal(time.props.keyboardType, 'number-pad');
    assert.match(date.props.error, /calendar/);
    assert.match(time.props.error, /23:59/);
    date.props.onChangeText('14122026');
    time.props.onChangeText('1430');
    assert.deepEqual(changes, [['due', 'date', '14/12/2026'], ['due', 'time', '14:30']]);
});

test('recipient preview displays zero counts and scope without inferring recipients', () => {
    const Preview = load('src/features/incidents/components/IncidentRecipientPreview.tsx', {
        '@/theme/theme': require('../src/theme/dormly-tokens.js'),
        '@expo/vector-icons/MaterialCommunityIcons': { default: () => null },
        'react-native': { ...native, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
        './IncidentControls': controls,
        './IncidentFieldHeading': { default: ({ title }) => make('h2', null, title) },
    }).default;
    const html = renderToStaticMarkup(make(Preview, {
        preview: {
            recipientCount: 0, roomCount: 2,
            areas: [{ nodeId: 'area', path: ['Block A', 'Floor 1'] }],
        },
    }));
    assert.match(html, /Recipient preview/);
    assert.match(html, />0<.*Recipients/);
    assert.match(html, />2<.*Rooms/);
    assert.match(html, /Block A \/ Floor 1/);
    assert.match(html, /No recipients found/);
});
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

test('New incident uses notification rows while retaining single contact and multiple area choices', () => {
    const { default: PublishAudience } = load(
        'src/features/incidents/components/IncidentPublishAudience.tsx',
        {
            '@/components/forms/ManagementFormControls': { ManagementChoice: view('section') },
            '@/features/notifications/components/NotificationAudienceViews': { AudienceOptions: view('section') },
            '@/theme/theme': require('../src/theme/dormly-tokens.js'),
            '@expo/vector-icons/MaterialCommunityIcons': { default: 'Icon' },
            './IncidentControls': controls,
            './IncidentFieldHeading': { default: 'FieldHeading' },
            './IncidentAudienceMultiChoice': { default: 'MultiChoice' },
            'react-native': native,
        }
    );
    const changes = [];
    const props = {
        contacts: [{ value: 'staff-1', label: 'Facilities' }, { value: 'staff-2', label: 'Duty desk' }],
        contactId: 'staff-1',
        onContactChange: (id) => changes.push(id),
        areas: [{ value: 'a', label: 'Block A' }, { value: 'b', label: 'Block B' }],
        areaNodeIds: ['a'],
        onAreasChange: (ids) => changes.push(ids),
        disabled: false,
    };
    const [contact, picker] = PublishAudience(props).props.children;
    assert.equal(contact.props.renderLabel().props.icon, 'account-outline');
    assert.equal(picker.props.icon, 'map-marker-outline');
    assert.equal(picker.props.selectedLabel, 'Selected areas');
    const contactRows = contact.props.renderOptions(contact.props.options, contact.props.onChange).props;
    assert.equal(contactRows.selectionRole, 'radio');
    assert.equal(contactRows.selectedId, 'staff-1');
    contactRows.onSelect('staff-2');

    const MultiChoice = load('src/features/incidents/components/IncidentAudienceMultiChoice.tsx', {
        '@/components/forms/ManagementFormControls': { ManagementChoice: 'Choice' },
        '@/features/notifications/components/NotificationAudienceViews': { AudienceOptions: 'AudienceOptions' },
        './IncidentControls': controls,
        './IncidentFieldHeading': { default: 'FieldHeading' },
        'react-native': native,
    }).default;
    const [area, selected] = MultiChoice(picker.props).props.children;
    const areaRows = area.props.renderOptions(area.props.options, area.props.onChange).props;
    assert.deepEqual(areaRows.options, [['b', { label: 'Block B' }]]);
    assert.equal(areaRows.rowAction, 'add');
    areaRows.onSelect('b');
    const selectedRows = selected.props.children[1].props;
    assert.deepEqual(selectedRows.options, [['a', { label: 'Block A' }]]);
    assert.equal(selectedRows.rowAction, 'remove');
    selectedRows.onSelect('a');
    assert.deepEqual(changes, ['staff-2', ['a', 'b'], []]);

    const [fullArea, fullSelection] = MultiChoice({
        ...picker.props,
        values: Array.from({ length: 50 }, (_, i) => String(i)),
    }).props.children;
    assert.equal(fullArea.props.disabled, true);
    assert.equal(fullSelection.props.children[1].props.disabled, false);
    const [lockedContact, lockedPicker] = PublishAudience({ ...props, disabled: true }).props.children;
    const [lockedArea, lockedSelection] = MultiChoice(lockedPicker.props).props.children;
    assert.equal(lockedContact.props.disabled, true);
    assert.equal(lockedArea.props.disabled, true);
    assert.equal(lockedSelection.props.children[1].props.disabled, true);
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
