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
    readReady = true,
    readIds = [],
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
        readReady,
        readIds,
        loading: false,
        error: inboxError,
        refresh: () => {
            calls.push('inbox');
            return Promise.resolve();
        },
    };
    const mocks = {
        '@/features/incidents/screens/StudentIncidents': {
            ActiveStudentIncidents: (props) => React.createElement('ActiveStudentIncidents', props),
        },
        react: {
            ...React,
            useId: () => 'home-test',
            useState: (initial) => [
                typeof initial === 'function' ? initial() : initial,
                (value) => stateChanges.push(value),
            ],
            useCallback: (callback) => callback,
            useEffect: (callback) => effects.push(callback),
        },
        'react-native-svg': {
            __esModule: true,
            default: 'Svg',
            Defs: 'Defs',
            LinearGradient: 'LinearGradient',
            Path: 'Path',
            Rect: 'Rect',
            Stop: 'Stop',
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

test('Home shortcuts use white navigation cards, tinted icons and an adaptive layout', () => {
    const { resolveButtonColors } = require('../src/theme/button-colors.ts');
    const tones = ['blue', 'green', 'purple', 'amber', 'slate', 'red'];
    for (const [width, fontScale, expectedWidth] of [
        [320, 1, '100%'],
        [360, 1, '48.5%'],
        [360, 1.3, '100%'],
        [390, 1, '48.5%'],
        [411, 2, '100%'],
    ]) {
        const { nodes } = home({ width, fontScale });
        const shortcuts = nodes.filter(
            (node) =>
                node.type === 'Pressable' &&
                quickLabels.includes(node.props.accessibilityLabel)
        );
        assert.equal(shortcuts.length, tones.length);
        for (const [index, node] of shortcuts.entries()) {
            const normal = node.props.style({ pressed: false });
            const pressed = node.props.style({ pressed: true });
            const iconColors = tones[index] === 'purple'
                ? { background: '#F3E8FF', iconColor: '#7E22CE' }
                : resolveButtonColors('borderless', tones[index]);
            const [iconTile, label, chevron] = React.Children.toArray(node.props.children);
            assert.equal(node.props.cssInterop, false);
            assert.equal(normal.flexDirection, 'row');
            assert.equal(normal.width, expectedWidth);
            assert.ok(normal.minHeight >= 48);
            assert.equal(normal.borderWidth, 1);
            assert.equal(normal.backgroundColor, tokens.DormlyColors.surface.default);
            assert.equal(pressed.backgroundColor, tokens.DormlyColors.surface.subtle);
            assert.equal(iconTile.props.style.backgroundColor, iconColors.background);
            assert.equal(iconTile.props.children.props.color, iconColors.iconColor);
            assert.equal(label.props.children, quickLabels[index]);
            assert.equal(chevron.props.name, 'chevron-forward');
            assert.equal(chevron.props.accessible, false);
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

test('Home notification previews distinguish unread items after local read status is ready', () => {
    for (const [options, expectedLabel] of [
        [{}, 'Unread, Thông báo mới'],
        [{ readReady: false }, undefined],
        [{ readIds: ['notice'] }, undefined],
    ]) {
        const { nodes } = home(options);
        const title = nodes.find(
            (node) => node.type === 'Text' && node.props.children === 'Thông báo mới'
        );
        assert.equal(title.props.accessibilityLabel, expectedLabel);
        assert.ok(nodes.some((node) => node.props.accessibilityLabel === '3 unread notifications'));
        assert.ok(nodes.some((node) => node.props.accessibilityLabel === 'View all notifications'));
    }
});

test('Your status gives awaiting work its own tile and opens the ticket list for review', () => {
    const state = home();
    const incidents = state.nodes.find((node) => node.type === 'ActiveStudentIncidents');
    assert.equal(incidents.props.homeAction, true);
    const nodes = state.render(
        'src/features/dashboard/components/HomeTicketsStatus.tsx',
        {
            query: {
                data: [{ status: 'OPEN' }, { status: 'RESOLVED' }],
                isError: false,
                isPending: false,
                refetch() {},
            },
        }
    );
    const texts = nodes.filter((node) => node.type === 'Text').map((node) => node.props.children);
    for (const label of ['Active', 'Awaiting confirmation', 'Closed', 'Rejected']) {
        assert.ok(texts.includes(label));
    }
    assert.ok(nodes.some((node) =>
        node.type === 'View' &&
        node.props.style?.width === '48.5%' &&
        node.props.style.backgroundColor === `${tokens.DormlyColors.status.warning}99`
    ));
    const myTickets = nodes.find(
        (node) => node.props.accessibilityLabel === 'View my tickets'
    );
    assert.ok(myTickets);
    myTickets.props.onPress();
    const review = nodes.find(
        (node) => node.props.accessibilityLabel === 'Check the completed work'
    );
    assert.ok(review);
    const recipe = require('../src/theme/button-colors.ts').resolveButtonColors('saturated', 'blue');
    assert.ok(review.props.style.some((style) => style?.backgroundColor === recipe.background));
    assert.ok(review.props.style.some((style) => style?.borderColor === recipe.border));
    review.props.onPress();
    assert.deepEqual(state.calls, ['/student/requests/tickets', '/student/requests/tickets']);
});

test('Home room separates assigned-room facts and uses outlined and primary Standard actions', () => {
    const state = home();
    const nodes = state.render('src/features/dashboard/components/HomeRoomCard.tsx', {
        query: {
            data: { hasCurrentRoom: true, roomName: 'A-304', block: 'A', floor: '3' },
            isError: false,
            isPending: false,
            refetch() {},
        },
        occupancy: 3,
    });
    const labels = nodes.filter((node) => node.type === 'Text').map((node) => node.props.children);
    assert.ok(labels.includes('A-304'));
    assert.ok(labels.includes('Block A'));
    assert.ok(labels.includes('Floor 3'));
    assert.ok(labels.includes('3 residents'));
    assert.ok(nodes.some(
        (node) => node.type === 'View' &&
            node.props.pointerEvents === 'none' &&
            node.props.accessibilityElementsHidden === true
    ));
    const contract = nodes.find((node) => node.props.accessibilityLabel === 'Stay & contract');
    const room = nodes.find((node) => node.props.accessibilityLabel === 'View room details');
    const standardHeight = tokens.DormlyButton.sizes.standard.minHeight;
    assert.ok(contract.props.style.some((style) => style?.minHeight === standardHeight));
    assert.ok(room.props.style.some((style) => style?.minHeight === standardHeight));
    assert.ok(room.props.style.some((style) => style?.backgroundColor === tokens.DormlyColors.action.primary));
    contract.props.onPress();
    room.props.onPress();
    assert.deepEqual(state.calls, ['/student/requests/contract', '/student/room']);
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

test('Home highlights overdue bills and links to the priority invoice', () => {
    const state = home();
    const nodes = state.render('src/features/dashboard/components/HomeBills.tsx', {
        query: {
            data: [
                {
                    id: 'upcoming',
                    feeCategory: 'RENT',
                    amount: 1000,
                    status: 'UNPAID',
                    dueDate: '2026-12-15',
                },
                {
                    id: 'overdue',
                    feeCategory: 'RENT',
                    amount: 2000,
                    status: 'UNPAID',
                    dueDate: '2026-12-09',
                },
            ],
            isError: false,
            isPending: false,
            refetch() {},
        },
        now: Date.parse('2026-12-12T12:00:00Z'),
    });
    assert.ok(
        nodes.some(
            (node) =>
                node.type === 'View' &&
                node.props.style?.backgroundColor === tokens.DormlyColors.status.danger
        )
    );
    assert.ok(
        nodes.some(
            (node) => node.type === 'Text' && node.props.children === 'Overdue'
        )
    );
    const texts = nodes
        .filter((node) => node.type === 'Text')
        .map((node) => node.props.children);
    assert.ok(texts.includes('Total due'));
    assert.ok(texts.includes('2 unpaid invoices'));
    assert.ok(texts.includes('1 overdue'));
    assert.ok(texts.includes(`Due ${new Date('2026-12-09').toLocaleDateString()}`));
    const invoice = nodes.find(
        (node) => node.props.accessibilityLabel === 'View Rent invoice'
    );
    assert.ok(invoice);
    invoice.props.onPress();
    assert.equal(state.calls[0].params.id, 'overdue');
    const allInvoices = nodes.find(
        (node) => node.props.accessibilityLabel === 'View all invoices'
    );
    assert.ok(allInvoices);
    allInvoices.props.onPress();
    assert.equal(state.calls[1], '/student/services/invoices');
});
