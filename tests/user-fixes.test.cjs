const { test } = require('node:test');
const assert = require('node:assert/strict');
const { birthDateInput, emailRequiresSignIn } = require('../src/utils/student-contact.ts');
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
        if (!(name in mocks)) throw new Error(`Unexpected import: ${name}`);
        return mocks[name];
    } });
    return module.exports;
}
test('Room overview preserves historical rooms without calling global roommate endpoints when no current stay exists', async () => {
    const calls = [];
    const api = load('src/api/roomApi.ts', {
        './studentStayApi': { getMyCurrentStay: async () => null },
        './axiosClient': { axiosClient: { get: async url => {
            calls.push(url);
            if (url === '/api/users/me/room-history') return { data: { result: [{ roomAssignmentId: 'past', roomNodeId: 'room', startDate: '2025-01-01', endDate: '2025-12-01' }] } };
            if (url === '/api/building-nodes') return { data: { result: [{ id: 'room', name: '101' }] } };
            throw new Error('Should not load global roommate data');
        } } },
    });
    const result = await api.getStudentRoomOverview('resident');
    assert.equal(result.hasCurrentRoom, false);
    assert.equal(result.roomName, 'No room assigned');
    assert.equal(result.history[0].roomName, '101');
    assert.equal(result.roommates.length, 0);
    assert.equal(result.capacity, 0);
    assert.ok(!calls.includes('/api/users'));
    assert.ok(!calls.includes('/api/room-assignments'));
});
test('Room overview keeps current occupancy behavior when a room is assigned', async () => {
    const api = load('src/api/roomApi.ts', {
        './studentStayApi': { getMyCurrentStay: async () => ({ roomNodeId: 'room' }) },
        './axiosClient': { axiosClient: { get: async url => ({ data: { result: url === '/api/users/me/room-history' ? [] : url === '/api/building-nodes' ? [{ id: 'room', name: '101', maxCapacity: 4 }] : url === '/api/users' ? [{ id: 'resident', fullName: 'Resident', email: 'r@example.com' }] : [{ id: 'stay', userId: 'resident', roomNodeId: 'room', startDate: '2020-01-01' }] } }) } },
    });
    const result = await api.getStudentRoomOverview('resident');
    assert.equal(result.hasCurrentRoom, true);
    assert.equal(result.capacity, 4);
    assert.equal(result.occupancy, 1);
    assert.equal(result.roommates[0].isYou, true);
});
test('transfer list filters before returning data and detail lookup cannot reveal another user request', async () => {
    const calls = [];
    const api = load('src/api/transferApi.ts', { './axiosClient': { axiosClient: { get: async url => {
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
    const api = load('src/api/authApi.ts', {
        './axiosClient': { publicAxios: { post: async (...args) => { sent = args; throw new Error('Expired old identity'); } } },
        '../auth/authStorage': { authStorage: { getAccessToken: async () => 'old-jwt', clear: async () => { cleared++; } } },
    });
    await assert.rejects(api.logoutApi());
    assert.equal(cleared, 1);
    assert.equal(sent[0], '/api/v1/auth/logout');
    assert.equal(sent[2].headers.Authorization, 'Bearer old-jwt');
    assert.equal(sent[2].timeout, 5000);
});
