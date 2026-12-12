const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

test('Activity Log replaces rows by API page and resets pagination when a filter changes', () => {
    const calls = [];
    const scrollCalls = [];
    const state = [];
    let cursor = 0;
    const mocks = {
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'auditor', roles: ['ADMIN'] } }),
        },
        react: {
            useRef: () => ({
                current: { scrollTo: (options) => scrollCalls.push(options) },
            }),
            useState(initial) {
                const index = cursor++;
                if (!(index in state)) state[index] = initial;
                return [
                    state[index],
                    (value) => {
                        state[index] = value;
                    },
                ];
            },
        },
        'react/jsx-runtime': require('react/jsx-runtime'),
        'react-native': {
            View: 'View',
            Text: 'Text',
            RefreshControl: 'Refresh',
            TouchableOpacity: 'Select',
        },
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({ bottom: 20 }),
        },
        'expo-router': { useRouter: () => ({ back() {} }) },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/components/ui/ActionButton': 'Action',
        '@/components/feedback/AsyncState': 'AsyncState',
        '@/components/forms/FormSheet': 'FormSheet',
        '@/components/layout/header/HeaderChrome': 'Chrome',
        '@/components/layout/header/ListRefreshButton': 'RefreshButton',
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': { HeaderScrollView: 'Scroll' },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/components/forms/ManagementFormControls': {
            ManagementChoice: 'Choice',
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/features/users/audit-log.api': {
            getAuditLogFilterOptions: () => ({
                actions: ['UPDATE'],
                entityTypes: ['ROOM'],
            }),
            getAuditLogPage(page, action, entity, size) {
                calls.push([page, action, entity, size]);
                const totalElements = entity ? 1 : 25;
                const count = Math.max(
                    0,
                    Math.min(size, totalElements - page * size)
                );
                return {
                    totalElements,
                    totalPages: Math.ceil(totalElements / size),
                    content: Array.from({ length: count }, (_, index) => ({
                        id: `${page}-${index}`,
                        action: 'UPDATE',
                        entityType: 'ROOM',
                        userFullName: `Actor on page ${page + 1}`,
                        createdAt: '2026-12-10T00:00:00Z',
                    })),
                };
            },
        },
        '@tanstack/react-query': {
            useQuery: ({ queryFn }) => ({ data: queryFn(), refetch() {} }),
        },
    };
    const module = { exports: {} };
    const { outputText } = ts.transpileModule(
        fs.readFileSync(
            'src/features/users/screens/ActivityLogScreen.tsx',
            'utf8'
        ),
        {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }
    );
    new Function('require', 'module', 'exports', outputText)(
        (name) => {
            const queryModule = loadQueryKeyModule(name);
            if (queryModule) return queryModule;
            assert.ok(name in mocks, name);
            return mocks[name];
        },
        module,
        module.exports
    );
    let nodes;
    function render() {
        cursor = 0;
        nodes = [];
        function walk(node) {
            if (!React.isValidElement(node)) return;
            if (typeof node.type === 'function')
                return walk(node.type(node.props));
            nodes.push(node);
            React.Children.forEach(node.props.children, walk);
        }
        walk(module.exports.default());
    }
    const byLabel = (label) =>
        nodes.find((node) => node.props.accessibilityLabel === label);
    const text = () =>
        nodes
            .filter((node) => node.type === 'Text')
            .map((node) => node.props.children)
            .join(' ');

    render();
    assert.ok(
        nodes.some(
            (node) => node.type === 'Icon' && node.props.name === 'list-outline'
        )
    );
    assert.equal(byLabel('Previous page').props.disabled, true);
    assert.match(text(), /Showing 1–10 of 25/);
    byLabel('Next page').props.onPress();
    render();
    assert.deepEqual(calls.at(-1), [1, '', '', 10]);
    assert.match(text(), /Showing 11–20 of 25/);
    assert.doesNotMatch(text(), /Actor on page 1/);
    byLabel('Next page').props.onPress();
    render();
    assert.match(text(), /Showing 21–25 of 25/);
    assert.equal(byLabel('Next page').props.disabled, true);
    assert.equal(scrollCalls.length, 2);
    for (const [label, title] of [
        ['Action code: All actions', 'Select action code'],
        ['Entity type: All entity types', 'Select entity type'],
    ]) {
        byLabel(label).props.onPress();
        render();
        const sheet = nodes.find((node) => node.type === 'FormSheet');
        assert.equal(sheet.props.title, title);
        assert.equal(sheet.props.fixedHeight, undefined);
        if (title === 'Select action code') {
            sheet.props.onClose();
            render();
        }
    }
    nodes.find((node) => node.type === 'Choice').props.onChange('ROOM');
    render();
    assert.deepEqual(calls.at(-1), [0, '', 'ROOM', 10]);
    assert.equal(byLabel('Next page'), undefined);
    assert.match(text(), /Showing 1–1 of 1/);
});
