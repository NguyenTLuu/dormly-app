const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Use Expo Router's installed focus context, with no external NavigationContainer.
// This reproduces the relevant provider boundary without loading React Native.
const routerCore = require('../node_modules/expo-router/build/react-navigation/core/useIsFocused.js');
function load(path, mocks) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require: name => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name.startsWith('@react-navigation/')) throw new Error('External navigation context used inside Expo Router');
        if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
        if (name === 'react' || name === 'react/jsx-runtime') return require(name);
        throw new Error(`Unexpected import: ${name}`);
    } });
    return module.exports;
}

test('ticket entry files retain the current Student and operator destinations', () => {
    const routes = {
        'src/app/admin/(tabs)/tickets.tsx': '@/features/tickets/screens/AdminTicketsScreen',
        'src/app/admin-details/ticket/[id].tsx': '@/features/tickets/screens/OperatorTicketDetailScreen',
        'src/app/admin-details/ticket-metrics.tsx': '@/features/tickets/screens/TicketMetricsScreen',
        'src/app/student-request-details/issue.tsx': '@/features/tickets/components/StudentWorkRequestForm',
        'src/app/student-request-details/tickets/index.tsx': '@/features/tickets/screens/MyTicketsScreen',
        'src/app/student-request-details/tickets/[id].tsx': '@/features/tickets/screens/StudentTicketDetailScreen',
    };
    for (const [route, destination] of Object.entries(routes)) {
        assert.ok(fs.existsSync(`src/${destination.slice(2)}.tsx`), destination);
        const Screen = () => null;
        assert.equal(load(route, { [destination]: { __esModule: true, default: Screen } }).default, Screen, route);
    }
});

test('ticket category radios preserve backend values, selection and submit lock', () => {
    const tokens = require('../src/theme/dormly-tokens');
    const { default: Picker } = load(
        'src/features/tickets/components/TicketCategoryPicker.tsx',
        {
            '@/components/ui/SectionCard': { __esModule: true, default: 'Card' },
            '@/theme/theme': tokens,
            '@expo/vector-icons': { Ionicons: 'Icon' },
            'react-native': { View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity' },
        }
    );
    const chosen = [];
    const fontMetrics = (node) => [node.props.style.fontSize, node.props.style.lineHeight];
    const renderRadios = (value, disabled = false) => {
        const tree = Picker({ value, disabled, onChange: (category) => chosen.push(category) });
        const [heading, group] = React.Children.toArray(tree.props.children);
        const [titleRow, guidance] = React.Children.toArray(heading.props.children);
        const [iconTile, title] = React.Children.toArray(titleRow.props.children);
        assert.equal(iconTile.props.children.props.name, 'grid-outline');
        assert.deepEqual(fontMetrics(title), [14, 20]);
        assert.deepEqual(fontMetrics(guidance), [12, 16]);
        assert.equal(group.props.accessibilityRole, 'radiogroup');
        return React.Children.toArray(group.props.children);
    };
    const unset = renderRadios(undefined);
    assert.equal(unset.length, 6);
    for (const radio of unset) {
        assert.equal(radio.props.accessibilityRole, 'radio');
        assert.equal(radio.props.accessibilityState.checked, false);
        assert.equal(radio.props.style.backgroundColor, tokens.DormlyColors.surface.default);
        const [, copy, indicator] = React.Children.toArray(radio.props.children);
        const [label, description] = React.Children.toArray(copy.props.children);
        assert.deepEqual(fontMetrics(label), [13, 18]);
        assert.deepEqual(fontMetrics(description), [12, 16]);
        assert.equal(indicator.props.name, 'radio-button-off');
        assert.equal(indicator.props.size, 20);
        radio.props.onPress();
    }
    assert.deepEqual(chosen, ['MAINTENANCE', 'FACILITY', 'ROOMMATE', 'SECURITY', 'BILLING', 'OTHER']);

    const selected = renderRadios('BILLING', true);
    const checked = selected.filter((radio) => radio.props.accessibilityState.checked);
    assert.equal(checked.length, 1);
    assert.match(checked[0].props.accessibilityLabel, /^Billing\./);
    assert.equal(checked[0].props.style.borderColor, tokens.DormlyColors.action.primary);
    assert.equal(React.Children.toArray(checked[0].props.children)[2].props.name, 'radio-button-on');
    assert.ok(selected.every((radio) => radio.props.disabled && radio.props.accessibilityState.disabled));
});

test('personal ticket query reads Expo Router focus context for Home and My tickets', () => {
    for (const focused of [true, false]) {
        let options;
        const { useMyTickets } = load('src/features/tickets/hooks/useMyTickets.ts', {
            '@/features/tickets/ticket.api': { getMyTickets: () => [] },
            '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'resident' } }) },
            'expo-router': { useIsFocused: routerCore.useIsFocused, useFocusEffect: () => {} },
            '@tanstack/react-query': { useQuery: value => { options = value; return { refetch() {} }; } },
        });
        function Screen() { useMyTickets(); return null; }
        renderToStaticMarkup(React.createElement(routerCore.IsFocusedContext.Provider, { value: focused }, React.createElement(Screen)));
        assert.equal(options.enabled, focused);
        assert.equal(options.refetchInterval, focused ? 30000 : false);
        assert.deepEqual(Array.from(options.queryKey), ['student-tickets', 'resident']);
    }
});

test('issue attachment area opens one picker, recovers from cancel and honors the file limit', async () => {
    const tokens = require('../src/theme/dormly-tokens');
    const uploads = require('../src/features/tickets/student-tickets.utils.ts');
    const opened = [];
    const picking = [];
    const changes = [];
    let resolvePick;
    const { default: AttachmentPicker } = load(
        'src/features/tickets/components/AttachmentPicker.tsx',
        {
            '@/components/ui/ActionButton': {},
            '@/features/tickets/student-tickets.utils': uploads,
            '@/theme/theme': tokens,
            '@expo/vector-icons': { Ionicons: 'Icon' },
            'expo-document-picker': {
                getDocumentAsync: (options) => {
                    opened.push(options);
                    return new Promise((resolve) => { resolvePick = resolve; });
                },
            },
            'react-native': {
                View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity', ActivityIndicator: 'ActivityIndicator',
            },
            react: { ...React, useRef: (current) => ({ current }), useState: (value) => [value, () => {}] },
            'sonner-native': { toast: { success() {}, error() {} } },
        }
    );
    const uploadArea = (attachments) => React.Children.toArray(AttachmentPicker({
        presentation: 'issue',
        attachments,
        accentColor: '#EA580C',
        accentBg: '#FFF7ED',
        onChange: (files) => changes.push(files),
        onPickingChange: (busy) => picking.push(busy),
    }).props.children).at(-1);
    const area = uploadArea([]);
    assert.equal(area.props.accessibilityLabel, 'Add attachments (0/5)');
    assert.equal(area.props.style.borderStyle, 'dashed');
    const pending = area.props.onPress();
    await area.props.onPress();
    assert.equal(opened.length, 1);
    resolvePick({ canceled: true, assets: null });
    await pending;
    assert.deepEqual(changes, []);
    const retry = area.props.onPress();
    const asset = { uri: 'file:///proof.pdf', name: 'proof.pdf', size: 1024, mimeType: 'application/pdf' };
    resolvePick({ canceled: false, assets: [asset] });
    await retry;
    assert.equal(changes[0][0].uri, asset.uri);
    assert.deepEqual(picking, [true, false, true, false]);
    assert.deepEqual(Array.from(opened[0].type), uploads.ticketFileTypes);
    const full = uploadArea(Array.from({ length: 5 }, (_, id) => ({ ...asset, id })));
    assert.equal(full.props.disabled, true);
    await full.props.onPress();
    assert.equal(opened.length, 2);
});

test('ticket detail mounts and pauses polling with the Expo Router focus context', () => {
    for (const focused of [true, false]) {
        let options;
        const Empty = () => null;
        const component = { __esModule: true, default: Empty };
        const { default: Detail } = load('src/features/tickets/screens/StudentTicketDetailScreen.tsx', {
            '@/components/ui/ActionButton': component,
            '@/features/tickets/components/TicketDetailSummary': component,
            '@/features/tickets/components/TicketDetailSections': { DetailAccordion: Empty, DetailTextBlock: Empty },
            '@/features/tickets/ticket.api': { getMyTicket: () => ({}) },
            '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'resident' } }) },
            '@/components/forms/KeyboardAwareScrollView': { KeyboardAwareScrollView: Empty },
            '@/features/tickets/components/TicketFiles': component,
            '@/features/tickets/components/TicketWorkflowPanel': component,
            '@/features/tickets/components/TicketHistory': component,
            '@/components/feedback/FeatureInfo': component,
            '@/components/layout/header/StudentRequestHeader': { __esModule: true, default: Empty },
            '@/features/tickets/hooks/useMyTickets': { useRefreshTicketQueries: () => () => {} },
            '@/hooks/useKeyboardBottomPadding': { useKeyboardBottomPadding: () => 40 },
            '@/features/tickets/student-tickets.utils': require('../src/features/tickets/student-tickets.utils.ts'),
            '@tanstack/react-query': {
                useQuery: value => { options = value; return { refetch() {}, isLoading: true }; },
                useQueryClient: () => ({}),
            },
            axios: { isAxiosError: () => false },
            'expo-router': { useIsFocused: routerCore.useIsFocused, useFocusEffect: () => {}, useLocalSearchParams: () => ({ id: 'ticket' }), useRouter: () => ({}) },
            'react-native': { KeyboardAvoidingView: ({ children }) => React.createElement('div', null, children), ScrollView: ({ children }) => React.createElement('div', null, children), RefreshControl: Empty, Text: Empty, TouchableOpacity: Empty, View: Empty, Platform: { OS: 'android' } },
            '@/features/incidents/components/LinkedIncidentButton': { __esModule: true, default: Empty },
            '@/features/tickets/components/TicketBadge': component,
            '@/features/tickets/components/TicketConversation': component,
            '@/features/tickets/components/TicketFeedback': component,
        });
        renderToStaticMarkup(React.createElement(routerCore.IsFocusedContext.Provider, { value: focused }, React.createElement(Detail)));
        assert.equal(options.enabled, focused);
        assert.equal(options.refetchInterval, focused ? 30000 : false);
    }
});

test('student service queries use Expo focus context and separate data by account', () => {
    for (const focused of [true, false]) {
        let options;
        const { useStudentServiceQuery } = load('src/features/account/hooks/useStudentServiceQuery.ts', {
            '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'resident-two' } }) },
            'expo-router': { useIsFocused: routerCore.useIsFocused, useFocusEffect: () => {} },
            axios: { isAxiosError: () => false },
            '@tanstack/react-query': { useQuery: value => { options = value; return { refetch() {} }; } },
        });
        function Screen() { useStudentServiceQuery(['invoices'], async () => []); return null; }
        renderToStaticMarkup(React.createElement(routerCore.IsFocusedContext.Provider, { value: focused }, React.createElement(Screen)));
        assert.equal(options.enabled, focused);
        assert.equal(options.refetchInterval, focused ? 30000 : false);
        assert.deepEqual(Array.from(options.queryKey), ['student-service', 'resident-two', 'invoices']);
    }
});
