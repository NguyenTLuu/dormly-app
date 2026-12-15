const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { contractLink, formatStayDateTime, stayStatus, stayLocation } = require('../src/features/room-assignments/student-stay.utils.ts');
const { studentDocumentUploadError } = require('../src/features/account/student-documents.utils.ts');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');

test('contract links allow web documents without accepting executable or credential-bearing URLs', () => {
    assert.equal(contractLink(' https://example.com/contract.pdf '), 'https://example.com/contract.pdf');
    assert.ok(contractLink('http://localhost:8080/contract.pdf'));
    for (const url of [null, '', 'mock://contract', 'javascript:alert(1)', 'file:///secret', 'https://user:password@example.com/file', '/relative.pdf', '//example.com/file']) assert.equal(contractLink(url), null);
});
test('stay status handles scheduled, current, ended and invalid intervals', () => {
    const now = Date.parse('2026-11-12');
    assert.equal(stayStatus({ startDate: '2026-11-13' }, now), 'Scheduled');
    assert.equal(stayStatus({ startDate: '2026-11-01' }, now), 'Current');
    assert.equal(stayStatus({ startDate: '2026-11-01', endDate: '2026-11-12' }, now), 'Ended');
    assert.equal(stayStatus({ startDate: '2026-11-12', endDate: '2026-11-12' }, now), 'Cancelled');
    assert.equal(stayStatus({ startDate: 'invalid' }, now), 'Dates unavailable');
    assert.equal(stayStatus({ startDate: '2026-11-12', endDate: '2026-11-01' }, now), 'Dates unavailable');
});
test('stay dates show local time with seconds before the day, month and year', () => {
    assert.equal(formatStayDateTime('2026-10-26T16:22:38'), '16:22:38 26/10/2026');
    assert.equal(formatStayDateTime('invalid'), 'Not recorded');
});
test('room labels use actual hierarchy and stop cycles without inventing room names', () => {
    assert.deepEqual(stayLocation('r', [{ id: 'b', name: 'Block A' }, { id: 'f', name: 'Floor 1', parentId: 'b' }, { id: 'r', name: '101', parentId: 'f' }]), { room: '101', location: 'Block A / Floor 1' });
    assert.equal(stayLocation('unknown', []).room, 'Room details unavailable');
    assert.equal(stayLocation('r', [{ id: 'r', name: '101', parentId: 'r' }]).location, '');
});
test('personal document selection matches image-only five MB backend contract', () => {
    for (const mimeType of ['image/png', 'image/jpeg', 'image/gif', 'image/webp']) assert.equal(studentDocumentUploadError({ mimeType, size: 5 * 1024 * 1024 }), null);
    for (const file of [{ mimeType: 'application/pdf', size: 1000 }, { mimeType: 'image/svg+xml', size: 1000 }, { mimeType: 'image/png', size: 5 * 1024 * 1024 + 1 }, { mimeType: 'image/png' }, { mimeType: 'image/png', size: -1 }]) assert.ok(studentDocumentUploadError(file));
});
function load(path, mocks) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, {
        module, exports: module.exports, URL,
        require: name => name in mocks ? mocks[name] : loadQueryKeyModule(name)
            ?? loadApiBoundaryModule(name, file => load(file, mocks)) ?? require(name),
    });
    return module.exports;
}
test('no-current-stay 404 is empty state while authentication and server errors still fail', async () => {
    let status = 404;
    const api = load('src/features/room-assignments/student-stay.api.ts', { '@/services/api/axiosClient': { axiosClient: { get: async () => { throw { response: { status } }; } } }, axios: { isAxiosError: () => true } });
    assert.equal(await api.getMyCurrentStay(), null);
    status = 401; await assert.rejects(api.getMyCurrentStay());
    status = 500; await assert.rejects(api.getMyCurrentStay());
});
test('stay history retains dates, notes and contract URLs from the self endpoint', async () => {
    const record = { roomAssignmentId: 'history', roomNodeId: 'r', startDate: '2025-01-01', notes: 'Old stay', contractUrl: 'https://example.com/old.pdf' };
    const calls = [];
    const api = load('src/features/room-assignments/student-stay.api.ts', { '@/services/api/axiosClient': { axiosClient: { get: async url => { calls.push(url); return { data: { result: [record] } }; } } }, axios: {} });
    assert.deepEqual(await api.getMyStayHistory(), [record]);
    assert.deepEqual(calls, ['/api/users/me/room-history']);
});
test('rendered stay screen keeps history and its contract when there is no current room', () => {
    const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
    const Box = ({ children }) => React.createElement('div', null, children);
    const wrap = component => ({ __esModule: true, default: component });
    const record = { roomAssignmentId: 'history', roomNodeId: 'r', startDate: '2025-01-01T08:30:45', endDate: '2025-02-01', assignedBy: 'admin@example.com', notes: 'Past stay note', contractUrl: 'https://example.com/old.pdf' };
    const nodes = [{ id: 'r', name: 'Room 101', parentId: 'f' }, { id: 'f', name: 'Floor 1', parentId: 'b' }, { id: 'b', name: 'Building A' }];
    const { DormlyColors } = require('../src/theme/dormly-tokens.js');
    const Screen = load('src/features/room-assignments/screens/StudentStayScreen.tsx', {
        '@/features/room-assignments/student-stay.api': {}, '@/components/feedback/FeatureInfo': wrap(Box),
        '@/features/account/components/ServicePage': { ...wrap(Box), ServiceState: ({ title }) => React.createElement('span', null, title) },
        '@/features/account/hooks/useStudentServiceQuery': { useStudentServiceQuery: ([key]) => ({ data: key === 'stay-current' ? null : key === 'stay-history' ? [record] : nodes, refetch() {} }) },
        '@/features/room-assignments/student-stay.utils': { contractLink, formatStayDateTime, stayStatus, stayLocation }, '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
        '@/components/ui/ActionButton': { LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock('button', Box), ButtonLabel: Box },
        '@/theme/theme': { DormlyColors }, '@expo/vector-icons': { Ionicons: Box },
        'react-native-svg': { ...wrap(Box), Path: Box },
        'react-native': { View: Box, Text: Box, StyleSheet: { create: styles => styles }, useWindowDimensions: () => ({ width: 390, fontScale: 1 }), Linking: {} }, 'sonner-native': { toast: {} },
    }).default;
    const html = renderToStaticMarkup(React.createElement(Screen));
    assert.ok(html.includes('No current room assignment'));
    assert.ok(html.includes('Room 101'));
    assert.ok(html.includes('Building A / Floor 1'));
    assert.ok(html.includes('08:30:45 01/01/2025'));
    assert.ok(html.includes('admin@example.com'));
    assert.ok(html.includes('Assignment reference: history'));
    assert.ok(html.includes('Past stay note'));
    assert.ok(html.includes('https://example.com/old.pdf'));
    assert.ok(html.includes('Open contract link'));
    assert.ok(!html.includes('800,000'));
});
