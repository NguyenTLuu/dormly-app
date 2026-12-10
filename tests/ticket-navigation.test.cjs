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
        if (name.startsWith('@react-navigation/')) throw new Error('External navigation context used inside Expo Router');
        if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
        if (name === 'react' || name === 'react/jsx-runtime') return require(name);
        throw new Error(`Unexpected import: ${name}`);
    } });
    return module.exports;
}

test('personal ticket query reads Expo Router focus context for Home and My tickets', () => {
    for (const focused of [true, false]) {
        let options;
        const { useMyTickets } = load('src/hooks/useMyTickets.ts', {
            '@/api/ticketApi': { getMyTickets: () => [] },
            '@/auth/AuthContext': { useAuth: () => ({ session: { userId: 'resident' } }) },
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

test('ticket detail mounts and pauses polling with the Expo Router focus context', () => {
    for (const focused of [true, false]) {
        let options;
        const Empty = () => null;
        const component = { __esModule: true, default: Empty };
        const { default: Detail } = load('src/components/student-tickets/StudentTicketDetailScreen.tsx', {
            '@/api/ticketApi': { getMyTicket: () => ({}) },
            '@/auth/AuthContext': { useAuth: () => ({ session: { userId: 'resident' } }) },
            '@/components/KeyboardAwareScrollView': { KeyboardAwareScrollView: Empty },
            '@/components/admin/TicketFiles': component,
            '@/components/ticket-workflow/TicketWorkflowPanel': component,
            '@/components/ticket-workflow/TicketHistory': component,
            '@/components/FeatureInfo': component,
            '@/components/student-requests': { StudentRequestHeader: Empty },
            '@/components/student-requests/StudentRequestHeader': { __esModule: true, default: Empty },
            '@/hooks/useMyTickets': { useRefreshTicketQueries: () => () => {} },
            '@/hooks/useKeyboardBottomPadding': { useKeyboardBottomPadding: () => 40 },
            '@/utils/student-tickets': require('../src/utils/student-tickets.ts'),
            '@tanstack/react-query': {
                useQuery: value => { options = value; return { refetch() {}, isLoading: true }; },
                useQueryClient: () => ({}),
            },
            axios: { isAxiosError: () => false },
            'expo-router': { useIsFocused: routerCore.useIsFocused, useFocusEffect: () => {}, useLocalSearchParams: () => ({ id: 'ticket' }), useRouter: () => ({}) },
            'react-native': { KeyboardAvoidingView: ({ children }) => React.createElement('div', null, children), ScrollView: ({ children }) => React.createElement('div', null, children), RefreshControl: Empty, Text: Empty, TouchableOpacity: Empty, View: Empty, Platform: { OS: 'android' } },
            '@/components/incidents/LinkedIncidentButton': { __esModule: true, default: Empty },
            './TicketBadge': component, './TicketConversation': component, './TicketFeedback': component,
        });
        renderToStaticMarkup(React.createElement(routerCore.IsFocusedContext.Provider, { value: focused }, React.createElement(Detail)));
        assert.equal(options.enabled, focused);
        assert.equal(options.refetchInterval, focused ? 30000 : false);
    }
});

test('student service queries use Expo focus context and separate data by account', () => {
    for (const focused of [true, false]) {
        let options;
        const { useStudentServiceQuery } = load('src/hooks/useStudentServiceQuery.ts', {
            '@/auth/AuthContext': { useAuth: () => ({ session: { userId: 'resident-two' } }) },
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
