const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const {
    roomAssignmentFailure,
} = require('../src/features/rooms/components/managementError.ts');

function rejected(status, data) {
    return { isAxiosError: true, response: { status, data } };
}

test('placement refusals show the cause instead of the outer validation message', () => {
    for (const [code, expected] of [
        ['ROOM_FULL', /no free bed/],
        ['ROOM_UNAVAILABLE', /not accepting residents/],
        ['ROOM_NOT_CONFIGURED', /positive room capacity/],
        ['GENDER_UNVERIFIABLE', /Gender is missing/],
        ['GENDER_NOT_ALLOWED', /gender policy/],
        ['STUDENT_ALREADY_ASSIGNED', /overlapping stay/],
        ['INVALID_PERIOD', /end must be after/],
    ]) {
        const error = rejected(400, {
            message: 'Invalid request',
            result: [
                {
                    field: 'room',
                    message: 'Backend field error',
                    rejectedValue: code,
                },
            ],
        });
        const issue = roomAssignmentFailure(error, 'Could not assign');
        assert.match(issue.message, expected);
        assert.equal(issue.outcomeUnknown, false);
    }
});

test('automatic allocation reports recorded reason counts and unknown field refusals stay readable', () => {
    const automatic = rejected(400, {
        result: [
            {
                rejectedValue: 'NO_ELIGIBLE_ROOM',
                message: 'No room (ROOM_FULL: 3, GENDER_UNVERIFIABLE: 2)',
            },
        ],
    });
    const message = roomAssignmentFailure(automatic, '').message;
    assert.match(message, /No compatible room/);
    assert.match(message, /3 full during the stay/);
    assert.match(message, /2 missing gender information/);
    const unknown = rejected(400, {
        result: [{ rejectedValue: 'FUTURE_CODE', message: 'Field detail' }],
    });
    assert.equal(roomAssignmentFailure(unknown, '').message, 'Field detail');
});

test('an allocation lock refusal can be retried but lost and server responses need reconciliation', () => {
    const busy = roomAssignmentFailure(
        rejected(409, { errorCode: 'ROOM-001' }),
        ''
    );
    assert.equal(busy.outcomeUnknown, false);
    assert.match(busy.message, /busy.*Try again/);
    for (const error of [
        { isAxiosError: true, code: 'ECONNABORTED' },
        rejected(500, {}),
    ]) {
        const issue = roomAssignmentFailure(error, 'Could not assign');
        assert.equal(issue.outcomeUnknown, true);
        assert.match(issue.message, /Check the updated room assignments/);
    }
    assert.match(
        roomAssignmentFailure(rejected(403, {}), '').message,
        /permission/
    );
});

function loadApi(file, mocks) {
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
    });
    const api = {};
    new Function('exports', 'require', outputText)(api, (name) => {
        if (Object.hasOwn(mocks, name)) return mocks[name];
        const boundaryModule = loadApiBoundaryModule(name, (file) => loadApi(file, mocks));
        if (boundaryModule) return boundaryModule;
        throw new Error(`Unexpected import: ${name}`);
    });
    return api;
}

test('Rooms continues to load the management snapshot from the same four sources', async () => {
    const paths = [];
    const nodes = [{ id: 'r' }];
    const nodeTypes = [{ id: 'room' }];
    const assignments = [{ id: 'a' }];
    const users = [{ id: 'u' }];
    const results = {
        '/api/building-nodes': nodes,
        '/api/node-types': nodeTypes,
        '/api/room-assignments': assignments,
    };
    const api = loadApi('src/features/rooms/room-management.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(path) {
                    paths.push(path);
                    return { data: { result: results[path] } };
                },
            },
        },
        '@/features/residents/manager-resident.api': {
            async getResidentUsers() {
                paths.push('residents');
                return users;
            },
        },
    });
    const before = Date.now();
    const snapshot = await api.getRoomManagementData();
    assert.deepEqual(paths, [
        '/api/building-nodes',
        '/api/node-types',
        'residents',
        '/api/room-assignments',
    ]);
    assert.equal(snapshot.nodes, nodes);
    assert.equal(snapshot.nodeTypes, nodeTypes);
    assert.equal(snapshot.users, users);
    assert.equal(snapshot.assignments, assignments);
    assert.ok(snapshot.asOf >= before && snapshot.asOf <= Date.now());
});

test('saving a room writes only editable fields and allocation mutations wait past the backend lock timeout', async () => {
    const calls = [];
    const axiosClient = Object.fromEntries(
        ['put', 'post'].map((method) => [
            method,
            async (...args) => {
                calls.push([method, ...args]);
                return { data: { result: {} } };
            },
        ])
    );
    const mocks = { '@/services/api/axiosClient': { axiosClient } };
    const buildings = loadApi('src/features/buildings/building-node.api.ts', mocks);
    const assignments = loadApi('src/features/room-assignments/room-assignment.api.ts', mocks);
    const room = {
        name: 'R101',
        parentId: 'floor',
        nodeTypeId: 'room',
        description: '',
        maxCapacity: 2,
        genderPolicy: null,
        status: 'ENABLE',
    };
    await buildings.saveManagedNode(room, 'r');
    await buildings.saveManagedNode(room);
    assert.deepEqual(calls[0], ['put', '/api/building-nodes/r', room]);
    assert.deepEqual(calls[1], ['post', '/api/building-nodes', room]);
    const input = {
        userId: 'u',
        roomNodeId: 'r',
        startDate: '2026-12-03T09:00:00',
    };
    await assignments.assignResident(input, false);
    await assignments.assignResident(
        { userId: input.userId, startDate: input.startDate },
        true
    );
    await assignments.moveOutResident(input.userId);
    assert.deepEqual(
        calls.slice(2).map((entry) => entry[1]),
        [
            '/api/room-assignments/assign-manual',
            '/api/room-assignments/assign-auto',
            '/api/room-assignments/move-out',
        ]
    );
    for (const entry of calls.slice(2)) assert.ok(entry[3].timeout > 15_000);
    assert.deepEqual(calls[2][2], input);
    assert.equal(calls[3][3].params.roomNodeId, undefined);
    assert.equal(calls[4][3].params.userId, 'u');
});
