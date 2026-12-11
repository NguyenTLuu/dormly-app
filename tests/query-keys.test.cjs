const assert = require('node:assert/strict');
const { test } = require('node:test');
const { QueryClient } = require('@tanstack/react-query');
const { queryScope } = require('../src/providers/queryScope.ts');
const { accountKeys, matchesStudentService } = require('../src/features/account/account.keys.ts');
const { incidentKeys } = require('../src/features/incidents/incidents.keys.ts');
const { notificationKeys } = require('../src/features/notifications/notifications.keys.ts');
const { roomKeys } = require('../src/features/rooms/rooms.keys.ts');
const { ticketKeys } = require('../src/features/tickets/tickets.keys.ts');
const { transferKeys } = require('../src/features/transfers/transfers.keys.ts');
const { userKeys } = require('../src/features/users/users.keys.ts');

const admin = queryScope({ userId: 'operator-1', roles: ['ADMIN'] });
const staff = queryScope({ userId: 'operator-1', roles: ['STAFF'] });
const other = queryScope({ userId: 'operator-2', roles: ['ADMIN'] });

test('operator snapshots separate accounts and role scopes while equivalent roles share the key', () => {
    const client = new QueryClient();
    const cases = [
        roomKeys.management,
        userKeys.adminRegistry,
        (scope) => ticketKeys.adminDetail('t1', scope),
        (scope) => incidentKeys.detail(scope, 'i1'),
        (scope) => transferKeys.managerDetail('tr1', scope),
    ];
    try {
        for (const key of cases) {
            client.setQueryData(key(admin), 'admin-data');
            assert.equal(client.getQueryData(key(staff)), undefined);
            assert.equal(client.getQueryData(key(other)), undefined);
            const equivalent = queryScope({
                userId: 'operator-1',
                roles: ['ROLE_ADMIN', 'ADMIN'],
            });
            assert.equal(client.getQueryData(key(equivalent)), 'admin-data');
        }
        assert.deepEqual(
            queryScope({ userId: 'operator-1', roles: ['ROLE_STAFF', 'ADMIN'] }),
            queryScope({ userId: 'operator-1', roles: ['ADMIN', 'STAFF'] })
        );
        client.clear();
        assert.equal(client.getQueryData(roomKeys.management(admin)), undefined);
    } finally {
        client.clear();
    }
});

test('invalidation retains the resource and section boundaries across scopes', async () => {
    const client = new QueryClient();
    const cases = [
        [transferKeys.managerDetail('tr1', admin), true],
        [transferKeys.managerDetail('tr1', other), true],
        [transferKeys.managerDetail('tr2', admin), false],
        [transferKeys.managerList(admin), false],
        [incidentKeys.detail(admin, 'i1'), false],
        [incidentKeys.updates(admin, 'i1'), true],
        [incidentKeys.links(admin, 'i1'), true],
        [incidentKeys.deliveries(admin, 'i1', { channel: 'EMAIL' }), true],
        [incidentKeys.updates(other, 'i1'), false],
        [incidentKeys.updates(admin, 'i2'), false],
    ];
    try {
        for (const [key] of cases) client.setQueryData(key, 'cached');
        for (const prefix of [
            transferKeys.managerDetailResource('tr1'),
            incidentKeys.related(admin.userId, 'i1'),
        ]) {
            await client.invalidateQueries({ queryKey: prefix, refetchType: 'none' });
        }
        for (const [key, expected] of cases) {
            assert.equal(client.getQueryState(key).isInvalidated, expected, JSON.stringify(key));
        }
    } finally {
        client.clear();
    }
});

test('student service selectors preserve account separation and ordered resource matching', () => {
    const t1 = transferKeys.studentDetail('tr1');
    const first = accountKeys.studentService('student-1', ...t1);
    const second = accountKeys.studentService('student-2', ...t1);
    const different = accountKeys.studentService('student-1', ...transferKeys.studentDetail('tr2'));
    assert.notDeepEqual(first, second);
    assert.equal(matchesStudentService(first, t1), true);
    assert.equal(matchesStudentService(second, t1), true);
    assert.equal(matchesStudentService(different, t1), false);
    assert.equal(matchesStudentService(notificationKeys.personalHistory('student-1', 'student'), t1), false);
});

test('filters, audit pages, asOf and infinite pages retain their distinct roles in cache', async () => {
    const client = new QueryClient();
    const filter = { status: 'DELIVERED' };
    const history = notificationKeys.operatorLogList(filter, admin);
    const pageParams = [];
    const fetchHistory = () =>
        client.fetchInfiniteQuery({
            queryKey: history,
            queryFn: async ({ pageParam }) => {
                pageParams.push(pageParam);
                return { page: pageParam };
            },
            initialPageParam: 0,
            getNextPageParam: ({ page }) => page + 1,
            pages: 2,
            staleTime: Infinity,
        });
    try {
        await fetchHistory();
        await fetchHistory();
        assert.deepEqual(pageParams, [0, 1]);
        assert.deepEqual(client.getQueryData(history).pageParams, [0, 1]);
        assert.equal(client.getQueryData(notificationKeys.operatorLogList({}, admin)), undefined);
        assert.notDeepEqual(
            userKeys.auditPage('UPDATE', 'ROLE', 0, 20, admin),
            userKeys.auditPage('UPDATE', 'ROLE', 1, 20, admin)
        );
        assert.notDeepEqual(
            ticketKeys.metricRecords(admin, {}, 'TICKET_SLA', 'snapshot-1'),
            ticketKeys.metricRecords(admin, {}, 'TICKET_SLA', 'snapshot-2')
        );
        await client.invalidateQueries({
            queryKey: notificationKeys.operatorLogs,
            refetchType: 'none',
        });
        await fetchHistory();
        assert.deepEqual(pageParams, [0, 1, 0, 1]);
    } finally {
        client.clear();
    }
});
