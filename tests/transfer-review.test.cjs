const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const React = require('react');
const ts = require('typescript');

function load(file, mocks) {
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            target: ts.ScriptTarget.ES2022,
        },
    });
    const exports = {};
    new Function('exports', 'require', outputText)(exports, (name) => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name === 'react/jsx-runtime') return require(name);
        if (name === '@/features/transfers/hooks/useTransferReviewMutation')
            return load('src/features/transfers/hooks/useTransferReviewMutation.ts', mocks);
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        assert.ok(name in mocks, `Unexpected import: ${name}`);
        return mocks[name];
    });
    return exports;
}

const labels = load('src/features/transfers/transfer-review.utils.ts', {});

test('Student transfer detail shows the review outcome and links to the current room', () => {
    const actions = [];
    const transfer = {
        id: 'transfer-1', status: 'APPROVED', executionStatus: 'FAILED',
        reason: 'Need quiet room', reviewNote: 'Approved',
        fromRoomId: 'old', toRoomId: 'new', failureReason: 'Room became unavailable',
    };
    const stay = require('../src/features/room-assignments/student-stay.utils.ts');
    const Screen = load('src/features/transfers/screens/StudentTransferDetailScreen.tsx', {
        '@/components/ui/ActionButton': { LabeledButton: 'LabeledButton' },
        '@/components/data-display/DomainStatusBadge': { default: 'Badge' },
        '@/features/transfers/transfer.api': {},
        '@/features/room-assignments/student-stay.api': {},
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'student' } }) },
        '@/components/feedback/FeatureInfo': { default: 'FeatureInfo' },
        '@/features/account/components/ServicePage': { default: 'ServicePage', ServiceState: 'ServiceState' },
        '@/features/account/hooks/useStudentServiceQuery': {
            useStudentServiceQuery: (key) => ({ data: key.includes('transfer-1') ? transfer : [
                { id: 'old', name: 'Room 101' }, { id: 'new', name: 'Room 202' },
            ] }),
        },
        '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
        '@/features/room-assignments/student-stay.utils': stay,
        '@/features/transfers/transfer-review.utils': labels,
        '@/features/transfers/components/TransferReviewPresentation': {
            ReviewCard: 'ReviewCard', ReviewFact: 'ReviewFact', ReviewHeading: 'ReviewHeading',
        },
        '@/theme/theme': { DormlyTypography: {} },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'expo-router': { useLocalSearchParams: () => ({ id: transfer.id }), useRouter: () => ({ push: (path) => actions.push(path) }) },
        'react-native': { Text: 'Text', View: 'View' },
    }).default;

    const nodes = [];
    function visit(node) {
        if (!React.isValidElement(node)) return;
        nodes.push(node);
        React.Children.forEach(node.props.children, visit);
    }
    visit(Screen());
    assert.ok(nodes.some(({ type, props }) => type === 'ReviewHeading' && props.title === 'Review outcome'));
    assert.ok(nodes.some(({ type, props }) => type === 'ReviewFact' && props.label === 'Destination' && props.value === 'Room 202'));
    assert.ok(nodes.some(({ type, props }) => typeof type === 'function' && props.children === transfer.failureReason));
    const button = nodes.find(({ type }) => type === 'LabeledButton').props;
    assert.equal(button.colorStyle, 'primary');
    assert.equal(button.colorFamily, 'blue');
    assert.equal(button.size, 'form');
    assert.equal(button.layoutClassName, 'self-end');
    visit(button.children({ label: () => null, icon: (render) => render('white') }));
    assert.ok(nodes.some(({ type, props }) => type === 'Icon' && props.name === 'arrow-forward-outline'));
    button.onPress();
    assert.deepEqual(actions, ['/student/room']);
});

test('Requests and transfer route entries keep the existing destinations', () => {
    const routes = {
        'src/app/operations/(tabs)/requests.tsx': '@/features/requests/screens/RequestsScreen',
        'src/app/manager-details/transfer/[id].tsx': '@/features/transfers/screens/TransferReviewScreen',
        'src/app/student-request-details/transfer.tsx': '@/features/transfers/screens/StudentTransferRequestScreen',
        'src/app/student-request-details/transfers/index.tsx': '@/features/transfers/screens/MyTransfersScreen',
        'src/app/student-request-details/transfers/[id].tsx': '@/features/transfers/screens/StudentTransferDetailScreen',
    };
    for (const [route, target] of Object.entries(routes)) {
        const Screen = () => null;
        assert.ok(fs.existsSync(`src/${target.slice(2)}.tsx`), target);
        assert.equal(load(route, { [target]: { __esModule: true, default: Screen } }).default, Screen, route);
    }
});

test('Student transfer creation posts the reason to the existing endpoint', async () => {
    const calls = [];
    const api = load('src/features/transfers/transfer.api.ts', {
        '@/services/api/axiosClient': { axiosClient: { post: async (...args) => calls.push(args) } },
    });
    await api.createTransferRequestApi({ reason: 'Room access needs' });
    assert.deepEqual(calls, [['/api/transfer-request', { reason: 'Room access needs' }]]);
});

function elements(node) {
    if (Array.isArray(node)) return node.flatMap(elements);
    if (!React.isValidElement(node)) return [];
    return [node, ...elements(node.props.children)];
}

function screenHarness() {
    const calls = [];
    const events = [];
    const state = [];
    let current = {
        id: 't',
        userId: 'resident',
        status: 'PENDING',
        fromRoomId: 'origin',
        reason: 'Request',
    };
    let response = current;
    let failure;
    let flush;
    let index = 0;
    const sending = { current: false };
    const http = async (method, url, body) => {
        calls.push({ method, url, body });
        if (failure) throw failure;
        return { data: { result: response } };
    };
    const api = load('src/features/transfers/manager-transfer.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                patch: (...args) => http('PATCH', ...args),
                post: (...args) => http('POST', ...args),
            },
        },
    });
    const detail = { data: current, isError: false };
    const Screen = load(
        'src/features/transfers/screens/TransferReviewScreen.tsx',
        {
            '@/features/transfers/manager-transfer.api': api,
            '@/providers/AuthProvider': {
                useAuth: () => ({ session: { userId: 'transfer-operator', roles: ['STAFF'] } }),
            },
            axios: { isAxiosError: (error) => Boolean(error.response) },
            react: {
                useRef: () => sending,
                useState(initial) {
                    const slot = index++;
                    if (!(slot in state)) state[slot] = initial;
                    return [
                        state[slot],
                        (value) => {
                            state[slot] = value;
                        },
                    ];
                },
            },
            '@tanstack/react-query': {
                useQuery: () => detail,
                useQueryClient: () => ({
                    setQueryData: (_, result) => {
                        current = result;
                    },
                    invalidateQueries: (options) =>
                        Promise.resolve(events.push(options)),
                }),
                useMutation: (options) => ({
                    isPending: false,
                    mutate(command) {
                        flush = options
                            .mutationFn(command)
                            .then(options.onSuccess, options.onError)
                            .finally(options.onSettled);
                    },
                }),
            },
            'expo-router': {
                useRouter: () => ({}),
                useLocalSearchParams: () => ({ id: 't' }),
            },
            'react-native': {
                RefreshControl: 'RefreshControl',
                Text: 'Text',
                View: 'View',
            },
            '@expo/vector-icons': { Ionicons: 'Ionicons' },
            'sonner-native': {
                toast: Object.fromEntries(
                    ['success', 'error', 'info'].map((type) => [
                        type,
                        (msg) => events.push({ type, msg }),
                    ])
                ),
            },
            '@/features/rooms/hooks/useRoomManagement': {
                useRoomManagement: () => ({
                    data: {
                        users: [{ id: 'resident', isActive: true }],
                        assignments: [],
                        nodes: ['origin', 'target', 'replacement'].map(
                            (id) => ({ id, name: id })
                        ),
                    },
                }),
                useRefreshRoomManagement: () => () =>
                    Promise.resolve(events.push('rooms refreshed')),
            },
            '@/features/rooms/room-management.utils': {
                activeAssignment: () => false,
                isRoom: () => true,
                nodePath: (node) => node.name,
                roomAllowsAssignment: () => true,
            },
            '@/features/transfers/transfer-review.utils': labels,
            '@/theme/theme': {
                DormlyTypography: {},
                DormlyColors: {
                    text: {},
                    border: {},
                    action: {},
                    selection: {},
                    status: {},
                },
            },
            '@/features/rooms/components/managementError': {
                accessError: () => undefined,
                managementError: (_, fallback) => fallback,
            },
            '@/components/forms/ManagementFormControls': {
                ManagementConfirm: 'ManagementConfirm',
                ManagementQueryState: 'ManagementQueryState',
            },
            '@/features/transfers/components/TransferReviewPresentation': Object.fromEntries(
                [
                    'DestinationRooms',
                    'ReviewActions',
                    'ReviewCard',
                    'ReviewFact',
                    'ReviewHeading',
                ].map((name) => [name, name])
            ),
            '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'ManagerHeader' },
            '@/features/tickets/components/TicketDetailSections': {
                DetailTextBlock: 'DetailTextBlock',
            },
            ...Object.fromEntries(
                [
                    'ui/ActionButton',
                    'data-display/DomainStatusBadge',
                    'forms/FormField',
                    'layout/header/HeaderChrome',
                    'layout/header/HeaderScrollView',
                    'layout/header/ScrollHeaderScope',
                ].map((path) => [
                    `@/components/${path}`,
                    { __esModule: true, default: path.split('/').at(-1) },
                ])
            ),
        }
    ).default;
    function render() {
        index = 0;
        detail.data = current;
        return elements(Screen());
    }
    function find(type, label) {
        return render().find(
            (element) =>
                element.type === type &&
                (label === undefined || element.props.label === label)
        );
    }
    return {
        render,
        calls,
        events,
        find,
        respond(data) {
            response = { ...current, ...data };
        },
        fail(error) {
            failure = error;
        },
        async commit(label) {
            const action = find('ActionButton', label);
            assert.equal(Boolean(action.props.disabled), false);
            action.props.onPress();
            const confirm = find('ManagementConfirm');
            confirm.props.onConfirm();
            confirm.props.onConfirm();
            await flush;
        },
    };
}

test('approve sends one decision command with destination, and HTTP 200 FAILED does not announce a move', async () => {
    const screen = screenHarness();
    screen.find('DestinationRooms').props.onChange('target');
    screen.respond({
        status: 'APPROVED',
        executionStatus: 'FAILED',
        toRoomId: 'target',
        failureReason: 'Room is full',
    });
    await screen.commit('Approve & move');
    assert.deepEqual(screen.calls, [
        {
            method: 'PATCH',
            url: '/api/transfer-request/t/status',
            body: { status: 'APPROVED', reviewNote: null, toRoomId: 'target' },
        },
    ]);
    assert.equal(
        screen.events.some((event) => event.type === 'success'),
        false
    );
    assert.ok(screen.events.some((event) => event.msg === 'Room is full'));
    assert.equal(
        screen.find('ReviewFact', 'Room transfer').props.value,
        'Room transfer failed'
    );
    assert.equal(
        screen.find('ActionButton', 'Retry transfer').props.disabled,
        false
    );
});

test('approve for later omits destination and execution uses the chosen room', async () => {
    const screen = screenHarness();
    screen.respond({ status: 'APPROVED', executionStatus: 'WAITING' });
    await screen.commit('Approve for later');
    assert.deepEqual(screen.calls[0].body, {
        status: 'APPROVED',
        reviewNote: null,
    });
    assert.equal(
        screen.find('ActionButton', 'Execute transfer').props.disabled,
        true
    );
    screen.find('DestinationRooms').props.onChange('replacement');
    screen.respond({ executionStatus: 'MOVED', toRoomId: 'replacement' });
    await screen.commit('Execute transfer');
    assert.deepEqual(screen.calls[1], {
        method: 'POST',
        url: '/api/transfer-request/t/execute',
        body: { toRoomId: 'replacement' },
    });
    assert.equal(screen.find('ActionButton', 'Execute transfer'), undefined);
    assert.equal(
        screen.find('ReviewFact', 'Room transfer').props.value,
        'Room transfer completed'
    );
    assert.ok(screen.events.some((event) => event.type === 'success'));
    assert.ok(screen.events.includes('rooms refreshed'));
    const predicate = screen.events.find((event) => event.predicate).predicate;
    assert.ok(
        predicate({ queryKey: ['student-service', 'r', 'stay-history'] })
    );
    assert.ok(
        predicate({ queryKey: ['student-service', 'r', 'transfer', 't'] })
    );
    assert.equal(
        predicate({ queryKey: ['student-service', 'r', 'transfer', 'other'] }),
        false
    );
});

test('retry can reuse the stored destination and a conflict refreshes the request', async () => {
    const screen = screenHarness();
    screen.respond({
        status: 'APPROVED',
        executionStatus: 'FAILED',
        toRoomId: 'target',
    });
    await screen.commit('Approve for later');
    screen.fail({ response: { status: 409 } });
    await screen.commit('Retry transfer');
    assert.deepEqual(screen.calls[1], {
        method: 'POST',
        url: '/api/transfer-request/t/execute',
        body: undefined,
    });
    assert.ok(
        screen.events.some(
            (event) => event.queryKey?.[0] === 'manager-transfer'
        )
    );
    assert.ok(
        screen.events.some((event) => event.msg?.includes('latest outcome'))
    );
    assert.equal(
        screen.events.some((event) => event.type === 'success'),
        false
    );
});

test('an approved legacy request does not claim that the resident already moved', () => {
    assert.equal(
        labels.transferExecutionLabel({ status: 'APPROVED' }),
        'Room transfer not recorded'
    );
    assert.equal(
        labels.transferExecutionLabel({ status: 'REJECTED' }),
        undefined
    );
});

test('reject still requires a note and never sends a destination', async () => {
    const screen = screenHarness();
    screen.find('DestinationRooms').props.onChange('target');
    screen.find('ActionButton', 'Reject').props.onPress();
    assert.equal(screen.find('ManagementConfirm'), undefined);
    assert.equal(screen.calls.length, 0);
    screen.find('FormField').props.onChangeText('   Rejected after review   ');
    screen.respond({ status: 'REJECTED' });
    await screen.commit('Reject');
    assert.deepEqual(screen.calls[0].body, {
        status: 'REJECTED',
        reviewNote: 'Rejected after review',
    });
});
