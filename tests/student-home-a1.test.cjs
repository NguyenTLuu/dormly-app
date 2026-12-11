const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function home({
    width = 390,
    fontScale = 1,
    transferError = false,
    inboxError = false,
} = {}) {
    const calls = [],
        options = [],
        effects = [],
        focus = [],
        stateChanges = [];
    const query = (name, data, isError = false) => ({
        data,
        isError,
        isPending: false,
        isLoading: false,
        refetch: () => {
            calls.push(name);
            return Promise.resolve();
        },
    });
    const user = query('user', { fullName: 'Nguyễn Thị Ánh' });
    const academic = query('academic', {
        studentCode: 'ST24001',
        major: 'Electrical and Electronic Engineering',
    });
    const transfers = query(
        'transfers',
        [{ id: 'transfer', status: 'APPROVED' }],
        transferError
    );
    const invoices = query('invoices', []);
    const tickets = query('tickets', []);
    const room = query('room', { hasCurrentRoom: false });
    const notice = {
        id: 'notice',
        title: 'Thông báo mới',
        message: 'Lịch sinh hoạt ký túc xá',
        createdAt: '2026-11-23T00:00:00Z',
        priority: 'Normal',
    };
    const inbox = {
        items: [notice],
        unread: 3,
        loading: false,
        error: inboxError,
        refresh: () => {
            calls.push('inbox');
            return Promise.resolve();
        },
    };
    const mocks = {
        '@/features/incidents/screens/StudentIncidents': { ActiveStudentIncidents: () => null },
        react: {
            ...React,
            useState: (initial) => [
                typeof initial === 'function' ? initial() : initial,
                (value) => stateChanges.push(value),
            ],
            useCallback: (callback) => callback,
            useEffect: (callback) => effects.push(callback),
        },
        '@/theme/theme': {
            ...tokens,
            resolveButtonColors: require('../src/theme/button-colors.ts').resolveButtonColors,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        'react-native': {
            View: 'View',
            Text: 'Text',
            TouchableOpacity: 'TouchableOpacity',
            Pressable: 'Pressable',
            ScrollView: 'ScrollView',
            StatusBar: 'StatusBar',
            RefreshControl: 'RefreshControl',
            ActivityIndicator: 'ActivityIndicator',
            useWindowDimensions: () => ({ width, fontScale }),
            Linking: { openURL: async (url) => calls.push(url) },
        },
        '@expo/vector-icons': {
            Ionicons: 'Icon',
            MaterialCommunityIcons: 'MaterialIcon',
        },
        'expo-image': { Image: 'Image' },
        'expo-router': {
            Link: 'Link',
            useRouter: () => ({ push: (route) => calls.push(route) }),
            useIsFocused: () => true,
            useFocusEffect: (callback) => focus.push(callback),
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { userId: 'student', fullName: 'Session name' },
            }),
        },
        '@/providers/AppNotificationsProvider': {
            useAppNotifications: () => inbox,
        },
        '@/features/tickets/hooks/useMyTickets': { useMyTickets: () => tickets },
        '@/features/room-assignments/hooks/useStudentRoomOverview': {
            useStudentRoomOverview: () => room,
            useStudentRoommates: () => query('roommates', []),
        },
        '@/features/account/hooks/useStudentServiceQuery': {
            useStudentServiceQuery: (key) =>
                key[0] === 'transfers' ? transfers : invoices,
        },
        '@tanstack/react-query': {
            useQuery: (option) => {
                options.push(option);
                return option.queryKey[0] === 'student-user-profile'
                    ? user
                    : academic;
            },
        },
        '@/features/account/student-profile.api': {
            getStudentUserProfile() {},
            getStudentAcademicProfile() {},
        },
        '@/features/invoices/student-invoice.api': { getMyInvoices() {} },
        '@/features/transfers/transfer.api': { getMyTransfers() {} },
        '@/components/layout/header/DormlyHeader': ({
            leadingAction,
            rightAction,
            expandedFooter,
            children,
        }) =>
            React.createElement(
                'Header',
                null,
                leadingAction,
                rightAction,
                children,
                expandedFooter
            ),
        'sonner-native': { toast: { error: (...args) => calls.push(args) } },
    };
    const cache = new Map();
    function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
            },
        }).outputText;
        vm.runInNewContext(code, {
            module,
            exports: module.exports,
            Date,
            setInterval: (_, delay) => {
                calls.push(['interval', delay]);
                return 1;
            },
            clearInterval: (id) => calls.push(['clearInterval', id]),
            require(name) {
                if (name in mocks) return mocks[name];
                const shellMocks = require('./helpers/header-shell-mocks.cjs')(
                    mocks
                );
                if (name in shellMocks) return shellMocks[name];
                if (name.startsWith('@/assets/')) return 'asset';
                if (name.startsWith('@/') || name.startsWith('.')) {
                    const resolved = name.startsWith('@/')
                        ? path.resolve('src', name.slice(2))
                        : path.resolve(path.dirname(file), name);
                    const extension = ['.ts', '.tsx', '.js'].find((ext) =>
                        fs.existsSync(resolved + ext)
                    );
                    return load(resolved + extension);
                }
                return require(name);
            },
        });
        return module.exports;
    }
    const nodes = [];
    function walk(node) {
        if (!React.isValidElement(node)) return;
        if (typeof node.type === 'function') {
            walk(node.type(node.props));
            return;
        }
        nodes.push(node);
        React.Children.forEach(
            typeof node.props.children === 'function'
                ? node.props.children({ pressed: false, hovered: false })
                : node.props.children,
            walk
        );
    }
    walk(load('src/features/dashboard/screens/StudentHomeScreen.tsx').default());
    return {
        nodes,
        calls,
        options,
        stateChanges,
        effects,
        focus,
        load,
        render(file, props) {
            nodes.length = 0;
            walk(load(file).default(props));
            return nodes;
        },
    };
}

const quickLabels = [
    'Issue ticket',
    'My tickets',
    'My invoices',
    'Noticeboard',
    'Student preferences',
    'Emergency',
];

test('A1 preserves all six ordered shortcuts and their actual destinations including hotline', async () => {
    const state = home();
    const shortcuts = state.nodes.filter(
        (node) =>
            node.type === 'Pressable' &&
            quickLabels.includes(node.props.accessibilityLabel)
    );
    assert.deepEqual(
        shortcuts.map((node) => node.props.accessibilityLabel),
        quickLabels
    );
    for (const shortcut of shortcuts) await shortcut.props.onPress();
    assert.deepEqual(state.calls.slice(0, 5), [
        '/student/requests/issue',
        '/student/requests/tickets',
        '/student/services/invoices',
        '/student/services/announcements',
        '/student/account/academic',
    ]);
    const { dormitoryHotline } = state.load('src/features/dashboard/dormitory-hotline.ts');
    assert.equal(state.calls[5], `tel:${dormitoryHotline.replace(/\s/g, '')}`);
});

test('A1 shortcuts keep the exact responsive grid rule, wrapping labels and pressed feedback', () => {
    for (const [width, fontScale] of [
        [320, 1],
        [320, 2],
        [360, 1.3],
        [390, 1],
        [411, 2],
    ]) {
        const { nodes } = home({ width, fontScale });
        const shortcuts = nodes.filter(
            (node) =>
                node.type === 'Pressable' &&
                quickLabels.includes(node.props.accessibilityLabel)
        );
        for (const node of shortcuts) {
            const normal = node.props.style({ pressed: false }),
                pressed = node.props.style({ pressed: true });
            assert.equal(node.props.cssInterop, false);
            assert.equal(normal.alignItems, 'center');
            assert.equal(
                normal.width,
                width < 360 && fontScale > 1.2 ? '48%' : '31%'
            );
            assert.ok(normal.minHeight >= 48);
            assert.notEqual(normal.backgroundColor, pressed.backgroundColor);
            const icon = (pressed) =>
                React.Children.toArray(
                    node.props.children({ pressed, hovered: false }).props
                        .children
                )[0].props.style.backgroundColor;
            assert.equal(
                icon(false),
                node.props.accessibilityLabel === 'Emergency'
                    ? tokens.DormlyColors.status.danger
                    : tokens.DormlyColors.action.secondary
            );
            assert.notEqual(icon(true), pressed.backgroundColor);
            if (node.props.accessibilityLabel !== 'Emergency')
                assert.equal(
                    icon(true),
                    tokens.DormlyColors.action.secondaryPressed
                );
        }
        for (const node of nodes.filter(
            (node) =>
                node.type === 'Text' &&
                quickLabels.includes(node.props.children)
        )) {
            assert.equal(node.props.numberOfLines, undefined);
            assert.notEqual(node.props.allowFontScaling, false);
        }
    }
});

test('A1 preserves queries, independent pull refresh and focus/minute lifecycle', async () => {
    const state = home();
    assert.deepEqual(
        state.options.map((option) => Array.from(option.queryKey)),
        [
            ['student-user-profile', 'student'],
            ['student-academic-profile', 'student'],
        ]
    );
    assert.equal(state.options[1].retry, false);
    assert.ok(state.options.every((option) => option.enabled));
    state.focus[0]();
    assert.deepEqual(state.calls, ['user', 'academic']);
    state.calls.length = 0;
    const refresh = state.nodes.find((node) => node.type === 'ScrollView').props
        .refreshControl;
    await refresh.props.onRefresh();
    // The UI intentionally discards the promise; allow the allSettled continuation to finish.
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(state.calls, [
        'user',
        'academic',
        'room',
        'invoices',
        'tickets',
        'transfers',
        'inbox',
    ]);
    assert.equal(state.stateChanges.at(-1), false);
    state.effects[0]()();
    assert.deepEqual(state.calls.slice(-2), [
        ['interval', 60000],
        ['clearInterval', 1],
    ]);
});

test('A1 transfer error keeps Retry behavior and hides stale approval, inbox error retains cached preview', () => {
    const state = home({ transferError: true, inboxError: true });
    const texts = state.nodes
        .filter((node) => node.type === 'Text')
        .map((node) => node.props.children)
        .flat(Infinity);
    assert.ok(texts.includes('Retry'));
    assert.ok(!texts.includes('Approved'));
    assert.ok(texts.includes('Thông báo mới'));
    const transfer = state.nodes.find(
        (node) =>
            node.type === 'TouchableOpacity' &&
            node.props.onPress?.toString().includes('transfers.isError')
    );
    assert.ok(transfer);
    transfer.props.onPress();
    assert.deepEqual(state.calls, ['transfers']);
    const retry = state.nodes.find(
        (node) =>
            node.type === 'Pressable' &&
            node.props.accessibilityLabel === 'Try again'
    );
    assert.ok(retry);
    retry.props.onPress();
    assert.deepEqual(state.calls, ['transfers', 'inbox']);
});

test('A1 names header actions with actual unread count and uses 48-unit touch targets', () => {
    const { nodes } = home();
    const profile = nodes.find(
        (node) => node.props.accessibilityLabel === 'Open your profile'
    );
    const bell = nodes.find(
        (node) => node.props.accessibilityLabel === 'Notifications, 3 unread'
    );
    assert.equal(profile.props.style.width, 48);
    assert.equal(profile.props.style.height, 48);
    assert.match(bell.props.className, /48px/);
    assert.ok(
        !nodes.some((node) => node.props.accessibilityLabel === 'Go back')
    );
});

test('A1 invoice presentation preserves full VND amounts, unknown due date and formatter-driven status', () => {
    const state = home();
    const amount = 123456789012;
    const nodes = state.render('src/features/dashboard/components/HomeBills.tsx', {
        query: {
            data: [
                {
                    id: 'invoice',
                    feeCategory: 'RENT',
                    amount,
                    status: 'UNPAID',
                    dueDate: null,
                },
            ],
            isError: false,
            isPending: false,
            refetch() {},
        },
        now: Date.parse('2026-11-23T00:00:00Z'),
    });
    const { formatVnd } = state.load('src/features/account/student-services.utils.ts');
    const amounts = nodes.filter(
        (node) =>
            node.type === 'Text' && node.props.children === formatVnd(amount)
    );
    assert.equal(amounts.length, 2);
    assert.ok(amounts.every((node) => node.props.numberOfLines === undefined));
    assert.ok(
        nodes.some(
            (node) =>
                node.type === 'Text' &&
                node.props.children === 'Due date not provided'
        )
    );
    assert.ok(
        nodes.some(
            (node) => node.type === 'Text' && node.props.children === 'Unpaid'
        )
    );
    const invoice = nodes.find(
        (node) => node.props.accessibilityLabel === 'View Rent invoice'
    );
    assert.ok(invoice);
    invoice.props.onPress();
    assert.equal(state.calls[0].pathname, '/student/services/invoices/[id]');
    assert.equal(state.calls[0].params.id, 'invoice');
});
