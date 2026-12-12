const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const React = require('react');
const ts = require('typescript');
const inboxUtils = require('../src/features/notifications/app-notifications.utils.ts');

const notice = (id, extra = {}) => ({
    id,
    type: 'GENERAL',
    title: 'Room notice',
    message: 'Inspect tomorrow',
    createdAt: '2026-12-02T07:15:30.123456Z',
    ...extra,
});
const incident = notice('incident:opaque', {
    type: 'INCIDENT',
    incidentId: 'i',
    incidentCode: 'INC-1',
    readAt: null,
});

function load(file, mocks) {
    const exports = {};
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
        },
    });
    new Function('exports', 'require', outputText)(exports, (name) => {
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name === 'react/jsx-runtime') return require(name);
        assert.ok(name in mocks, `Unexpected import: ${name}`);
        return mocks[name];
    });
    return exports;
}

test('personal inbox adapter uses the account endpoints, handles unknown types and sends opaque notice IDs unchanged', async () => {
    const calls = [];
    const api = load('src/features/notifications/personal-notification.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url, config) {
                    calls.push(['get', url, config]);
                    return {
                        data: {
                            result: url.endsWith('unread-count')
                                ? { count: 12 }
                                : {
                                      content: [
                                          notice('general'),
                                          incident,
                                          notice('future', {
                                              type: 'UNKNOWN',
                                              title: null,
                                              message: null,
                                          }),
                                      ],
                                      number: 2,
                                      last: true,
                                  },
                        },
                    };
                },
                async post(...args) {
                    calls.push(['post', ...args]);
                    return {
                        data: {
                            result: {
                                ...incident,
                                id: 'incident:/opaque',
                                readAt: incident.createdAt,
                            },
                        },
                    };
                },
            },
        },
        '@/features/notifications/app-notifications.utils': inboxUtils,
    });
    const page = await api.getMyNotifications(2);
    assert.deepEqual(calls[0].slice(0, 2), [
        'get',
        '/api/users/me/notifications',
    ]);
    assert.deepEqual(calls[0][2].params, { page: 2, size: 20 });
    assert.equal(page.number, 2);
    assert.equal(page.last, true);
    assert.equal(page.items[1].incident.readAt, null);
    assert.equal(page.items[2].title, 'Notification');
    assert.equal(page.items[2].incident, undefined);
    assert.equal(await api.getMyIncidentUnreadCount(), 12);
    assert.equal(
        (await api.markMyIncidentNoticeRead('incident:/opaque')).incident
            .readAt,
        incident.createdAt
    );
    assert.deepEqual(calls[2], [
        'post',
        '/api/users/me/notifications/incident%3A%2Fopaque/read',
    ]);
    await assert.rejects(
        api.markMyIncidentNoticeRead('another notice'),
        /did not confirm/
    );
});

test('local flags apply only to general messages and loaded incidents are not added to the server count twice', () => {
    const items = [
        notice('general'),
        notice('local-read'),
        incident,
        notice('incident-2', { type: 'INCIDENT', readAt: incident.createdAt }),
    ].map(inboxUtils.parsePersonalInboxItem);
    const local = ['local-read', incident.id];
    assert.deepEqual(inboxUtils.summarizeInboxRead(items, local, true, 12), {
        readIds: ['local-read', 'incident-2'],
        loadedUnread: 2,
        unread: 13,
    });
    assert.equal(inboxUtils.summarizeInboxRead(items, local, true).unread, 2);
    assert.equal(
        inboxUtils.summarizeInboxRead(items, [], false, 12).unread,
        12
    );
});

function providerHarness(roles, userId = 'account-1') {
    const calls = [];
    const historyOptions = [];
    const countOptions = [];
    const effects = [];
    const states = [];
    const sockets = [];
    let accessToken = 'initial-token';
    let socketOptions;
    let subscription;
    let onAppState;
    let slot = 0;
    let pages = {
        pages: [
            {
                items: [notice('general'), incident].map(
                    inboxUtils.parsePersonalInboxItem
                ),
            },
        ],
    };
    const adapter = {
        getMyNotifications: (page) => {
            calls.push(['my', page]);
            return { items: [] };
        },
        getMyIncidentUnreadCount: () => 12,
        async markMyIncidentNoticeRead(id) {
            calls.push(['server-read', id]);
            return inboxUtils.parsePersonalInboxItem({
                ...incident,
                readAt: incident.createdAt,
            });
        },
    };
    const refetchHistory = () => calls.push('refresh history');
    const refetchCount = () => calls.push('refresh count');
    const api = load('src/providers/AppNotificationsProvider.tsx', {
        '@/features/notifications/notification.api': {
            getNotificationLogs: (filters) => {
                calls.push(['logs', filters]);
                return { content: [], number: 0, last: true };
            },
        },
        '@/features/notifications/personal-notification.api': adapter,
        '@/services/api/axiosClient': {
            axiosClient: { defaults: { baseURL: 'https://example.com' } },
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { userId, email: 'student@example.com', accessToken },
                hasRole: (...expected) =>
                    expected.some((role) => roles.includes(role)),
            }),
        },
        '@/features/notifications/notification-read.storage': {
            loadNotificationReads: async () => [],
            saveNotificationReads: async (...args) => {
                calls.push(['local-read', ...args]);
            },
        },
        '@/features/notifications/app-notifications.utils': inboxUtils,
        '@stomp/stompjs': {
            Client: class {
                constructor(options) {
                    socketOptions = options;
                    sockets.push(this);
                    this.options = options;
                }
                subscribe(_, callback) {
                    subscription = callback;
                }
                activate() {}
                deactivate() { this.deactivated = true; }
            },
        },
        '@tanstack/react-query': {
            useInfiniteQuery(options) {
                historyOptions.push(options);
                return { data: pages, refetch: refetchHistory };
            },
            useQuery(options) {
                countOptions.push(options);
                return {
                    data: options.enabled ? 12 : undefined,
                    refetch: refetchCount,
                };
            },
            useQueryClient: () => ({
                async cancelQueries() {},
                async invalidateQueries({ queryKey }) {
                    calls.push(['invalidate', queryKey]);
                },
                setQueryData(key, update) {
                    pages = update(pages);
                },
            }),
        },
        react: {
            createContext: React.createContext,
            useCallback: (fn) => fn,
            useMemo: (fn) => fn(),
            useEffect: (fn) => effects.push(fn),
            useRef(initial) {
                const i = slot++;
                return (states[i] ??= { current: initial });
            },
            useState(initial) {
                const i = slot++;
                if (!(i in states)) states[i] = initial;
                return [
                    states[i],
                    (value) => {
                        states[i] =
                            typeof value === 'function'
                                ? value(states[i])
                                : value;
                    },
                ];
            },
        },
        'react-native': {
            AppState: {
                currentState: 'active',
                addEventListener(_, fn) {
                    onAppState = fn;
                    return { remove() {} };
                },
            },
            Platform: { OS: 'android' },
        },
        'sonner-native': {
            toast: { error: (message) => calls.push(['toast', message]) },
        },
    });
    let shell = api.AppNotificationsProvider({});
    const render = () => {
        slot = 0;
        return shell.type(shell.props).props.value;
    };
    return {
        shell,
        render,
        calls,
        effects,
        historyOptions,
        countOptions,
        sockets,
        refreshToken(token) {
            accessToken = token;
            shell = api.AppNotificationsProvider({});
            render();
        },
        fireSocket() {
            socketOptions.onConnect();
            subscription({
                body: JSON.stringify({
                    eventId: 'different-channel-id',
                    channel: 'WEBSOCKET',
                    message: 'Live notification',
                    createdAt: incident.createdAt,
                }),
            });
        },
        fireAppState: (state) => onAppState(state),
    };
}

test('STOMP reconnect uses the refreshed session token and closes the old connection', async () => {
    const h = providerHarness(['USER']);
    h.render();
    const dispose = h.effects.at(-1)();
    const [original] = h.sockets;
    await original.options.beforeConnect();
    assert.equal(original.connectHeaders.Authorization, 'Bearer initial-token');

    dispose();
    h.refreshToken('fresh-token');
    const disposeFresh = h.effects.at(-1)();
    const [, refreshed] = h.sockets;
    await refreshed.options.beforeConnect();
    assert.equal(original.deactivated, true);
    assert.equal(refreshed.connectHeaders.Authorization, 'Bearer fresh-token');
    disposeFresh();
});

test('Student history and unread count use the self scope, and WebSocket only refreshes the canonical history', async () => {
    const h = providerHarness(['USER']);
    h.render();
    const [history] = h.historyOptions;
    const [count] = h.countOptions;
    await history.queryFn({ pageParam: 2 });
    assert.deepEqual(h.calls, [['my', 2]]);
    assert.deepEqual(history.queryKey, [
        'personal-notifications',
        'account-1',
        'student',
    ]);
    assert.equal(history.refetchInterval, 60_000);
    assert.equal(count.refetchInterval, 60_000);
    for (const effect of h.effects) effect();
    await new Promise(setImmediate);
    h.fireSocket();
    assert.deepEqual(
        h.render().items.map((item) => item.id),
        ['general', incident.id]
    );
    h.fireAppState('background');
    h.render();
    assert.equal(h.countOptions.at(-1).refetchInterval, false);
    const refreshes = h.calls.filter((call) => call === 'refresh count').length;
    h.fireAppState('active');
    assert.equal(
        h.calls.filter((call) => call === 'refresh count').length,
        refreshes + 1
    );
});

test('Student marks incidents on the server once and keeps general read IDs local', async () => {
    const h = providerHarness(['USER']);
    h.render();
    for (const effect of h.effects) effect();
    await new Promise(setImmediate);
    const inbox = h.render();
    inbox.markRead([incident.id, 'general', 'not-loaded']);
    inbox.markRead([incident.id]);
    await new Promise(setImmediate);
    assert.deepEqual(
        h.calls.filter((call) => call[0] === 'server-read'),
        [['server-read', incident.id]]
    );
    assert.deepEqual(
        h.calls.filter((call) => call[0] === 'local-read'),
        [['local-read', 'account-1', ['general']]]
    );
    assert.ok(h.render().readIds.includes(incident.id));
    assert.ok(
        h.calls.some(
            (call) =>
                call[0] === 'invalidate' &&
                call[1][0] === 'personal-incident-unread'
        )
    );
});

test('Staff personal history keeps the email-filtered logs, with no student polling', async () => {
    const h = providerHarness(['STAFF']);
    h.render();
    await h.historyOptions[0].queryFn({ pageParam: 0 });
    assert.deepEqual(h.calls, [
        ['logs', { recipient: 'student@example.com', channel: 'WEBSOCKET' }],
    ]);
    assert.equal(h.countOptions[0].enabled, false);
    assert.equal(h.countOptions[0].refetchInterval, false);
});

test('account changes use different cache and provider keys, and a Manager-only account makes no inbox calls', () => {
    const first = providerHarness(['USER']);
    const second = providerHarness(['USER'], 'account-2');
    first.render();
    second.render();
    assert.notEqual(first.shell.key, second.shell.key);
    assert.notDeepEqual(
        first.historyOptions[0].queryKey,
        second.historyOptions[0].queryKey
    );
    assert.notDeepEqual(
        first.countOptions[0].queryKey,
        second.countOptions[0].queryKey
    );
    const manager = providerHarness(['MANAGER']);
    assert.deepEqual(manager.shell.props.value.items, []);
    assert.equal(manager.historyOptions.length, 0);
});
