const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
    path = require('node:path'),
    vm = require('node:vm'),
    ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
const nodes = (node) =>
    React.isValidElement(node)
        ? [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
const text = (node) => {
    if (typeof node === 'string' || typeof node === 'number')
        return String(node);
    if (!React.isValidElement(node)) return '';
    if (
        ['HistoryEventItem', 'ReopenReviewItem', 'SemanticBadge'].includes(
            node.type?.name
        )
    )
        return text(node.type(node.props));
    return React.Children.toArray(node.props.children).map(text).join('');
};

function harness() {
    const states = new Map(),
        cache = new Map();
    let current, cursor;
    const h = {
        focused: true,
        dismissals: 0,
        infiniteOptions: null,
        reopenOptions: null,
        mutation: null,
        sent: [],
        mutations: 0,
        refetches: [],
        pages: [{ content: [], number: 0, last: true }],
        historyFlags: {},
        reopenFlags: {},
        more: 0,
        ticket: {
            id: 'ticket',
            code: 'TKT001',
            title: 'Broken light',
            status: 'OPEN',
            category: 'MAINTENANCE',
            description: 'The light keeps blinking.',
            comments: [],
            attachments: [],
            allowedActions: ['COMMENT'],
        },
        pickResult: {
            canceled: false,
            assets: [
                {
                    uri: 'file:///evidence.png',
                    name: 'evidence.png',
                    size: 128,
                    mimeType: 'image/png',
                },
            ],
        },
    };
    const mocks = {
        '@/features/incidents/components/LinkedIncidentButton': { __esModule: true, default: 'IncidentLink' },
        react: {
            ...React,
            useState(initial) {
                const slots = states.get(current),
                    i = cursor++;
                if (!(i in slots))
                    slots[i] =
                        typeof initial === 'function' ? initial() : initial;
                return [
                    slots[i],
                    (next) => {
                        slots[i] =
                            typeof next === 'function' ? next(slots[i]) : next;
                    },
                ];
            },
        },
        'react-native': {
            useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
            ...Object.fromEntries([
                'View',
                'Text',
                'TouchableOpacity',
                'ActivityIndicator',
                'RefreshControl',
                'Switch',
            ].map((name) => [name, name])),
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/components/ui/ActionButton': { __esModule: true, default: 'Action', LabeledButton: 'TouchableOpacity', ButtonLabel: 'Text' },
        '@/components/forms/FormField': { __esModule: true, default: 'Field' },
        '@/features/tickets/components/TicketFiles': {
            __esModule: true,
            default: 'Files',
        },
        '@/features/tickets/components/TicketWorkEditor': {
            __esModule: true,
            default: 'Actions',
        },
        '@/components/layout/header/HeaderChrome': { __esModule: true, default: 'Chrome' },
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': { HeaderScrollView: 'Body' },
        '@/components/layout/header/AdminHeader': { __esModule: true, default: 'Header' },
        '@/features/tickets/student-tickets.utils': {
            ticketTime: (value) => value,
            ticketLabel: (value) => value,
        },
        '@/features/tickets/ticket-workflow.utils': {
            allowsTicket: (ticket, action) =>
                ticket.allowedActions?.includes(action) === true,
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'manager' } }),
        },
        '@/features/tickets/operator-ticket.api': {
            getAdminTicketDetail() {},
            addAdminTicketComment: async (...args) => {
                h.sent.push(args);
            },
        },
        '@/features/tickets/ticket-workflow.api': {
            getTicketHistory() {},
            getTicketReopens() {},
        },
        'expo-document-picker': { getDocumentAsync: async () => h.pickResult },
        'expo-router': {
            useIsFocused: () => h.focused,
            useLocalSearchParams: () => ({ id: 'ticket' }),
            useRouter: () => ({ back() {} }),
        },
        'sonner-native': { toast: { success() {}, error() {} } },
        '@tanstack/react-query': {
            useQuery(options) {
                if (options.queryKey[0] === 'admin-ticket')
                    return {
                        data: h.ticket,
                        isLoading: false,
                        isError: false,
                        isRefetching: false,
                        refetch: async () => {
                            h.refetches.push('ticket');
                        },
                    };
                h.reopenOptions = options;
                return {
                    data: [],
                    isPending: false,
                    refetch: () => h.refetches.push('reopens'),
                    ...h.reopenFlags,
                };
            },
            useInfiniteQuery(options) {
                h.infiniteOptions = options;
                return {
                    data: { pages: h.pages },
                    isPending: false,
                    refetch: () => h.refetches.push('history'),
                    fetchNextPage: () => h.more++,
                    ...h.historyFlags,
                };
            },
            useMutation(options) {
                h.mutation = options;
                return { isPending: false, mutate: () => h.mutations++ };
            },
            useQueryClient: () => ({ invalidateQueries: async () => {} }),
        },
    };
    mocks['react-native'].Keyboard = { dismiss: () => h.dismissals++ };
    h.load = (file) => {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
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
                const queryModule = loadQueryKeyModule(name);
                if (queryModule) return queryModule;
                if (name in mocks) return mocks[name];
                if (name === 'react/jsx-runtime') return require(name);
                const target = name.startsWith('@/')
                    ? path.resolve('src', name.slice(2))
                    : path.resolve(path.dirname(file), name);
                const resolved = ['.ts', '.tsx']
                    .map((ext) => target + ext)
                    .find(fs.existsSync);
                assert.ok(resolved, name);
                return h.load(resolved);
            },
        });
        return module.exports;
    };
    h.render = (fn, props = {}) => {
        current = fn;
        cursor = 0;
        if (!states.has(fn)) states.set(fn, []);
        return fn(props);
    };
    return h;
}

test('accordion starts collapsed, exposes expanded state and retains draft children when hidden', () => {
    const h = harness(),
        { DetailAccordion } = h.load(
            'src/features/tickets/components/TicketDetailSections.tsx'
        );
    const field = React.createElement('Draft', {
            value: 'A comment being written',
        }),
        props = {
            title: 'Comments (6)',
            icon: 'chatbubble-outline',
            children: field,
        };
    let tree = h.render(DetailAccordion, props);
    const button = () =>
        nodes(tree).find((n) => n.props.accessibilityRole === 'button');
    assert.equal(button().props.accessibilityState.expanded, false);
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.type === 'Draft' &&
                n.props.value === 'A comment being written'
        )
    );
    button().props.onPress();
    tree = h.render(DetailAccordion, props);
    assert.equal(button().props.accessibilityState.expanded, true);
    button().props.onPress();
    tree = h.render(DetailAccordion, props);
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.type === 'Draft' &&
                n.props.value === 'A comment being written'
        )
    );
    assert.equal(field.props.value, 'A comment being written');
    assert.equal(
        h.dismissals,
        1,
        'collapsing an edited section dismisses the keyboard without clearing its draft'
    );
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.props.importantForAccessibility === 'no-hide-descendants' &&
                n.props.pointerEvents === 'none'
        )
    );
});

test('history compact wrapper preserves lazy focus gating, retry, pagination and reporter visibility', () => {
    const h = harness(),
        History = h.load(
            'src/features/tickets/components/TicketHistory.tsx'
        ).default;
    let tree = h.render(History, { id: 'ticket', presentation: 'compact' });
    assert.equal(h.infiniteOptions.enabled, false);
    assert.equal(h.reopenOptions.enabled, false);
    tree.props.onExpandedChange(true);
    h.pages = [
        {
            content: [
                {
                    id: 'public',
                    type: 'PUBLIC_EVENT',
                    visibility: 'PUBLIC',
                    note: 'Public note',
                },
                {
                    id: 'private',
                    type: 'PRIVATE_EVENT',
                    visibility: 'INTERNAL',
                    note: 'Private note',
                },
            ],
        },
    ];
    h.historyFlags = { hasNextPage: true, isError: true };
    tree = h.render(History, {
        id: 'ticket',
        reporter: true,
        presentation: 'compact',
    });
    assert.equal(h.infiniteOptions.enabled, true);
    assert.equal(h.reopenOptions.enabled, true);
    assert.ok(text(tree).includes('Public note'));
    assert.ok(!text(tree).includes('Private note'));
    nodes(tree)
        .find(
            (n) =>
                n.type === 'TouchableOpacity' &&
                text(n).includes('Tap to retry')
        )
        .props.onPress();
    assert.deepEqual(h.refetches, ['history', 'reopens']);
    nodes(tree)
        .find(
            (n) =>
                n.type === 'TouchableOpacity' && text(n) === 'Load more history'
        )
        .props.onPress();
    assert.equal(h.more, 1);
    h.focused = false;
    h.render(History, { id: 'ticket', presentation: 'compact' });
    assert.equal(h.infiniteOptions.enabled, false);
    h.focused = true;
    tree.props.onExpandedChange(false);
    h.render(History, { id: 'ticket', presentation: 'compact' });
    assert.equal(h.reopenOptions.enabled, false);
    const legacy = h.render(History, { id: 'ticket', reporter: true });
    assert.equal(legacy.type, 'View');
    assert.ok(text(legacy).includes('View ticket history'));
});

test('description/reason text blocks keep the complete selectable text and do not clamp long content', () => {
    const h = harness(),
        { DetailTextBlock } = h.load(
            'src/features/tickets/components/TicketDetailSections.tsx'
        );
    const full = 'A detailed resident reason. '.repeat(100);
    const tree = h.render(DetailTextBlock, {
        title: 'Resident reason',
        icon: 'chatbubble-outline',
        text: full,
    });
    const body = nodes(tree).find((n) => n.props.selectable);
    assert.equal(body.props.children, full);
    assert.equal(body.props.numberOfLines, undefined);
});

test('comment composer preserves attachments/visibility/send callbacks, read-only permission and pending draft protection', () => {
    const h = harness(),
        Thread = h.load(
            'src/features/tickets/components/TicketCommentThread.tsx'
        ).default;
    const calls = [],
        attachments = [
            { id: 'evidence', originalFilename: 'proof.png', sizeBytes: 128 },
        ];
    const props = {
        comments: [
            {
                id: 'one',
                authorName: 'Nguyễn Văn An',
                body: 'Full internal response',
                internal: true,
                attachments,
            },
        ],
        value: 'Draft body',
        internal: true,
        files: [{ uri: 'file:///draft', name: 'draft.png' }],
        canComment: true,
        pending: false,
        onChanged: () => calls.push('changed'),
        onChange: (value) => calls.push(value),
        onInternalChange: (value) => calls.push(value),
        onRemoveFile: (index) => calls.push(index),
        onPickFiles: () => calls.push('pick'),
        onSubmit: () => calls.push('send'),
    };
    let tree = h.render(Thread, props);
    assert.ok(text(tree).includes('Full internal response'));
    assert.equal(
        nodes(tree).find((n) => n.type === 'Files').props.files,
        attachments
    );
    nodes(tree)
        .find((n) => n.type === 'Field')
        .props.onChangeText('Edited');
    nodes(tree)
        .find((n) => n.props.accessibilityRole === 'switch')
        .props.onValueChange(false);
    nodes(tree)
        .find((n) => n.props.accessibilityLabel === 'Remove draft.png')
        .props.onPress();
    nodes(tree)
        .find((n) => n.props.accessibilityLabel?.startsWith('Attach images'))
        .props.onPress();
    nodes(tree)
        .find((n) => n.props.label === 'Send')
        .props.onPress();
    assert.deepEqual(calls, ['Edited', false, 0, 'pick', 'send']);
    tree = h.render(Thread, { ...props, internal: false });
    assert.equal(
        nodes(tree).find((n) => n.type === 'Switch').props.value,
        false
    );
    tree = h.render(Thread, { ...props, pending: true });
    assert.equal(
        nodes(tree).find((n) => n.type === 'Field').props.editable,
        false
    );
    assert.equal(
        nodes(tree).find((n) => n.props.label === 'Send').props.disabled,
        true
    );
    tree = h.render(Thread, { ...props, value: '  ' });
    assert.equal(
        nodes(tree).find((n) => n.props.label === 'Send').props.disabled,
        true
    );
    tree = h.render(Thread, { ...props, canComment: false });
    assert.ok(!nodes(tree).some((n) => n.type === 'Field'));
    assert.ok(!nodes(tree).some((n) => n.props.label === 'Send'));
});

test('manager route orders description before actions and retains actual comment mutation/file guards and draft state', async () => {
    const h = harness(),
        Detail = h.load('src/features/tickets/screens/OperatorTicketDetailScreen.tsx').default;
    h.ticket.createdAt = '2026-11-28T07:08:00';
    h.ticket.resolutionDueAt = '2026-12-01T14:08:00';
    h.ticket.priority = 'MEDIUM';
    let tree = h.render(Detail);
    const summary = nodes(tree).find((node) => node.type?.name === 'TicketDetailSummary');
    const summaryNodes = nodes(h.render(summary.type, summary.props));
    const priority = summaryNodes.find((node) => node.props.domain === 'ticketPriority');
    assert.equal(priority.props.value, 'MEDIUM');
    const facts = summaryNodes
        .filter((node) => node.type?.name === 'SummaryFact')
        .map((node) => node.props.value);
    assert.ok(facts.includes('Nov 28, 2026 · 7:08 AM'));
    assert.ok(facts.includes('Dec 1, 2026 · 2:08 PM'));
    const studentTicket = { ...h.ticket, assignees: [{ id: 'admin', fullName: 'Admin' }] };
    const studentSummary = text(h.render(summary.type, { ticket: studentTicket, student: true }));
    assert.match(studentSummary, /Assigned to: Admin/);
    assert.match(studentSummary, /TKT001 · MAINTENANCE/);
    assert.doesNotMatch(studentSummary, /Category:/);
    assert.doesNotMatch(text(h.render(summary.type, { ticket: studentTicket })), /Assigned to:/);
    const body = nodes(tree).find((n) => n.type === 'Body');
    const order = React.Children.toArray(body.props.children);
    assert.ok(
        order.findIndex((n) => n.props.title === 'Description') <
            order.findIndex((n) => n.type === 'Actions')
    );
    const thread = () =>
        nodes(tree).find((n) => n.type?.name === 'TicketCommentThread');
    thread().props.onChange('  Resident-visible response.  ');
    thread().props.onInternalChange(false);
    tree = h.render(Detail);
    thread().props.onPickFiles();
    await new Promise((resolve) => setImmediate(resolve));
    tree = h.render(Detail);
    assert.equal(thread().props.files.length, 1);
    await h.mutation.mutationFn();
    assert.equal(h.sent[0][0], 'ticket');
    assert.equal(h.sent[0][1], 'Resident-visible response.');
    assert.equal(h.sent[0][2], false);
    assert.equal(h.sent[0][3].length, 1);
    thread().props.onRemoveFile(0);
    tree = h.render(Detail);
    assert.equal(thread().props.files.length, 0);
    assert.equal(thread().props.value, '  Resident-visible response.  ');
    thread().props.onSubmit();
    assert.equal(h.mutations, 1);
    h.ticket.allowedActions = [];
    tree = h.render(Detail);
    assert.equal(thread().props.canComment, false);
    assert.throws(h.mutation.mutationFn, /unavailable/);
    assert.equal(h.sent.length, 1);
});
