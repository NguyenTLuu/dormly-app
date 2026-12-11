const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');

function load(file, mocks) {
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
        },
    });
    const exports = {};
    new Function('exports', 'require', outputText)(exports, (name) => {
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        assert.ok(Object.hasOwn(mocks, name), `Unexpected import ${name}`);
        return mocks[name];
    });
    return exports;
}

test('the four user and administration entries retain their routes and forward to feature screens', () => {
    for (const [file, name] of [
        ['src/app/admin/(tabs)/users.tsx', 'AdminUsersScreen'],
        ['src/app/manager-dashboard-details/account-requests.tsx', 'AccountRequestsScreen'],
        ['src/app/manager-settings-details/activity-log.tsx', 'ActivityLogScreen'],
        ['src/app/admin-details/system.tsx', 'SystemAdministrationScreen'],
    ]) {
        const screen = () => null;
        const target = `@/features/users/screens/${name}`;
        const mocks = { [target]: { __esModule: true, default: screen } };
        assert.equal(load(file, mocks).default, screen);
    }
});

test('Admin registry preserves its own read, toggle and delete contracts', async () => {
    const calls = [];
    const account = { id: 'u', roles: ['STAFF'], isActive: true };
    const api = load('src/features/users/admin-user.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url) {
                    calls.push(['get', url]);
                    return { data: { result: [account] } };
                },
                async patch(url) {
                    calls.push(['patch', url]);
                    return { data: { result: account } };
                },
                async delete(url) {
                    calls.push(['delete', url]);
                },
            },
        },
    });
    assert.deepEqual(await api.getAdminUsers(), [account]);
    assert.equal(await api.toggleAdminUserStatus('u'), account);
    await api.deleteAdminUser('u');
    assert.deepEqual(calls, [
        ['get', '/api/users'],
        ['patch', '/api/users/toggle/u'],
        ['delete', '/api/users/u'],
    ]);
});

test('activation uses the resident directory and rechecks eligibility before toggling', async () => {
    const calls = [];
    const users = [
        { id: 'u', fullName: 'Resident', email: 'u@example.test', isActive: false },
        { id: 'x', fullName: 'No profile', email: 'x@example.test', isActive: false },
        { id: 'a', fullName: 'Active', email: 'a@example.test', isActive: true },
    ];
    const api = load('src/features/users/account-activation.api.ts', {
        '@/features/residents/manager-resident.api': {
            async getResidentDirectory() {
                calls.push('directory');
                return users;
            },
            async toggleResidentAccount(id) {
                calls.push(['toggle', id]);
                const user = users.find((item) => item.id === id);
                user.isActive = true;
                return user;
            },
        },
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url) {
                    calls.push(url);
                    return { data: { result: [{ id: 'u', studentCode: 'ST01' }] } };
                },
            },
        },
    });
    const pending = await api.getInactiveResidentAccounts();
    assert.deepEqual(pending.map(({ id, studentId }) => [id, studentId]), [['u', 'ST01']]);
    await assert.rejects(api.activateResidentAccount('a'), /no longer eligible/);
    await api.activateResidentAccount('u');
    await assert.rejects(api.activateResidentAccount('u'), /no longer eligible/);
    assert.deepEqual(calls, [
        'directory',
        '/api/users/profile/student-profiles',
        'directory',
        'directory',
        ['toggle', 'u'],
        'directory',
    ]);
});

test('audit log preserves filtered pagination and collects options from unfiltered pages', async () => {
    const calls = [];
    const api = load('src/features/users/audit-log.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url, options) {
                    calls.push([url, options.params]);
                    const { page } = options.params;
                    const content = page === 0
                        ? [{ action: 'UPDATE', entityType: 'ROLE' }]
                        : [{ action: 'CREATE', entityType: 'PERMISSION' }];
                    return { data: { result: { totalPages: 2, content } } };
                },
            },
        },
    });
    await api.getAuditLogPage(1, 'UPDATE', 'ROLE', 10);
    assert.deepEqual(await api.getAuditLogFilterOptions(), {
        actions: ['CREATE', 'UPDATE'],
        entityTypes: ['PERMISSION', 'ROLE'],
    });
    assert.deepEqual(calls, [
        ['/api/audit-logs', { page: 1, size: 10, action: 'UPDATE', entityType: 'ROLE' }],
        ['/api/audit-logs', { page: 0, size: 100 }],
        ['/api/audit-logs', { page: 1, size: 100 }],
    ]);
});
