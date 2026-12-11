const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { birthDateInput, emailRequiresSignIn } = require('../src/features/account/student-contact.utils.ts');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const today = new Date(2026, 10, 12);
test('birth date validation rejects nonexistent dates, invalid formats and future birthdays', () => {
    for (const date of ['', '1/2/2000', '2000-02-01', '31/02/2000', '29/02/1900', '29/02/2025', '31/04/2000', '00/12/2000', '01/13/2000', '01/01/0000', '13/11/2026']) assert.throws(() => birthDateInput(date, today), date);
});
test('birth date validation respects Gregorian leap years and preserves the local calendar date', () => {
    assert.equal(birthDateInput('29/02/2000', today), '2000-02-29T00:00:00');
    assert.equal(birthDateInput('29/02/2024', today), '2024-02-29T00:00:00');
    assert.equal(birthDateInput(' 12/11/2026 ', today), '2026-11-12T00:00:00');
});
test('email identity changes require a new sign-in, unchanged trimmed identities do not', () => {
    assert.equal(emailRequiresSignIn('old@example.com', 'new@example.com'), true);
    assert.equal(emailRequiresSignIn('old@example.com', 'old@example.com '), false);
    assert.equal(emailRequiresSignIn('Name@example.com', 'name@example.com'), true);
});
function load(path, mocks) {
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    vm.runInNewContext(code, { module, exports: module.exports, require: name => {
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        if (!(name in mocks)) throw new Error(`Unexpected import: ${name}`);
        return mocks[name];
    } });
    return module.exports;
}
function roomApi({ current, history, nodes, get }) {
    return load('src/features/rooms/room.api.ts', {
        '@/features/room-assignments/student-stay.api': {
            getMyCurrentStay: async () => current,
            getMyStayHistory: async () => history,
            getStayLocations: async () => nodes,
        },
        '@/services/api/axiosClient': { axiosClient: { get } },
    });
}

test('Room overview keeps history without a current room or a roommate request', async () => {
    const api = roomApi({
        current: null,
        history: [{ roomAssignmentId: 'past', roomNodeId: 'room', startDate: '2020-01-01', endDate: '2020-12-01' }],
        nodes: [{ id: 'room', name: '101' }],
        get: () => assert.fail('Room overview must not request occupants'),
    });
    const result = await api.getStudentRoomOverview();
    assert.equal(result.hasCurrentRoom, false);
    assert.equal(result.roomName, 'No room assigned');
    assert.equal(result.history[0].roomName, '101');
    assert.equal(result.assignmentId, undefined);
    assert.equal(result.capacity, null);
});

test('Room overview ignores a future reservation and can recover an ongoing stay from history', async () => {
    const future = { roomAssignmentId: 'future', roomNodeId: 'next', startDate: '2999-01-01' };
    const ongoing = { roomAssignmentId: 'current', roomNodeId: 'room', startDate: '2020-01-01' };
    const nodes = [
        { id: 'block', name: 'Block A' },
        { id: 'floor', name: 'Floor 3', parentId: 'block' },
        { id: 'room', name: '301', parentId: 'floor', maxCapacity: 4 },
    ];
    const beforeMoveIn = await roomApi({ current: future, history: [future], nodes }).getStudentRoomOverview();
    assert.equal(beforeMoveIn.hasCurrentRoom, false);
    const result = await roomApi({ current: future, history: [future, ongoing], nodes }).getStudentRoomOverview();
    assert.equal(result.assignmentId, 'current');
    assert.equal(result.roomName, '301');
    assert.equal(result.floor, '3');
    assert.equal(result.block, 'A');
    assert.equal(result.capacity, 4);
});

test('Roommates use the authenticated endpoint without identifiers and fail independently', async () => {
    const calls = [];
    let fail = false;
    const api = roomApi({
        current: { roomAssignmentId: 'stay', roomNodeId: 'room', startDate: '2020-01-01' },
        history: [],
        nodes: [{ id: 'room', name: '301' }],
        get: async (...args) => {
            calls.push(args);
            if (fail) throw new Error('Roommates request failed');
            return { data: { result: [{ fullName: 'Resident A', avatar: null }] } };
        },
    });
    assert.deepEqual(await api.getMyRoommates(), [{ fullName: 'Resident A', avatar: null }]);
    fail = true;
    await assert.rejects(api.getMyRoommates(), /Roommates request failed/);
    assert.equal((await api.getStudentRoomOverview()).roomName, '301');
    assert.deepEqual(calls, [['/api/users/me/roommates'], ['/api/users/me/roommates']]);
});
test('transfer list filters before returning data and detail lookup cannot reveal another user request', async () => {
    const calls = [];
    const api = load('src/features/transfers/transfer.api.ts', { '@/services/api/axiosClient': { axiosClient: { get: async url => {
        calls.push(url); return { data: { result: [
            { id: 'old', userId: 'resident', createdAt: '2025-01-01' },
            { id: 'secret', userId: 'other', createdAt: '2026-11-12', reason: 'Private' },
            { id: 'new', userId: 'resident', createdAt: '2026-11-01' },
            { id: 'unknown', createdAt: '2026-11-12' },
        ] } };
    } } } });
    assert.deepEqual(Array.from(await api.getMyTransfers('resident'), item => item.id), ['new', 'old']);
    assert.equal(await api.getMyTransfer('secret', 'resident'), null);
    assert.equal((await api.getMyTransfer('new', 'resident')).id, 'new');
    await assert.rejects(api.getMyTransfers(''));
    assert.ok(calls.every(url => url === '/api/transfer-request'));
});
test('logout bypasses refresh interceptors and clears stored identity even if the old email token fails', async () => {
    let cleared = 0, sent;
    const api = load('src/features/auth/auth.api.ts', {
        '@/services/api/axiosClient': { publicAxios: { post: async (...args) => { sent = args; throw new Error('Expired old identity'); } } },
        '@/services/api/authSession': load('src/services/api/authSession.ts', {
            '@/features/auth/auth-session.utils': require('../src/features/auth/auth-session.utils.ts'),
            '@/services/storage/authStorage': {
                authStorage: { getAccessToken: async () => 'old-jwt', clear: async () => { cleared++; } },
            },
        }),
    });
    await assert.rejects(api.logoutApi());
    assert.equal(cleared, 1);
    assert.equal(sent[0], '/api/v1/auth/logout');
    assert.equal(sent[2].headers.Authorization, 'Bearer old-jwt');
    assert.equal(sent[2].timeout, 5000);
});
