const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const { ticketUploadError, ownsTicketFile, maxTicketFileBytes } = require('../src/features/tickets/student-tickets.utils.ts');

const { allowsTicket } = require('../src/features/tickets/ticket-workflow.utils.ts');
const file = { name: 'proof.png', mimeType: 'image/png', size: 1024 };

test('ticket and comment uploads accept five supported files at the exact size limit', () => {
    assert.equal(ticketUploadError([]), null);
    assert.equal(ticketUploadError(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf'].map(mimeType => ({ ...file, mimeType, size: maxTicketFileBytes }))), null);
});

test('rejects unsupported content, oversized, empty, unknown-size and excess files before upload', () => {
    for (const files of [Array(6).fill(file), [{ ...file, mimeType: 'video/mp4' }], [{ ...file, mimeType: 'image/svg+xml' }], [{ ...file, size: maxTicketFileBytes + 1 }], [{ ...file, size: undefined }], [{ ...file, size: NaN }], [{ ...file, size: 0 }], [{ ...file, mimeType: null }]]) {
        assert.ok(ticketUploadError(files), JSON.stringify(files));
    }
});

test('student commenting follows backend rules including resolved tickets', () => {
    assert.equal(allowsTicket({ status: 'RESOLVED' }, 'COMMENT'), false);
    assert.equal(allowsTicket({ allowedActions: ['COMMENT'] }, 'COMMENT'), true);
    assert.equal(allowsTicket({ allowedActions: [] }, 'COMMENT'), false);
});

test('file deletion depends on uploader identity, never on ticket ownership or missing IDs', () => {
    assert.equal(ownsTicketFile({ uploadedById: 'resident' }, 'resident'), true);
    assert.equal(ownsTicketFile({ uploadedById: 'manager' }, 'resident'), false);
    assert.equal(ownsTicketFile({}, 'resident'), false);
    assert.equal(ownsTicketFile({}), false);
    assert.equal(ownsTicketFile({ uploadedById: '' }, ''), false);
});

// Exercise the real API adapter without a running server or loading React Native.
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
function apiHarness(platform = 'android') {
    const calls = [];
    const client = {
        get: async (...args) => { calls.push(['get', ...args]); return { data: { result: [{ id: 'ticket' }] } }; },
        post: async (...args) => { calls.push(['post', ...args]); return { data: { result: { id: 'saved' } } }; },
    };
    class Form { entries = []; append(...args) { this.entries.push(args); } }
    function loadApi(file) {
        const module = { exports: {} };
        const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
        vm.runInNewContext(source, {
            module, exports: module.exports, FormData: Form,
            fetch: async () => ({ ok: true, blob: async () => 'web-file-blob' }),
            require(name) {
                if (name === '@/services/api/axiosClient') return { axiosClient: client };
                if (name === 'react-native') return { Platform: { OS: platform } };
                if (name === '@/features/tickets/student-tickets.utils') return { ticketUploadError };
                return loadApiBoundaryModule(name, loadApi) ?? require(name);
            },
        });
        return module.exports;
    }
    return { api: loadApi('src/features/tickets/ticket.api.ts'), calls };
}

test('personal list and detail use only self-scoped endpoints', async () => {
    const { api, calls } = apiHarness();
    await api.getMyTickets(); await api.getMyTicket('a/b');
    assert.equal(calls[0][1], '/api/users/me/tickets');
    assert.equal(calls[1][1], '/api/users/me/tickets/a%2Fb');
});

test('comment multipart sends trimmed public text plus native files', async () => {
    const { api, calls } = apiHarness();
    await api.addMyTicketComment('ticket', '  Please inspect  ', [{ ...file, uri: 'file:///proof.png', id: 'local' }]);
    assert.equal(calls[0][1], '/api/users/me/tickets/ticket/comments');
    const parts = calls[0][2].entries;
    assert.deepEqual(JSON.parse(parts[0][1]), { body: 'Please inspect', internal: false });
    assert.equal(parts[1][0], 'files');
    assert.equal(parts[1][1].uri, 'file:///proof.png');
});

test('invalid comments never reach the backend; web uploads append a Blob with filename', async () => {
    const native = apiHarness();
    await assert.rejects(native.api.addMyTicketComment('ticket', ' ', []));
    await assert.rejects(native.api.addMyTicketComment('ticket', 'proof', [{ ...file, mimeType: 'video/mp4' }]));
    assert.equal(native.calls.length, 0);
    const web = apiHarness('web');
    await web.api.addMyTicketComment('ticket', 'proof', [{ ...file, uri: 'blob:local', id: 'local' }]);
    assert.equal(web.calls[0][2].entries[1][1], 'web-file-blob');
    assert.equal(web.calls[0][2].entries[1][2], 'proof.png');
});

const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const native = {
    View: ({ children }) => React.createElement('div', null, children),
    Text: ({ children }) => React.createElement('span', null, children),
    TouchableOpacity: ({ children, disabled, accessibilityLabel }) => React.createElement('button', { disabled, 'aria-label': accessibilityLabel }, children),
    TextInput: ({ editable }) => React.createElement('textarea', { disabled: editable === false }),
    Modal: () => null,
    Image: () => null,
    Platform: { OS: 'web' },
};
function renderable(path, overrides = {}, named = false) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require: name => {
        const queryModule = loadQueryKeyModule(name);
        if (queryModule) return queryModule;
        if (name in overrides) return overrides[name];
        if (name === './TicketAttachmentUi') return {
            AttachmentRow: ({ file, canDelete }) => React.createElement('div', { 'data-file': file.originalFilename, 'data-can-delete': canDelete }),
            AttachmentViewer: () => null,
            AttachmentDeleteDialog: () => null,
        };
        if (name === '@/features/tickets/ticket-attachment.api') {
            return renderable('src/features/tickets/ticket-attachment.api.ts', {
                '@/features/tickets/student-tickets.utils': { ticketUploadError },
            }, true);
        }
        if (name === 'react-native') return native;
        if (name === '@/components/ui/ActionButton') return { LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock(native.TouchableOpacity, native.Text), ButtonLabel: native.Text };
        if (name === 'sonner-native') return { toast: {} };
        if (name.startsWith('expo-') || name === '@/services/api/axiosClient') return {};
        return require(name);
    } });
    return named ? module.exports : module.exports.default;
}
const Files = renderable('src/features/tickets/components/TicketFiles.tsx');
const attachments = [
    { id: 'own', originalFilename: 'resident.png', sizeBytes: 1024, uploadedById: 'resident' },
    { id: 'staff', originalFilename: 'management.pdf', sizeBytes: 1024, uploadedById: 'manager' },
    { id: 'legacy', originalFilename: 'old.png', sizeBytes: 1024 },
];

test('actual attachment UI exposes deletion only for the uploader, preserving admin defaults', () => {
    const html = renderToStaticMarkup(React.createElement(Files, { files: attachments, onChanged: () => {}, canDelete: f => ownsTicketFile(f, 'resident') }));
    assert.ok(html.includes('Delete resident.png'));
    assert.ok(!html.includes('Delete management.pdf'));
    assert.ok(!html.includes('Delete old.png'));
    assert.equal((html.match(/View \/ download/g) ?? []).length, 3);
    const admin = renderToStaticMarkup(React.createElement(Files, { files: attachments, onChanged: () => {} }));
    assert.equal((admin.match(/>Delete</g) ?? []).length, 3);
});

test('actual conversation hides internal comments and disables sending when closed', () => {
    const Conversation = renderable('src/features/tickets/components/TicketConversation.tsx', {
        '@/features/tickets/ticket.api': {}, '@/providers/AuthProvider': { useAuth: () => ({ session: { userId: 'resident' } }) },
        '@/features/tickets/components/TicketFiles': { __esModule: true, default: Files },
        '@/components/feedback/FeatureInfo': { __esModule: true, default: ({ children }) => React.createElement('p', null, children) },
        '@/features/tickets/components/AttachmentPicker': {
            __esModule: true,
            default: ({ presentation, accentColor, accentBg }) => React.createElement('div', {
                'data-picker': presentation, 'data-accent': accentColor, 'data-tint': accentBg,
            }),
        },
        '@/theme/theme': require('../src/theme/dormly-tokens'),
        '@/features/tickets/hooks/useMyTickets': { useRefreshTicketQueries: () => () => {} },
        '@/features/tickets/student-tickets.utils': require('../src/features/tickets/student-tickets.utils.ts'),
        '@/features/tickets/ticket-workflow.utils': require('../src/features/tickets/ticket-workflow.utils.ts'),
        '@tanstack/react-query': { useQueryClient: () => ({}), useMutation: () => ({ isPending: false }) },
    });
    const ticket = { id: 'ticket', status: 'CLOSED', comments: [
        { id: 'private', internal: true, body: 'Internal staff note' },
        { id: 'public', internal: false, body: 'Public management response', authorId: 'manager', attachments },
    ] };
    const closed = renderToStaticMarkup(React.createElement(Conversation, { ticket, onFileDeleted: () => {} }));
    assert.ok(!closed.includes('Internal staff note'));
    assert.ok(closed.includes('Public management response'));
    assert.match(closed, /data-file="resident.png" data-can-delete="true"/);
    assert.match(closed, /data-file="management.pdf" data-can-delete="false"/);
    assert.doesNotMatch(closed, /data-picker=/);
    assert.ok(closed.includes('textarea disabled'));
    const resolved = renderToStaticMarkup(React.createElement(Conversation, { ticket: { ...ticket, status: 'RESOLVED', allowedActions: ['COMMENT'] }, onFileDeleted: () => {} }));
    assert.ok(!resolved.includes('textarea disabled'));
    assert.match(resolved, /data-picker="issue"/);
    assert.match(resolved, /data-accent="#2563EB" data-tint="#EFF6FF"/);
});
