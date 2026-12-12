const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function load(file, mocks) {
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
            if (name in mocks) return mocks[name];
            if (name === 'react/jsx-runtime') return require(name);
            const shell = require('./helpers/header-shell-mocks.cjs')(mocks);
            if (name in shell) return shell[name];
            throw Error(`Unexpected import ${name}`);
        },
    });
    return module.exports;
}
function nodes(node) {
    if (Array.isArray(node)) return node.flatMap(nodes);
    return React.isValidElement(node)
        ? [node, ...nodes(node.props.children)]
        : [];
}
const native = {
    View: 'View',
    Text: 'Text',
    TouchableOpacity: 'TouchableOpacity',
    ActivityIndicator: 'Spinner',
};
const theme = {
    ...tokens,
    DormlyTypography: tokens.DormlyTypographyPlatforms.default,
};
const button = load('src/components/layout/header/ListRefreshButton.tsx', {
    'react-native': native,
    '@/theme/theme': theme,
    '@expo/vector-icons': { Ionicons: 'Icon' },
}).default;

test('Icon-only Refresh keeps an explicit accessible button, category colors and no automatic fetch', () => {
    let calls = 0;
    for (const tone of ['blue', 'orange', 'purple']) {
        const tree = button({ tone, onPress: () => calls++ });
        assert.equal(tree.props.accessibilityLabel, 'Refresh list');
        assert.equal(tree.props.disabled, false);
        assert.equal(tree.props.style.minHeight, 48);
        assert.ok(tree.props.style.width >= 48);
        assert.equal(
            nodes(tree).some((node) => node.type === 'Text'),
            false
        );
        assert.equal(
            nodes(tree).some((node) => node.props.name === 'refresh-outline'),
            true
        );
        tree.props.onPress();
    }
    assert.equal(calls, 3);
});

test('busy Refresh prevents repeated taps and exposes progress without changing the action', () => {
    const tree = button({ busy: true, onPress() {} });
    assert.equal(tree.props.disabled, true);
    assert.equal(tree.props.accessibilityState.busy, true);
    assert.equal(
        nodes(tree).some((node) => node.type === 'Spinner'),
        true
    );
    assert.equal(
        nodes(tree).some((node) => node.type === 'Text'),
        false
    );
});

test('HeaderLayout compatibility wrapper does not start nested layout or fade animations', () => {
    const module = load('src/components/layout/header/HeaderMotion.tsx', {
        'react-native': native,
    });
    const child = React.createElement('Action');
    const tree = module.HeaderLayout({ children: child, style: { flex: 1 } });
    assert.equal(tree.type, 'View');
    assert.equal(tree.props.layout, undefined);
    assert.equal(tree.props.entering, undefined);
    assert.equal(tree.props.exiting, undefined);
    assert.equal(tree.props.children, child);
});

test('only the three requested operational screens remove pull refresh; other screens retain it', () => {
    for (const file of [
        'src/features/requests/screens/RequestsScreen.tsx',
        'src/features/residents/screens/ResidentsScreen.tsx',
        'src/features/rooms/screens/ManageScreen.tsx',
    ]) {
        const screen = fs.readFileSync(file, 'utf8');
        const source = file.endsWith('/ResidentsScreen.tsx')
            ? screen + fs.readFileSync('src/features/residents/components/ResidentDirectoryControls.tsx', 'utf8')
            : screen;
        assert.doesNotMatch(source, /refreshControl=|<RefreshControl/, file);
        assert.match(source, /<ListRefreshButton/, file);
    }
    for (const file of [
        'src/features/dashboard/screens/OperationsDashboardScreen.tsx',
        'src/features/dashboard/screens/StudentHomeScreen.tsx',
        'src/features/invoices/screens/InvoiceManagementScreen.tsx',
    ]) {
        assert.match(fs.readFileSync(file, 'utf8'), /refreshControl=/, file);
    }
});

test('Manage keeps the sticky Refresh row and uses Form sizing for its two actions', () => {
    let calls = 0;
    const component = load(
        'src/features/rooms/screens/ManageScreen.tsx',
        {
            '@/theme/theme': theme,
            '@/components/ui/ActionButton': { __esModule: true, default: 'ManageAction' },
            react: { useState: (value) => [value, () => {}] },
            'react-native': { ...native, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
            '@/components/layout/header/ListRefreshButton': {
                __esModule: true,
                default: button,
            },
            '@/features/rooms/components/ManagementResults': { ManagementResults: 'Results' },
            '@/components/OperationalSearchField': { __esModule: true, default: 'SearchField' },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
            '@/hooks/useDebouncedValue': {
                __esModule: true,
                default: (value) => value,
            },
            '@/features/rooms/hooks/useRoomManagement': {
                useRoomManagement: () => ({
                    data: {
                        nodes: [],
                        nodeTypes: [],
                        users: [],
                        assignments: [],
                        asOf: 1,
                    },
                    isError: false,
                    isLoading: false,
                    isFetching: false,
                    refetch: () => calls++,
                }),
            },
            '@/features/rooms/room-management.utils': { isRoom: () => false },
            '@expo/vector-icons': { Ionicons: 'Icon' },
            'expo-router': { useRouter: () => ({}) },
            '@/features/buildings/components/BuildingNodeEditor': { __esModule: true, default: 'Editor' },
            '@/features/rooms/components/ManagementCards': {
                ManagementRoomCard: 'RoomCard',
                ManagementResidentCard: 'ResidentCard',
                ManagementLocationCard: 'LocationCard',
            },
            '@/components/forms/ManagementFormControls': { ManagementQueryState: 'QueryState' },
            '@/providers/AuthProvider': { useAuth: () => ({ hasRole: () => true }) },
            '@/features/rooms/components/managementError': { accessError: () => undefined },
            '@/features/rooms/components/ManagementFilters': { __esModule: true, default: 'Filters' },
            '@/components/forms/ManagementListControls': { ManagementListTabs: 'Tabs' },
            '@/features/room-assignments/components/RoomAssignmentEditor': {
                __esModule: true,
                default: 'Assignment',
            },
        }
    ).default;
    const tree = component();
    assert.equal(calls, 0);
    const scroll = nodes(tree).find((node) => node.props.stickyHeaderIndices);
    assert.equal(scroll.props.contentContainerStyle.gap, 0);
    const actions = nodes(tree).filter((node) => node.type === 'ManageAction');
    assert.deepEqual(actions.map((node) => node.props.label), ['Assign resident', 'Add location']);
    for (const action of actions) {
        assert.equal(action.props.size, 'form');
        assert.equal(action.props.colorStyle, 'outline');
        assert.equal(action.props.colorFamily, 'blue');
    }
    const sticky = React.Children.toArray(scroll.props.children)[
        scroll.props.stickyHeaderIndices[0]
    ];
    assert.equal(sticky.props.nativeID, 'manage-refresh-row');
    assert.equal(sticky.props.style.backgroundColor, '#F4FAFD');
    const refresh = nodes(tree).find((node) => node.type === button);
    assert.ok(refresh);
    const row = nodes(tree).find(
        (node) =>
            Array.isArray(node.props.children) &&
            node.props.children.includes(refresh)
    );
    assert.ok(row);
    assert.equal(
        nodes(row).some((node) => node.type === 'Text'),
        true
    );
    refresh.props.onPress();
    assert.equal(calls, 1);
});
