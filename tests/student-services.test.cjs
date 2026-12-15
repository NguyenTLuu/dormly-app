const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { newestFirst } = require('../src/features/account/student-services.utils.ts');
const { invoiceStatus, invoiceTotal, roomBillingTotal } = require('../src/features/invoices/invoice-billing.utils.ts');
const { studentProfileDraft, studentProfileInput } = require('../src/features/account/student-profile-form.utils.ts');
const { parseNotificationPriority } = require('../src/features/notifications/app-notifications.utils.ts');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('invoice status derives overdue only for unpaid records with an elapsed due date', () => {
    const now = Date.parse('2026-11-12T12:00:00Z');
    assert.equal(invoiceStatus({ status: 'UNPAID', dueDate: '2026-11-11T12:00:00Z' }, now), 'OVERDUE');
    assert.equal(invoiceStatus({ status: 'PAID', dueDate: '2026-11-11T12:00:00Z' }, now), 'PAID');
    assert.equal(invoiceStatus({ status: 'UNPAID', dueDate: '2026-11-13T12:00:00Z' }, now), 'UNPAID');
    assert.equal(invoiceStatus({ status: 'UNPAID', dueDate: 'invalid' }, now), 'UNPAID');
    assert.equal(invoiceStatus({ status: 'UNPAID' }, now), 'UNPAID');
});

test('outstanding balance excludes paid invoices and handles JSON decimal strings', () => {
    assert.equal(invoiceTotal([{ status: 'PAID', amount: 300 }, { status: 'UNPAID', amount: '800000.00' }, { status: 'OVERDUE', amount: 50000 }]), 850000);
    assert.equal(invoiceTotal([]), 0);
});

test('room billing totals all charges for the current assignment and billing month', () => {
    const invoices = [
        { roomAssignmentId: 'active', month: '2026-12', amount: '200000.00', status: 'PAID' },
        { roomAssignmentId: 'active', month: '2026-12', amount: 50000, status: 'UNPAID' },
        { roomAssignmentId: 'active', month: '2026-11', amount: 90000 },
        { roomAssignmentId: 'previous', month: '2026-12', amount: 110000 },
        { roomAssignmentId: 'active', month: '2027-01', amount: 0 },
    ];
    assert.equal(roomBillingTotal(invoices, 'active', '2026-12'), 250000);
    assert.equal(roomBillingTotal(invoices, 'active', '2027-01'), 0);
    assert.equal(roomBillingTotal(invoices, 'active', '2027-02'), null);
});

test('announcements normalize real priority and sort dates without mutating missing values', () => {
    assert.equal(parseNotificationPriority('IMPORTANT'), 'Important');
    assert.equal(parseNotificationPriority('EMERGENCY'), 'Emergency');
    assert.equal(parseNotificationPriority('NORMAL'), 'Normal');
    assert.equal(parseNotificationPriority('UNKNOWN'), undefined);
    assert.ok(newestFirst('2026-11-12', '2026-11-11') < 0);
    assert.ok(newestFirst(undefined, '2026-11-12') > 0);
});

const existing = { studentCode: 'ST001', major: 'Computing', identityNumber: '123456789012', startYear: 2022, endYear: 2026, sleepTime: '23:00', wakeUpTime: '07:00', quietPreference: 1, socialPreference: 5, studyHabit: 2, routineStrictness: 4, adaptability: 3, roommatePreference: 'Quiet roommate', friendName: 'Friend', friendStudentId: 'ST002', friendBlock: 'A', friendFloor: '2', friendRoom: '201', sleepScore: 30, wakeScore: 70 };

test('profile PUT retains all academic, friend and legacy input values when editing one preference', () => {
    const draft = studentProfileDraft(existing);
    draft.socialPreference = 4;
    const input = studentProfileInput(draft, existing);
    assert.deepEqual(input, { ...existing, socialPreference: 4 });
    assert.equal('quietPreferenceScore' in input, false);
    assert.equal('traits' in input, false);
    assert.equal('id' in input, false);
});

test('blank optional profile values clear fields without inventing midpoint preferences', () => {
    const draft = studentProfileDraft();
    draft.studentCode = '  ST001  ';
    const input = studentProfileInput(draft);
    assert.equal(input.studentCode, 'ST001');
    for (const key of ['major', 'sleepTime', 'quietPreference', 'friendName', 'startYear', 'endYear']) assert.equal(input[key], null);
});

test('profile validation rejects invalid times, years, scales and oversized database fields', () => {
    for (const changes of [{ studentCode: '' }, { sleepTime: '24:00' }, { wakeUpTime: '7:90' }, { startYear: '2026', endYear: '2022' }, { startYear: '20xx' }, { quietPreference: 0 }, { adaptability: 6 }, { socialPreference: 2.5 }, { roommatePreference: 'x'.repeat(51) }, { friendName: 'x'.repeat(101) }, { identityNumber: 'x'.repeat(21) }]) {
        assert.throws(() => studentProfileInput({ ...studentProfileDraft(existing), ...changes }, existing), JSON.stringify(changes));
    }
    const midnight = { ...studentProfileDraft(existing), sleepTime: '00:00', wakeUpTime: '23:59' };
    assert.equal(studentProfileInput(midnight).sleepTime, '00:00');
});

function loadApi(path, client) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require: name => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        const boundaryModule = loadApiBoundaryModule(name);
        if (boundaryModule) return boundaryModule;
        if (name === 'react-native') return { Platform: { OS: 'android' } };
        if (name === '@/features/account/student-documents.utils') return require('../src/features/account/student-documents.utils.ts');
        assert.equal(name, '@/services/api/axiosClient'); return { axiosClient: client };
    } });
    return module.exports;
}

test('personal invoice detail resolves only through the self endpoint and checks ownership', async () => {
    const calls = [];
    const api = loadApi('src/features/invoices/student-invoice.api.ts', { get: async url => {
        calls.push(url); return { data: { result: [{ id: 'mine', studentId: 'resident' }, { id: 'other', studentId: 'someone-else' }] } };
    } });
    assert.equal((await api.getMyInvoice('mine', 'resident')).id, 'mine');
    assert.equal(await api.getMyInvoice('other', 'resident'), null);
    assert.equal(await api.getMyInvoice('missing', 'resident'), null);
    assert.ok(calls.every(url => url === '/api/users/me/invoices'));
});

test('noticeboard API uses read-only endpoints and encodes detail IDs', async () => {
    const calls = [];
    const api = loadApi('src/features/announcements/student-announcement.api.ts', { get: async url => { calls.push(url); return { data: { result: [] } }; } });
    await api.getPublicAnnouncements(); await api.getPublicAnnouncement('a/b');
    assert.deepEqual(calls, ['/api/announcements', '/api/announcements/a%2Fb']);
});

test('profile update targets the authenticated self profile instead of a supplied user ID', async () => {
    const calls = [];
    const api = loadApi('src/features/account/student-profile.api.ts', { put: async (url, body) => { calls.push({ url, body }); return { data: { result: { id: 'resident', ...body } } }; } });
    const input = studentProfileInput(studentProfileDraft(existing), existing);
    assert.equal((await api.updateStudentAcademicProfile(input)).id, 'resident');
    assert.equal(calls[0].url, '/api/users/profile/student-profile');
    assert.deepEqual(calls[0].body, input);
});

const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Box = ({ children }) => React.createElement('div', null, children);
const defaultComponent = component => ({ __esModule: true, default: component });
function screen(path, mocks) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require: name => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name in mocks) return mocks[name];
        if (name === '@/components/OperationalSearchField') return defaultComponent(() => null);
        if (name === 'react-native') return { View: Box, Text: Box, TouchableOpacity: ({ children }) => React.createElement('button', null, children), TextInput: () => null };
        if (name === 'react' || name === 'react/jsx-runtime') return require(name);
        if (name === 'expo-router') return { useRouter: () => ({}) };
        if (name === '@expo/vector-icons') return { Ionicons: () => null };
        throw new Error(`Unexpected dependency ${name}`);
    } });
    return module.exports.default;
}
const Page = { ...defaultComponent(Box), ServiceFilters: () => null, ServiceState: ({ title }) => React.createElement('p', null, title) };

test('invoice screen excludes other residents and shows only the personal outstanding balance', () => {
    const Component = screen('src/features/invoices/screens/MyInvoicesScreen.tsx', {
        '@/features/invoices/student-invoice.api': {},
        '@/features/invoices/components/StudentInvoiceStatusBadge': { InvoiceStatusBadge: () => null },
        '@/features/invoices/invoice-billing.utils': require('../src/features/invoices/invoice-billing.utils.ts'),
        '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'resident' } }) },
        '@/components/feedback/FeatureInfo': defaultComponent(Box), '@/features/account/components/ServicePage': Page,
        '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
        '@/features/account/hooks/useStudentServiceQuery': { useStudentServiceQuery: () => ({ data: [
            { id: 'mine', studentId: 'resident', amount: 800000, status: 'UNPAID', month: '2026-11', roomName: 'My room', feeCategory: 'ROOM_RENT' },
            { id: 'other', studentId: 'other', amount: 9000000, status: 'UNPAID', month: '2026-11', roomName: 'Private other room', feeCategory: 'ROOM_RENT' },
        ], refetch() {} }) },
    });
    const html = renderToStaticMarkup(React.createElement(Component));
    assert.ok(html.includes('My room'));
    assert.ok(!html.includes('Private other room'));
    assert.ok(html.includes('800.000'));
    assert.ok(!html.includes('9.000.000'));
    assert.ok(!html.includes('paymentQrCodeUrl'));
});

test('noticeboard renders real priority labels without modifying personal inbox data', () => {
    const Component = screen('src/features/announcements/screens/StudentNoticeboardScreen.tsx', {
        '@/features/announcements/student-announcement.api': {}, '@/components/feedback/FeatureInfo': defaultComponent(Box),
        '@/features/notifications/components/NotificationPriorityBadge': defaultComponent(({ priority }) => React.createElement('span', null, priority)),
        '@/features/account/components/ServicePage': Page,
        '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
        '@/features/notifications/app-notifications.utils': require('../src/features/notifications/app-notifications.utils.ts'),
        '@/features/account/hooks/useStudentServiceQuery': { useStudentServiceQuery: () => ({ data: [{ id: 'notice', title: 'Water maintenance', content: 'Repair starts tomorrow.', priority: 'EMERGENCY', createdAt: '2026-11-12' }], refetch() {} }) },
    });
    const html = renderToStaticMarkup(React.createElement(Component));
    assert.ok(html.includes('Emergency'));
    assert.ok(html.includes('Water maintenance'));
    assert.ok(html.includes('Repair starts tomorrow.'));
});
