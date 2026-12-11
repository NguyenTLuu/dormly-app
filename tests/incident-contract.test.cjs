const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');

function load(file, mocks) {
    const exports = {};
    const code = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    new Function('exports', 'require', code)(exports, (name) => {
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        assert.ok(name in mocks, 'Unexpected import ' + name);
        return mocks[name];
    });
    return exports;
}
const dates = require('../src/features/reports/report-dates.utils.ts');
const utils = load('src/features/incidents/incidents.utils.ts', { '@/features/reports/report-dates.utils': dates });

test('Vietnam full-day windows include the selected through date and validate impossible dates', () => {
    assert.equal(dates.reportDate('2026-12-05'), '2026-12-04T17:00:00.000Z');
    assert.equal(
        dates.reportDate('2026-12-05', true),
        '2026-12-05T17:00:00.000Z'
    );
    assert.throws(() => dates.reportDate('2026-02-30'), /valid date/);
    assert.equal(
        dates.vietnamTimeInput('2026-12-05T17:00:00Z'),
        '2026-12-06T00:00'
    );
    assert.throws(
        () =>
            utils.incidentSchedule(
                '2026-12-05T23:00',
                '',
                '',
                Date.parse('2026-12-05T17:00:00Z')
            ),
        /future/
    );
    assert.equal(
        utils.incidentSchedule(
            '2026-12-06T01:00',
            '',
            '',
            Date.parse('2026-12-05T17:00:00Z')
        ).estimatedRestoreAt,
        null
    );
    assert.equal(utils.incidentStatusForAction('REOPEN'), 'IN_PROGRESS');
    assert.equal(utils.incidentStatusForAction('CANCEL'), 'CANCELLED');
});

test('partial metadata updates preserve the current version and do not reassign an unchanged contact', () => {
    const detail = {
        version: 3,
        title: 'Water supply failure',
        severity: 'HIGH',
        owner: { id: 'previous' },
    };
    assert.deepEqual(
        utils.incidentDetailPatch(detail, {
            title: detail.title,
            severity: 'MEDIUM',
            ownerId: 'previous',
            reason: 'Severity investigation finished',
        }),
        {
            expectedVersion: 3,
            severity: 'MEDIUM',
            reason: 'Severity investigation finished',
        }
    );
    assert.throws(
        () =>
            utils.incidentDetailPatch(detail, {
                title: detail.title,
                severity: 'HIGH',
                ownerId: 'previous',
                reason: 'No actual changes',
            }),
        /Change the title/
    );
});

test('incident routes preserve version, scope, pagination and same key across identical attempts', async () => {
    const calls = [];
    const client = Object.fromEntries(
        ['get', 'post', 'put', 'patch'].map((method) => [
            method,
            async (...args) => {
                calls.push([method, ...args]);
                return { data: { result: {} } };
            },
        ])
    );
    const api = load('src/features/incidents/incident.api.ts', {
        '@/services/api/axiosClient': { axiosClient: client },
    });
    const patch = {
        action: 'areas',
        id: 'X',
        body: {
            expectedVersion: 9,
            areaNodeIds: ['area'],
            message: 'Published area update',
            nextUpdateDueAt: '2026-12-06T02:00:00Z',
            estimatedRestoreAt: null,
            workaround: null,
        },
    };
    await api.sendIncidentCommand(patch, 'same-key');
    await api.sendIncidentCommand(patch, 'same-key');
    assert.deepEqual(calls[0], calls[1]);
    assert.deepEqual(calls[0], [
        'put',
        '/api/incidents/X/areas',
        patch.body,
        { headers: { 'Idempotency-Key': 'same-key' } },
    ]);
    const operations = [
        [{ action: 'create', body: {} }, 'post', '/api/incidents'],
        [
            {
                action: 'update',
                id: 'X',
                body: { visibility: 'INTERNAL', expectedVersion: 8 },
            },
            'post',
            '/api/incidents/X/updates',
        ],
        [
            {
                action: 'status',
                id: 'X',
                body: { targetStatus: 'RESTORED', expectedVersion: 9 },
            },
            'post',
            '/api/incidents/X/status',
        ],
        [
            { action: 'details', id: 'X', body: { expectedVersion: 9 } },
            'patch',
            '/api/incidents/X',
        ],
        [
            { action: 'link', id: 'X', body: { ticketIds: ['T'] } },
            'post',
            '/api/incidents/X/ticket-links',
        ],
        [
            {
                action: 'unlink',
                id: 'X',
                ticketId: 'T',
                body: { reason: 'Wrong incident' },
            },
            'post',
            '/api/incidents/X/ticket-links/T/unlink',
        ],
    ];
    for (const [command, method, path] of operations) {
        await api.sendIncidentCommand(command, 'confirm');
        assert.deepEqual(calls.at(-1), [
            method,
            path,
            command.body,
            { headers: { 'Idempotency-Key': 'confirm' } },
        ]);
    }
    await api.getMyIncidents('ENDED', 2);
    assert.deepEqual(calls.at(-1), [
        'get',
        '/api/users/me/incidents',
        { params: { state: 'ENDED', page: 2, size: 20 } },
    ]);
    await api.getMyIncident('X');
    assert.equal(calls.at(-1)[1], '/api/users/me/incidents/X');
    await api.getIncidentDeliveries('X', 3, {
        channel: 'IN_APP',
        status: 'FAILED',
        updateId: 'Z',
    });
    assert.deepEqual(calls.at(-1)[2].params, {
        channel: 'IN_APP',
        status: 'FAILED',
        updateId: 'Z',
        page: 3,
        size: 20,
    });
    const filters = {
        from: '2026-12-01T17:00:00Z',
        to: '2026-12-06T17:00:00Z',
        areaNodeId: 'area',
    };
    await api.getIncidentMetricRecords(
        filters,
        '2026-12-06T06:00:00Z',
        'RESTORE',
        2
    );
    assert.deepEqual(calls.at(-1)[2].params, {
        ...filters,
        asOf: '2026-12-06T06:00:00Z',
        metric: 'RESTORE',
        page: 2,
        size: 20,
    });
});

test('reopening KPI uses tickets instead of per-closure request counts', () => {
    const { metricSummary } = load('src/features/tickets/ticket-insights.utils.ts', {
        '@/features/reports/report-dates.utils': dates,
    });
    const { metricPlot } = require('../src/features/tickets/ticket-metric-plot.utils.ts');
    const summary = {
        closedReopen: {
            reopenRate: 0.5,
            approvedReopenRate: 0.25,
            requestedTicketCount: 2,
            eligibleTicketCount: 4,
            approvedTicketCount: 1,
            eligibleClosureCount: 10,
            reopenRequestCount: 6,
        },
    };
    assert.match(
        metricSummary(summary, 'CLOSED_REOPEN').detail,
        /2\/4 tickets requested · 1\/4 approved/
    );
    assert.equal(metricPlot(summary, 'CLOSED_REOPEN').note, '2/4 tickets');
});

test('incident command retries the same attempt after connection loss and refreshes on version conflict', async () => {
    const state = [];
    const refs = [];
    let stateIndex = 0;
    let refIndex = 0;
    let effectMounted = false;
    const dispatched = [];
    const saved = [];
    const invalidations = [];
    const responses = [
        new Error('Timeout'),
        { id: 'X', version: 4 },
        { response: { status: 409, data: { errorCode: 'ICD-004' } } },
    ];
    const { useIncidentCommand } = load('src/features/incidents/hooks/useIncidentCommand.ts', {
        '@/features/incidents/incident.api': {
            async sendIncidentCommand(command, key) {
                dispatched.push({ command, key });
                const result = responses.shift();
                if (!result.id) throw result;
                return result;
            },
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({ session: { userId: 'operator' } }),
        },
        '@tanstack/react-query': {
            useQueryClient: () => ({
                setQueryData() {},
                async invalidateQueries(options) {
                    invalidations.push(options);
                },
            }),
        },
        axios: { isAxiosError: (error) => Boolean(error.response) },
        react: {
            useRef(initial) {
                return (refs[refIndex++] ??= { current: initial });
            },
            useState(initial) {
                const index = stateIndex++;
                if (!(index in state)) state[index] = initial;
                return [state[index], (value) => (state[index] = value)];
            },
            useEffect(effect) {
                if (!effectMounted) {
                    effectMounted = true;
                    effect();
                }
            },
        },
        'sonner-native': { toast: { success() {} } },
    });
    const render = () => {
        stateIndex = 0;
        refIndex = 0;
        return useIncidentCommand((item) => saved.push(item));
    };
    const settle = () => new Promise((resolve) => setImmediate(resolve));
    const command = {
        action: 'details',
        id: 'X',
        body: { expectedVersion: 3 },
    };
    const initial = render();
    initial.submit(command);
    initial.submit(command);
    await settle();
    assert.equal(dispatched.length, 1);
    assert.equal(render().uncertain, true);
    render().submit({ ...command, body: { expectedVersion: 4 } });
    render().retry();
    await settle();
    assert.deepEqual(dispatched.slice(1), dispatched.slice(0, 1));
    assert.deepEqual(saved, [{ id: 'X', version: 4 }]);
    render().submit(command);
    await settle();
    assert.notEqual(dispatched[2].key, dispatched[0].key);
    assert.equal(invalidations.length, 2);
    assert.match(render().failure, /Review the refreshed incident/);
    assert.equal(render().uncertain, false);
});
