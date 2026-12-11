const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function load(file, mocks) {
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', output)((name) => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
        if (name === 'react' || name === 'react/jsx-runtime') return require(name);
        throw new Error(`Unexpected import ${name} in ${file}`);
    }, module, module.exports);
    return module.exports.default;
}
function nodes(tree) {
    if (!React.isValidElement(tree)) return [];
    return [tree, ...React.Children.toArray(tree.props.children).flatMap(nodes)];
}
function style(value) { return Object.assign({}, ...[value].flat(Infinity).filter(Boolean)); }
const theme = { ...tokens, DormlyTypography: tokens.DormlyTypographyPlatforms.default };
const native = Object.fromEntries(['Text', 'View', 'TouchableOpacity', 'ScrollView', 'StatusBar', 'RefreshControl', 'ActivityIndicator'].map(name => [name, name]));
native.useWindowDimensions = () => ({ width: 390, fontScale: 1 });


for (const [name, file] of [
    ['ManagerHeader', 'src/components/layout/header/ManagerHeader.tsx'],
    ['AdminHeader', 'src/components/layout/header/AdminHeader.tsx'],
    ['StudentRequestHeader', 'src/components/layout/header/StudentRequestHeader.tsx'],
]) {
    test(name + ': current adapter preserves content, actions and Back ownership', () => {
        let backCalls = 0;
        let fallbackCalls = 0;
        const Header = load(file, {
            '@/components/layout/header/DormlyHeader': 'DormlyHeader',
            'expo-router': { useRouter: () => ({ back: () => fallbackCalls++ }) },
        });
        const action = React.createElement('Action', { disabled: true, accessibilityState: { busy: true } });
        const props = { title: 'Thông tin Nguyễn Thị Ánh', subtitle: 'Chi tiết yêu cầu', onBack: () => backCalls++, rightAction: action, color: '#2563EB' };
        const tree = Header(props);
        assert.equal(tree.type, 'DormlyHeader');
        assert.equal(tree.props.title, props.title);
        assert.equal(tree.props.subtitle, props.subtitle);
        tree.props.onBack();
        assert.equal(backCalls, 1);
        assert.equal(fallbackCalls, 0);
        if (name === 'StudentRequestHeader') {
            Header({ ...props, onBack: undefined }).props.onBack();
            assert.equal(fallbackCalls, 1);
        } else {
            assert.equal(tree.props.rightAction, action);
            assert.equal(Header({ title: props.title, subtitle: props.subtitle }).props.onBack, undefined);
        }
    });
}

for (const state of ['ready', 'loading', 'error']) {
    test('Dashboard ' + state + ': current scroll shell preserves inbox and independent refreshes', () => {
        let destination;
        let refreshes = 0;
        const queryKeys = [];
        const Dashboard = load('src/features/dashboard/screens/OperationsDashboardScreen.tsx', {
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { userId: 'operator', roles: ['STAFF'] },
                hasRole: () => true,
            }),
        },
            react: { ...React, useMemo: callback => callback() },
            '@/theme/theme': theme, 'react-native': native,
            'expo-router': { useRouter: () => ({ push: value => { destination = value; } }) },
            '@expo/vector-icons': { Ionicons: 'Icon' },
            '@/features/tickets/manager-ticket.api': { getManagerTickets() {} },
            '@/features/transfers/manager-transfer.api': { getManagerTransfers() {} },
            '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
            '@/features/reports/components/MetricTile': { __esModule: true, default: 'Metric' },
            '@/components/data-display/SectionTitle': { __esModule: true, default: 'Section' },
            '@/features/dashboard/components/DetailLinkCard': { __esModule: true, default: 'Link' },
            '@/components/ui/SectionCard': 'Card',
            '@/providers/AppNotificationsProvider': { useAppNotifications: () => ({ unread: 3 }) },
            '@tanstack/react-query': { useQuery: options => {
                queryKeys.push(options.queryKey);
                return { data: [], isLoading: state === 'loading', isError: state === 'error', isRefetching: false, refetch: () => { refreshes++; } };
            } },
        });

        const tree = Dashboard();
        const all = nodes(tree);
        const header = all.find(node => node.type === 'Header');
        const scroll = all.find(node => node.type === 'ScrollView');
        assert.ok(header && scroll);
        assert.equal(all.find(node => node.type === 'StatusBar').props.barStyle, 'light-content');
        assert.deepEqual(JSON.parse(JSON.stringify(queryKeys)), [
            ['manager-tickets', { userId: 'operator', roles: ['STAFF'] }],
            ['manager-transfers', { userId: 'operator', roles: ['STAFF'] }],
        ]);
        scroll.props.refreshControl.props.onRefresh();
        assert.equal(refreshes, 2);
        const bell = header.props.rightAction;
        bell.props.onPress();
        assert.equal(destination, '/operations/dashboard/notification-inbox');
        assert.ok(nodes(bell).some(node => node.type === 'Text' && node.props.children === 3));
    });
}
