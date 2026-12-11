const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness({
    data = {
        users: 1234567,
        activeUsers: 1200,
        openTickets: 9,
        invoices: 90,
        unpaidInvoices: 4,
        announcements: 0,
    },
    flags = {},
    width = 390,
    fontScale = 1,
} = {}) {
    const calls = [],
        options = [],
        cache = new Map();
    const query = {
        data,
        isLoading: false,
        isError: false,
        isRefetching: false,
        refetch: () => calls.push('refetch'),
        ...flags,
    };
    const getAdminDashboard = () => {};
    const wrap = { exports: {} };
    vm.runInNewContext(
        fs.readFileSync(
            'node_modules/react-native-css-interop/dist/runtime/wrap-jsx.js',
            'utf8'
        ),
        {
            module: wrap,
            exports: wrap.exports,
            process: { env: { NODE_ENV: 'test' } },
            require: (name) =>
                name === './api'
                    ? {
                          interopComponents: new Map([
                              ['Pressable', 'InteropPressable'],
                          ]),
                      }
                    : { maybeHijackSafeAreaProvider: (t) => t },
        }
    );
    const jsx = require('react/jsx-runtime');
    const mocks = {
        react: { ...React, useState: (v) => [v, () => {}] },
        'react-native-css-interop/jsx-runtime': {
            ...jsx,
            jsx: wrap.exports.default(jsx.jsx),
            jsxs: wrap.exports.default(jsx.jsxs),
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'ScrollView',
                    'Pressable',
                    'TouchableOpacity',
                    'RefreshControl',
                    'ActivityIndicator',
                ].map((n) => [n, n])
            ),
            useWindowDimensions: () => ({ width, fontScale }),
        },
        '@/theme/theme': {
            ...tokens,
            resolveButtonColors: require('../src/theme/button-colors.ts').resolveButtonColors,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/features/dashboard/admin-dashboard.api': { getAdminDashboard },
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'overview-admin', roles: ['ADMIN'] } }),
        },
        '@/components/layout/header/AdminHeader': { __esModule: true, default: ({ rightAction, ...props }) =>
                React.createElement('Header', props, rightAction) },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'expo-router': {
            useRouter: () => ({ push: (route) => calls.push(route) }),
        },
        '@tanstack/react-query': {
            useQuery: (o) => {
                options.push(o);
                return query;
            },
        },
    };
    function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                jsxImportSource: 'react-native-css-interop',
            },
        }).outputText;
        vm.runInNewContext(code, {
            module,
            exports: module.exports,
            require(name) {
                if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
                if (name.startsWith('@/') || name.startsWith('.')) {
                    const target = name.startsWith('@/')
                        ? path.resolve('src', name.slice(2))
                        : path.resolve(path.dirname(file), name);
                    return load(
                        target +
                            ['.tsx', '.ts', '.js'].find((ext) =>
                                fs.existsSync(target + ext)
                            )
                    );
                }
                return require(name);
            },
        });
        return module.exports;
    }
    let nodes = [],
        components = [];
    function walk(node) {
        if (!React.isValidElement(node)) return;
        if (typeof node.type === 'function') {
            components.push({ name: node.type.name, props: node.props });
            return walk(node.type(node.props));
        }
        nodes.push(node);
        const children =
            typeof node.props.children === 'function'
                ? node.props.children({ pressed: false, hovered: false })
                : node.props.children;
        React.Children.forEach(children, walk);
    }
    function render(
        Component = load('src/features/dashboard/screens/AdminDashboardScreen.tsx').default,
        props = {}
    ) {
        nodes = [];
        components = [];
        walk(React.createElement(Component, props));
    }
    const h = {
        calls,
        options,
        getAdminDashboard,
        load,
        render,
        get nodes() {
            return nodes;
        },
        get components() {
            return components;
        },
        metrics: () => components.filter((c) => c.name === 'MetricTile'),
        actions: () => nodes.filter((n) => n.type === 'Pressable'),
        states: () => components.filter((c) => c.name === 'AsyncState'),
        find(label) {
            const n = nodes.find((n) => n.props.accessibilityLabel === label);
            assert.ok(n, label);
            return n;
        },
        text: () =>
            nodes
                .filter((n) => n.type === 'Text')
                .flatMap((n) => [n.props.children].flat(Infinity))
                .join(' '),
    };
    render();
    return h;
}
const flat = (v) => Object.assign({}, ...[v].flat(Infinity).filter(Boolean));

test('A3 retains six real counts, exact numeric formatting, readonly semantics and complete values', () => {
    const h = harness();
    assert.deepEqual(
        h.metrics().map((m) => m.props.label),
        [
            'Total users',
            'Active accounts',
            'Tickets',
            'Invoices',
            'Unpaid',
            'Notices',
        ]
    );
    assert.deepEqual(
        h.metrics().map((m) => m.props.value),
        [
            (1234567).toLocaleString(),
            (1200).toLocaleString(),
            '9',
            '90',
            '4',
            '0',
        ]
    );
    assert.ok(h.metrics().every((m) => m.props.presentation === 'everyday'));
    assert.ok(h.metrics().every((m) => m.props.onPress === undefined));
    assert.ok(h.text().includes('Dashboard data loaded'));
    assert.ok(!h.text().includes('Backend connected'));
    assert.ok(
        !h.nodes.some(
            (n) => n.type === 'Text' && n.props.numberOfLines !== undefined
        )
    );
    assert.equal(h.options[0].queryFn, h.getAdminDashboard);
    assert.deepEqual(JSON.parse(JSON.stringify(h.options[0].queryKey)), [
        'admin-dashboard',
        { userId: 'overview-admin', roles: ['ADMIN'] },
    ]);
});

test('A3 loading/error precedence never renders cached metrics as fresh success; retry and refresh remain read-only', () => {
    for (const [flags, kind] of [
        [{ isLoading: true }, 'loading'],
        [{ isError: true }, 'refresh-error'],
        [{ isError: true, data: undefined }, 'error'],
    ]) {
        const h = harness({ flags });
        assert.equal(h.metrics().length, 0);
        assert.equal(h.actions().length, 0);
        assert.equal(h.states()[0].props.kind, kind);
        assert.ok(
            h.nodes.some(
                (n) => n.type === 'Header' && n.props.title === 'Admin Overview'
            )
        );
        assert.deepEqual(h.calls, []);
        if (flags.isError) {
            h.states()[0].props.action.onPress();
            assert.deepEqual(h.calls, ['refetch']);
        }
        h.nodes
            .find((n) => n.type === 'ScrollView')
            .props.refreshControl.props.onRefresh();
        assert.equal(h.calls.at(-1), 'refetch');
    }
});

test('A3 unknown/missing response and missing fields do not become fabricated zeros', () => {
    const missing = harness({ flags: { data: undefined } });
    assert.equal(missing.states()[0].props.kind, 'unavailable');
    assert.equal(missing.metrics().length, 0);
    const partial = harness({ data: {} });
    assert.equal(partial.metrics().length, 6);
    assert.ok(
        partial.metrics().every((m) => m.props.value === 'Not available')
    );
    const zero = harness({
        data: {
            users: 0,
            activeUsers: 0,
            openTickets: 0,
            invoices: 0,
            unpaidInvoices: 0,
            announcements: 0,
        },
    });
    assert.ok(zero.metrics().every((m) => m.props.value === '0'));
});

test('A3 preserves four action labels/subtitles/routes and bell-to-Notices with the original literal badge', () => {
    const h = harness();
    assert.deepEqual(
        h.actions().map((n) => n.props.accessibilityLabel),
        [
            'Users, Manage users',
            'Tickets, View & manage',
            'Invoices, View & manage',
            'Announcements, Create & manage',
        ]
    );
    h.actions().forEach((n) => n.props.onPress());
    assert.deepEqual(h.calls, [
        '/admin/users',
        '/admin/tickets',
        '/admin/invoices',
        '/admin/announcements',
    ]);
    h.find('Open notices').props.onPress();
    assert.equal(h.calls.at(-1), '/admin/announcements');
    assert.ok(
        h.nodes.some((n) => n.type === 'Text' && n.props.children === '3')
    );
    assert.ok(h.find('Open notices').props.className.includes('w-[48px]'));
});

test('A3 actions bypass NativeWind callback substitution, keep pressed icon distinct, and layout reflows without truncation', () => {
    for (const [width, fontScale, narrow] of [
        [390, 1, false],
        [320, 1, true],
        [390, 1.5, true],
    ]) {
        const h = harness({ width, fontScale });
        assert.ok(
            h.components
                .filter((c) => c.name === 'OverviewMetric')
                .every((c) => c.props.stacked === narrow)
        );
        for (const action of h.actions()) {
            const normal = action.props.style({ pressed: false }),
                pressed = action.props.style({ pressed: true });
            assert.equal(normal.width, narrow ? '100%' : '48%');
            assert.ok(normal.minHeight >= 48);
            assert.notEqual(normal.backgroundColor, pressed.backgroundColor);
            assert.equal(normal.padding, pressed.padding);
            const icon = action.props.children({ pressed: true }).props
                .children[0];
            assert.notEqual(
                icon.props.style.backgroundColor,
                pressed.backgroundColor
            );
        }
        assert.ok(
            !h.nodes.some(
                (n) =>
                    n.type === 'Text' &&
                    (n.props.allowFontScaling === false ||
                        n.props.numberOfLines !== undefined)
            )
        );
    }
});

test('MetricTile legacy card/row/hero consumers retain their existing default presentation', () => {
    const h = harness();
    const Metric = h.load(
        'src/features/reports/components/MetricTile.tsx'
    ).default;
    for (const variant of ['card', 'row', 'hero']) {
        h.render(Metric, {
            variant,
            label: 'Legacy metric',
            value: '123',
            caption: 'Legacy caption',
            icon: 'people-outline',
            color: '#2563EB',
            bgColor: '#DBEAFE',
        });
        assert.ok(h.text().includes('Legacy metric'));
        assert.ok(h.text().includes('123'));
        if (variant !== 'hero')
            assert.ok(
                h.nodes.some(
                    (n) => n.type === 'Text' && n.props.numberOfLines === 1
                )
            );
        assert.ok(
            !h.nodes.some(
                (n) =>
                    n.props.accessibilityLabel ===
                    'Legacy metric: 123. Legacy caption'
            )
        );
    }
});
