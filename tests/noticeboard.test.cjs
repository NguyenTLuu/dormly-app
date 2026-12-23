const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { announcementInput } = require('../src/features/announcements/noticeboard.utils.ts');
const Box = ({ children }) => React.createElement('div', null, children);
const wrap = component => ({ __esModule: true, default: component });
const native = { View: Box, ScrollView: Box, KeyboardAvoidingView: Box, Text: ({ children }) => React.createElement('span', null, children), TextInput: () => null, RefreshControl: () => null, TouchableOpacity: ({ children, disabled }) => React.createElement('button', { disabled }, children), Modal: ({ children, visible }) => visible ? React.createElement(Box, null, children) : null, Platform: { OS: 'android' }, FlatList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }) => React.createElement(Box, null, ListHeaderComponent, ...data.map(item => React.createElement(React.Fragment, { key: item.id }, renderItem({ item }))), data.length ? null : ListEmptyComponent) };
function load(path, mocks) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require: name => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
        if (name === '@/permissions/routePolicy') return require('../src/permissions/routePolicy.ts');
        if (name === 'react' || name === 'react/jsx-runtime') return require(name);
        throw new Error(`Unexpected import: ${name}`);
    } });
    return module.exports;
}
const notice = { id: 'one', title: 'Water maintenance', content: 'Service resumes tomorrow.', priority: 'EMERGENCY', author: 'Office', createdAt: '2026-11-12T10:00:00' };
function harness(role) {
    const mutations = [], writes = [];
    return { mutations, writes, mocks: {
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'operator', fullName: 'Office' }, hasRole: (...roles) => roles.includes(role) }) },
        '@/features/announcements/announcement.api': { createAdminAnnouncement: async input => { writes.push(['create', input]); return notice; }, deleteAdminAnnouncement: async id => { writes.push(['delete', id]); } },
        '@/features/announcements/student-announcement.api': { getPublicAnnouncement: async () => notice },
        '@/components/forms/KeyboardAwareScrollView': { KeyboardAwareScrollView: Box },
        '@/components/feedback/FeatureInfo': wrap(Box),
        '@/components/OperationalSearchField': wrap(native.TextInput),
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: ({ title }) => React.createElement('h1', null, title) },
        '@/features/notifications/components/NotificationPriorityBadge': wrap(({ priority }) => React.createElement('span', null, priority)),
        '@/features/account/components/ServicePage': { ServiceState: ({ title }) => React.createElement('p', null, title), ServiceFilters: () => null },
        '@/features/announcements/hooks/useNoticeboard': { useNoticeboard: () => ({ data: [notice], refetch() {} }), useRefreshNoticeboard: () => () => {} },
        '@/hooks/useKeyboardBottomPadding': { useKeyboardBottomPadding: () => 40 },
        '@/features/notifications/app-notifications.utils': require('../src/features/notifications/app-notifications.utils.ts'), '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'), '@/features/announcements/noticeboard.utils': { announcementInput },
        '@expo/vector-icons': { Ionicons: () => null },
        '@tanstack/react-query': { useQuery: () => ({ data: notice, refetch() {} }), useMutation: options => { mutations.push(options); return { isPending: false, mutate() {} }; }, useQueryClient: () => ({}) },
        'expo-router': { useRouter: () => ({}), useLocalSearchParams: () => ({ id: 'one' }), useIsFocused: () => true, useFocusEffect: () => {} },
        '@/components/ui/ActionButton': { LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock(native.TouchableOpacity, native.Text), ButtonLabel: native.Text },
        axios: { isAxiosError: () => false }, 'react-native': native, 'sonner-native': { toast: {} },
    } };
}

test('the existing announcement routes forward to their feature screens', () => {
    const operatorList = () => null;
    const operatorDetail = () => null;
    const create = () => null;
    const studentList = () => null;
    const studentDetail = () => null;
    const prefix = '@/features/announcements/screens/';
    const mocks = {
        [prefix + 'OperatorNoticeboardScreen']: wrap(operatorList),
        [prefix + 'NoticeboardDetailScreen']: wrap(operatorDetail),
        [prefix + 'NoticeboardComposerScreen']: wrap(create),
        [prefix + 'StudentNoticeboardScreen']: wrap(studentList),
        [prefix + 'AnnouncementDetailScreen']: wrap(studentDetail),
    };
    for (const [route, screen] of [
        ['src/app/operations/dashboard/noticeboard/index.tsx', operatorList],
        ['src/app/manager-dashboard-details/noticeboard/index.tsx', operatorList],
        ['src/app/manager-dashboard-details/noticeboard/[id].tsx', operatorDetail],
        ['src/app/manager-dashboard-details/noticeboard/create.tsx', create],
        ['src/app/student-services/announcements/index.tsx', studentList],
        ['src/app/student-services/announcements/[id].tsx', studentDetail],
    ]) {
        assert.equal(load(route, mocks).default, screen);
    }
});

test('Admin and Staff read the same notices, but only Admin sees Create and Delete', () => {
    for (const role of ['ADMIN', 'STAFF']) {
        const { mocks } = harness(role);
        const List = load('src/features/announcements/screens/OperatorNoticeboardScreen.tsx', mocks).default;
        const Detail = load('src/features/announcements/screens/NoticeboardDetailScreen.tsx', mocks).default;
        const list = renderToStaticMarkup(React.createElement(List));
        const detail = renderToStaticMarkup(React.createElement(Detail));
        assert.ok(list.includes('Water maintenance'));
        assert.ok(detail.includes('Service resumes tomorrow.'));
        assert.equal(list.includes('Create announcement'), role === 'ADMIN');
        assert.equal(detail.includes('Delete announcement'), role === 'ADMIN');
    }
});
test('Staff cannot execute publishing or deletion even if mutation handlers are invoked', async () => {
    const state = harness('STAFF');
    const Composer = load('src/features/announcements/screens/NoticeboardComposerScreen.tsx', state.mocks).default;
    assert.ok(renderToStaticMarkup(React.createElement(Composer)).includes('Publishing is unavailable'));
    await assert.rejects(state.mutations[0].mutationFn(), /Only Admin/);
    const Detail = load('src/features/announcements/screens/NoticeboardDetailScreen.tsx', state.mocks).default;
    renderToStaticMarkup(React.createElement(Detail));
    assert.throws(state.mutations[1].mutationFn, /Only an Admin/);
    assert.equal(state.writes.length, 0);
});
test('Create route is protected for Staff deep links, with read routes retained', () => {
    for (const role of ['ADMIN', 'STAFF']) {
        const { mocks } = harness(role);
        const Stack = Box;
        Stack.Screen = ({ name }) => React.createElement('span', null, `route:${name}`);
        Stack.Protected = ({ guard, children }) => guard ? children : null;
        mocks['expo-router'] = { Stack };
        const Layout = load('src/app/manager-dashboard-details/noticeboard/_layout.tsx', mocks).default;
        const html = renderToStaticMarkup(React.createElement(Layout));
        assert.ok(html.includes('route:index'));
        assert.ok(html.includes('route:[id]'));
        assert.equal(html.includes('route:create'), role === 'ADMIN');
    }
});
test('announcement payload trims content and enforces backend title/author limits', () => {
    assert.deepEqual(announcementInput(' Notice ', ' Body ', 'IMPORTANT', ' Office '), { title: 'Notice', content: 'Body', priority: 'IMPORTANT', author: 'Office' });
    for (const args of [['', 'body', 'NORMAL', 'Office'], ['Title', '', 'NORMAL', 'Office'], ['x'.repeat(501), 'Body', 'NORMAL', 'Office'], ['Title', 'Body', 'UNKNOWN', 'Office'], ['Title', 'Body', 'NORMAL', '']]) assert.throws(() => announcementInput(...args));
    assert.equal(announcementInput('x'.repeat(500), 'Body', 'NORMAL', 'x'.repeat(250)).author.length, 200);
});
test('noticeboard mutations invalidate operator lists/details and student notice queries only', () => {
    const calls = [];
    const { useRefreshNoticeboard } = load('src/features/announcements/hooks/useNoticeboard.ts', {
        '@/features/announcements/announcement.api': {}, '@/providers/AuthProvider': {}, 'expo-router': {},
        '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries: options => { calls.push(options); } }) },
    });
    useRefreshNoticeboard()();
    assert.ok(calls.some(item => item.queryKey?.[0] === 'admin-announcements'));
    const predicate = calls.find(item => item.predicate).predicate;
    assert.equal(predicate({ queryKey: ['student-service', 'resident', 'announcements'] }), true);
    assert.equal(predicate({ queryKey: ['student-service', 'resident', 'announcement', 'one'] }), true);
    assert.equal(predicate({ queryKey: ['student-service', 'resident', 'invoices'] }), false);
});
