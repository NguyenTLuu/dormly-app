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
        if (name === 'react/jsx-runtime') return require(name);
        assert.ok(name in mocks, `Unexpected import: ${name}`);
        return mocks[name];
    });
    return exports;
}

const labels = load('src/utils/transfer-review.ts', {});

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
    const api = load('src/api/managerRequestsApi.ts', {
        './axiosClient': {
            axiosClient: {
                patch: (...args) => http('PATCH', ...args),
                post: (...args) => http('POST', ...args),
            },
        },
        './adminApi': {},
    });
    const detail = { data: current, isError: false };
    const Screen = load(
        'src/components/manager-requests/TransferReviewScreen.tsx',
        {
            '@/api/managerRequestsApi': api,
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
            '@/hooks/useRoomManagement': {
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
            '@/utils/room-management': {
                activeAssignment: () => false,
                isRoom: () => true,
                nodePath: (node) => node.name,
                roomAllowsAssignment: () => true,
            },
            '@/utils/transfer-review': labels,
            '@/constants/theme': {
                DormlyTypography: {},
                DormlyColors: {
                    text: {},
                    border: {},
                    action: {},
                    selection: {},
                    status: {},
                },
            },
            '@/components/manager-management/managementError': {
                accessError: () => undefined,
                managementError: (_, fallback) => fallback,
            },
            '@/components/manager-management/ManagementFormControls': {
                ManagementConfirm: 'ManagementConfirm',
                ManagementQueryState: 'ManagementQueryState',
            },
            './TransferReviewPresentation': Object.fromEntries(
                [
                    'DestinationRooms',
                    'ReviewActions',
                    'ReviewCard',
                    'ReviewFact',
                    'ReviewHeading',
                ].map((name) => [name, name])
            ),
            '@/components/manager-dashboard': {
                ManagerHeader: 'ManagerHeader',
            },
            '@/components/ticket-workflow/TicketDetailSections': {
                DetailTextBlock: 'DetailTextBlock',
            },
            ...Object.fromEntries(
                [
                    'ActionButton',
                    'DomainStatusBadge',
                    'FormField',
                    'HeaderChrome',
                    'HeaderScrollView',
                    'ScrollHeaderScope',
                ].map((name) => [
                    `@/components/${name}`,
                    { __esModule: true, default: name },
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
