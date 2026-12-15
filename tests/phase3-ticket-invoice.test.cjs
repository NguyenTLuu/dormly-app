const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
function load(file, mocks = {}) {
    const cache = new Map();
    function read(filename) {
        filename = path.resolve(filename);
        if (cache.has(filename)) return cache.get(filename).exports;
        const module = { exports: {} }; cache.set(filename, module);
        const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
        vm.runInNewContext(source, { module, exports: module.exports, FormData, Blob, fetch: async () => ({ok: true, blob: async () => new Blob(['evidence'], {type: 'image/png'})}), require(name) {
            if (name in mocks) return mocks[name];
            if (name === '@/components/forms/FormSheet') return {__esModule: true, default: ({title, children, footer}) => React.createElement('section', {'data-modal': title}, children, footer)};
            if (name === '@/components/ui/ActionButton') return {__esModule: true, LabeledButton: function LabeledButton({onPress, children, disabled}) { return React.createElement('button', {onClick: onPress, disabled}, require('./helpers/labeled-button-mock.cjs').labeledChildren(children, React.Fragment)); }, ButtonLabel: ({children}) => children, default: ({label, onPress, disabled, colorFamily, colorStyle}) => React.createElement('button', {onClick: onPress, disabled, 'data-family': colorFamily, 'data-style': colorStyle}, label)};
            if (name === '@/components/forms/FormField') return {__esModule: true, default: ({label, value}) => React.createElement('label', null, label, React.createElement('textarea', {value, readOnly: true}))};

            if (name === '@expo/vector-icons') return {Ionicons: () => null};
            if (name === 'react-native-svg') return {__esModule: true, default: () => null, Path: () => null};
            if (name === '@/theme/theme') { const tokens = require('../src/theme/dormly-tokens'); return {...tokens, DormlyTypography: tokens.DormlyTypographyPlatforms.default}; }
            if (name === '@/services/api/axiosClient') { if (mocks['@/services/api/axiosClient']) return mocks['@/services/api/axiosClient']; throw Error('Real transport forbidden in tests'); }
            if (name.startsWith('@/') || name.startsWith('.')) {
                let target = name.startsWith('@/') ? path.resolve('src', name.slice(2)) : path.resolve(path.dirname(filename), name);
                if (!/\.(?:ts|tsx|js|cjs)$/.test(target)) target += fs.existsSync(target + '.ts') ? '.ts' : '.tsx';
                return read(target);
            }
            return require(name);
        } });
        return module.exports;
    }
    return read(file);
}
const plain = value => JSON.parse(JSON.stringify(value));
const util = load('src/features/tickets/ticket-workflow.utils.ts');
const { paymentInput, invoicePaidTime } = load('src/features/invoices/invoice-payment.utils.ts');
const { workflowCommand } = load('src/features/tickets/ticket-command.utils.ts');
const reason = 'The pipe still leaks after repair.';
const draft = action => ({action, reason, priority: 'HIGH', assigneeIds: ['staff'], responseDueAt: '', resolutionDueAt: '', decision: 'APPROVE', requestId: 'review', files: []});
const ticket = action => ({id: 'ticket', version: 7, phase3EnabledAt: '2026-11-16T00:00:00Z', allowedActions: [action]});

test('ticket action permissions come from the API and missing versions cannot submit', () => {
    assert.equal(util.allowsTicket({status: 'OPEN'}, 'START'), false);
    assert.throws(() => workflowCommand({...ticket('START'), allowedActions: []}, false, draft('START')), /no longer/);
    assert.throws(() => workflowCommand({...ticket('START'), version: undefined}, false, draft('START')), /Reload/);
    assert.throws(() => workflowCommand(ticket('ASSIGN'), true, draft('ASSIGN')), /unavailable/);
});
test('start, reject and admin close use source controller status contract with actual reason/version', () => {
    for (const [action, status] of [['START', 'IN_PROGRESS'], ['REJECT', 'REJECTED'], ['ADMIN_CLOSE', 'CLOSED']]) {
        assert.deepEqual(plain(workflowCommand(ticket(action), false, draft(action))), {path: '/api/tickets/ticket/status', method: 'patch', body: {expectedVersion: 7, reason, status}});
    }
});
test('resolution uses resolutionNote, while rework/reopen use reason and reporter multipart routes', () => {
    const file = {id: 'file', uri: 'file:///proof', name: 'proof.png', size: 8, mimeType: 'image/png'};
    const resolve = workflowCommand(ticket('RESOLVE'), false, {...draft('RESOLVE'), files: [file]});
    assert.equal(resolve.body.resolutionNote, reason); assert.equal(resolve.body.note, undefined); assert.equal(resolve.multipart, true); assert.equal(resolve.files[0], file);
    for (const [action, suffix] of [['REQUEST_REWORK', 'request-rework'], ['REQUEST_REOPEN', 'reopen-requests']]) {
        const value = workflowCommand(ticket(action), true, draft(action));
        assert.equal(value.path, '/api/users/me/tickets/ticket/' + suffix); assert.equal(value.body.reason, reason); assert.equal(value.multipart, true);
    }
    const confirm = workflowCommand(ticket('CONFIRM'), true, draft('CONFIRM'));
    assert.deepEqual(plain(confirm.body), {expectedVersion: 7}); assert.equal(confirm.path, '/api/users/me/tickets/ticket/confirm');
});
test('reopening review sends enum decision/reason and requires a staff member for approval', () => {
    const value = workflowCommand(ticket('REVIEW_REOPEN'), false, draft('REVIEW_REOPEN'));
    assert.deepEqual(plain(value.body), {expectedVersion: 7, reason, decision: 'APPROVE', assigneeIds: ['staff']});
    assert.equal(value.path, '/api/tickets/ticket/reopen-requests/review/review');
    assert.throws(() => workflowCommand(ticket('REVIEW_REOPEN'), false, {...draft('REVIEW_REOPEN'), assigneeIds: []}), /at least one/);
    const rejection = workflowCommand(ticket('REVIEW_REOPEN'), false, {...draft('REVIEW_REOPEN'), decision: 'REJECT', assigneeIds: []});
    assert.equal(rejection.body.assigneeIds, undefined);
});
test('reason limits, real local deadlines and blank deadline preservation are enforced', () => {
    for (const reason of ['', 'short', 'x'.repeat(4001)]) assert.throws(() => util.ticketReason(reason), /10 and 4000/);
    assert.equal(util.ticketReason(' ' + reason + ' '), reason);
    assert.throws(() => util.deadlineInput('2026-02-31T10:00'), /valid/);
    assert.throws(() => util.deadlineInput('2026-11-20'), /YYYY/);
    assert.throws(() => workflowCommand(ticket('UPDATE_DEADLINES'), false, draft('UPDATE_DEADLINES')), /at least one/);
    const command = workflowCommand(ticket('UPDATE_DEADLINES'), false, {...draft('UPDATE_DEADLINES'), resolutionDueAt: '2026-11-20T09:30'});
    assert.equal(command.body.responseDueAt, undefined); assert.equal(command.body.resolutionDueAt, new Date('2026-11-20T09:30').toISOString());
});
test('retries reuse the same key, version and payload; changed payloads get a new key', () => {
    const value = workflowCommand(ticket('START'), false, draft('START'));
    const first = util.prepareTicketCommand(value);
    assert.equal(util.prepareTicketCommand(value, first), first);
    assert.equal(util.prepareTicketCommand({...value, body: {...value.body}}, first), first);
    assert.notEqual(util.prepareTicketCommand({...value, body: {...value.body, reason: 'Another validated reason.'}}, first).key, first.key);
    assert.notEqual(util.prepareTicketCommand({...value, body: {...value.body, expectedVersion: 8}}, first).key, first.key);
});
test('command transport sends the preserved idempotency key and multipart JSON without nested ticket wrapper', async () => {
    const calls = []; const saved = {id: 'ticket', version: 8, replayed: true};
    const api = load('src/features/tickets/ticket-workflow.api.ts', {'@/services/api/axiosClient': {axiosClient: {request: async config => { calls.push(config); return {data: {result: saved}}; }}}, 'react-native': {Platform: {OS: 'web'}}});
    const cmd = util.prepareTicketCommand(workflowCommand(ticket('RESOLVE'), false, {...draft('RESOLVE'), files: [{id: 'proof', uri: 'file:///proof', name: 'proof.png', size: 8, mimeType: 'image/png'}]}));
    assert.equal(await api.executeTicketCommand(cmd), saved);
    const call = calls[0]; assert.equal(call.headers['Idempotency-Key'], cmd.key); assert.equal(call.url, '/api/tickets/ticket/resolve');
    assert.deepEqual(JSON.parse(call.data.get('data')), {expectedVersion: 7, resolutionNote: reason}); assert.equal(call.data.getAll('files').length, 1);
    await api.executeTicketCommand(cmd); assert.equal(calls[1].headers['Idempotency-Key'], cmd.key);
});
test('payment validates transfer reference and limits, while cash reference is optional', () => {
    assert.throws(() => paymentInput({method: 'BANK_TRANSFER', reference: ' ', note: ''}), /reference/);
    assert.throws(() => paymentInput({method: 'CASH', reference: 'x'.repeat(101), note: ''}), /100/);
    assert.throws(() => paymentInput({method: 'CASH', reference: '', note: 'x'.repeat(501)}), /500/);
    assert.deepEqual(plain(paymentInput({method: 'CASH', reference: ' ', note: ' '})), {method: 'CASH', reference: null, note: null});
    assert.equal(invoicePaidTime('2026-11-14T03:25:41', 'CASH'), new Date('2026-11-14T03:25:41Z').toLocaleString());
});
test('operator ticket API retains pagination, detail path and multipart comment', async () => {
    const calls = [];
    const api = load('src/features/tickets/operator-ticket.api.ts', {
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url, options) {
                    calls.push([url, plain(options?.params ?? {})]);
                    if (!options) return { data: { result: { id: 't1' } } };
                    const page = options.params.page;
                    return { data: { result: {
                        content: [{ id: `t${page + 1}` }], totalElements: 2, last: page === 1,
                    } } };
                },
                async post(url, body) {
                    calls.push([url, body]);
                },
            },
        },
        'react-native': { Platform: { OS: 'web' } },
    });
    assert.deepEqual(plain(await api.getAdminTickets()), [{ id: 't1' }, { id: 't2' }]);
    assert.deepEqual(plain(await api.getAdminTicketDetail('t1')), { id: 't1' });
    await api.addAdminTicketComment('t1', 'Checked', true, [{ uri: 'file:///test.png', name: 'test.png' }]);
    assert.deepEqual(calls.slice(0, 3), [
        ['/api/tickets', { page: 0, size: 100 }],
        ['/api/tickets', { page: 1, size: 100 }],
        ['/api/tickets/t1', {}],
    ]);
    const [url, form] = calls[3];
    assert.equal(url, '/api/tickets/t1/comments');
    assert.deepEqual(JSON.parse(form.get('data')), { body: 'Checked', internal: true });
    assert.equal(form.get('files').name, 'test.png');
    assert.equal(form.get('files').type, 'image/png');
});

test('payment API calls confirm-payment with evidence and never the removed pay route', async () => {
    const calls = [];
    const {recordInvoicePayment} = load('src/features/invoices/invoice.api.ts', {'@/services/api/axiosClient': {axiosClient: {post: async (...args) => {calls.push(args); return {data: {result: {status: 'PAID'}}};}}}, '@/features/residents/manager-resident.api': {}, 'react-native': {Platform: {OS: 'web'}}});
    const saved = await recordInvoicePayment('invoice', {method: 'BANK_TRANSFER', reference: ' FT123 ', note: ' Verified '});
    assert.equal(saved.status, 'PAID'); assert.equal(calls[0][0], '/api/invoices/invoice/confirm-payment');
    assert.deepEqual(plain(calls[0][1]), {method: 'BANK_TRANSFER', reference: 'FT123', note: 'Verified'});
});

const Box = ({children}) => React.createElement('div', null, children);
const native = {View: Box, Text: ({children}) => React.createElement('span', null, children), TouchableOpacity: ({children, disabled}) => React.createElement('button', {disabled}, children), TextInput: () => null};
const wrap = component => ({__esModule: true, default: component});
function workflowUI(role, allowedActions, callbacks = {}) {
    let mutation;
    const {default: Panel} = load('src/features/tickets/components/TicketWorkflowPanel.tsx', {
        '@/features/users/admin-user.api': {getAdminUsers: async () => []}, '@/features/tickets/ticket-workflow.api': {},
        '@/providers/AuthProvider': {useAuth: () => ({hasRole: (...roles) => roles.includes(role)})},
        '@/features/tickets/components/AttachmentPicker': wrap(Box),
        '@tanstack/react-query': {useQuery: () => ({data: []}), useMutation: options => {mutation = options; return {isPending: false};}},
        'react-native': native, 'sonner-native': {toast: {error: () => {}, success: () => {}}},
    });
    const html = renderToStaticMarkup(React.createElement(Panel, {ticket: {id: 'ticket', status: 'RESOLVED', version: 7, phase3EnabledAt: callbacks.legacy ? null : '2026-11-16T00:00:00Z', allowedActions, cycleNo: callbacks.cycleNo, ...callbacks.ticket}, reporter: role === 'USER', presentation: callbacks.presentation, onChanged: callbacks.changed || (() => {})}));
    return {html, mutation};
}
test('actual workflow UI obeys allowedActions and never exposes admin controls to Staff', () => {
    const staff = workflowUI('STAFF', ['CLAIM', 'ASSIGN', 'UPDATE_PRIORITY', 'UPDATE_DEADLINES']);
    assert.ok(staff.html.includes('Claim ticket')); assert.ok(!staff.html.includes('Assign staff')); assert.ok(!staff.html.includes('Change priority'));
    const admin = workflowUI('ADMIN', ['ASSIGN', 'UPDATE_PRIORITY']);
    assert.ok(admin.html.includes('Assign staff')); assert.ok(admin.html.includes('Change priority')); assert.ok(!admin.html.includes('Submit resolution'));
    const student = workflowUI('USER', ['CONFIRM', 'REQUEST_REWORK']);
    assert.ok(student.html.includes('Confirm completed work')); assert.ok(student.html.includes('Request rework')); assert.ok(!student.html.includes('Request reopening'));
    const studentDetail = workflowUI('USER', ['CONFIRM', 'REQUEST_REWORK'], { presentation: 'student' });
    assert.ok(studentDetail.html.includes('Confirm completed work'));
    assert.ok(studentDetail.html.includes('Request rework'));
    assert.match(studentDetail.html, /data-family="blue" data-style="primary">Confirm completed work/);
    assert.match(studentDetail.html, /data-family="blue" data-style="outline">Request rework/);
    const waiting = workflowUI('USER', [], {
        presentation: 'student',
        cycleNo: 1,
        ticket: { status: 'OPEN', needsReassignment: true, responseDueAt: '2026-12-14T06:58:51' },
    });
    assert.match(waiting.html, /06:58:51 14\/12\/2026/);
    assert.ok(waiting.html.includes('An active staff assignment is required.'));
    assert.ok(waiting.html.includes('No workflow actions are currently available'));
    assert.ok(!studentDetail.html.includes('Request reopening'));
    assert.ok(!studentDetail.html.includes('Assign staff'));
});
test('ticket 409 reloads current permissions without blindly retrying a changed command', async () => {
    let refreshed = 0;
    const {mutation} = workflowUI('STAFF', ['START'], {changed: async () => {refreshed++;}});
    assert.equal(mutation.retry, false);
    await mutation.onError({isAxiosError: true, response: {status: 409}});
    assert.equal(refreshed, 1);
});
test('invoice 409 refreshes evidence and closes the form; mutation has no automatic retry', async () => {
    let mutation, refreshed = 0, closed = 0;
    const {default: Form} = load('src/features/invoices/components/InvoicePaymentForm.tsx', {
        '@/features/invoices/invoice.api': {}, '@/providers/AuthProvider': {useAuth: () => ({hasRole: () => true})},
        '@/components/forms/ManagementFormControls': {ManagementSheet: Box, ManagementInput: () => null},
        '@tanstack/react-query': {useMutation: options => {mutation = options; return {isPending: false};}},
        'react-native': native, 'sonner-native': {toast: {error() {}, success() {}}},
    });
    const html = renderToStaticMarkup(React.createElement(Form, {invoice: {id: 'invoice', status: 'UNPAID', amount: 100}, onClose: () => {closed++;}, onSaved() {}, onConflict: async () => {refreshed++;}}));
    assert.ok(html.includes('Bank transfer')); assert.ok(html.includes('Cash')); assert.equal(mutation.retry, false);
    await mutation.onError({isAxiosError: true, response: {status: 409}});
    assert.equal(refreshed, 1); assert.equal(closed, 1);
});

test('actual timeout recovery replays the original command even after a background refresh changes version/actions', async () => {
    let cursor = 0, options, changed = 0;
    const hooks = [], sent = [];
    const fakeReact = {...React,
        useState(initial) { const index = cursor++; if (!(index in hooks)) hooks[index] = initial; return [hooks[index], next => {hooks[index] = typeof next === 'function' ? next(hooks[index]) : next;}]; },
        useRef(initial) { const index = cursor++; return hooks[index] ??= {current: initial}; },
    };
    const {default: Panel} = load('src/features/tickets/components/TicketWorkflowPanel.tsx', {
        react: fakeReact, '@/features/users/admin-user.api': {}, '@/features/tickets/ticket-workflow.api': {},
        '@/providers/AuthProvider': {useAuth: () => ({session: {userId: 'resident'}, hasRole: role => role === 'USER'})},
        '@/features/tickets/components/AttachmentPicker': wrap(Box),
        '@tanstack/react-query': {useQuery: () => ({data: []}), useMutation: value => {options = value; return {isPending: false, mutate: command => sent.push(command)};}},
        'react-native': {View: 'View', Text: 'Text', TouchableOpacity: 'Button', TextInput: 'Input'},
        'sonner-native': {toast: {error() {}, success() {}}},
    });
    let value = {...ticket('CONFIRM'), status: 'RESOLVED'};
    function render() {cursor = 0; return Panel({ticket: value, reporter: true, onChanged: async () => {changed++;}});}
    function text(element) { if (typeof element === 'string') return element; if (!element?.props) return ''; return [require('./helpers/labeled-button-mock.cjs').labeledChildren(element.props.children)].flat(Infinity).map(text).join(''); }
    function button(element, label) {
        if (!element?.props) return undefined;
        if ((element.type === 'Button' || element.type?.name === 'LabeledButton') && text(element) === label) return element;
        return [element.props.children].flat(Infinity).map(child => button(child, label)).find(Boolean);
    }
    button(render(), 'Confirm completed work').props.onPress();
    button(render(), 'Submit confirm completed work').props.onPress();
    assert.equal(sent.length, 1); assert.equal(sent[0].body.expectedVersion, 7);
    await options.onError({isAxiosError: true}); options.onSettled();
    value = {...value, status: 'CLOSED', version: 8, allowedActions: []};
    button(render(), 'Retry previous submission').props.onPress();
    assert.equal(sent.length, 2); assert.equal(sent[1], sent[0]);
    assert.equal(sent[1].body.expectedVersion, 7); assert.equal(sent[1].key, sent[0].key);
    await options.onSuccess({replayed: true}); options.onSettled();
    assert.equal(changed, 1); assert.equal(button(render(), 'Retry previous submission'), undefined);
});

test('legacy tickets do not expose workflow commands that require migrated processing cycles', () => {
    const user = workflowUI('USER', ['CONFIRM', 'REQUEST_REWORK'], {legacy: true});
    assert.ok(!user.html.includes('>Confirm completed work<')); assert.ok(user.html.includes('older ticket'));
    const admin = workflowUI('ADMIN', ['ASSIGN', 'RESOLVE', 'UPDATE_DEADLINES'], {legacy: true});
    assert.ok(admin.html.includes('>Assign staff<')); assert.ok(!admin.html.includes('>Submit resolution<')); assert.ok(admin.html.includes('migration preflight'));
});


test('manager ticket action presentation preserves allowed commands and processing-cycle context', () => {
    const admin = workflowUI('ADMIN', ['START', 'REJECT', 'ASSIGN', 'UPDATE_PRIORITY', 'UPDATE_DEADLINES'], {presentation: 'manager', cycleNo: 1});
    for (const label of ['Start work', 'Reject ticket', 'Assign staff', 'Change priority', 'Adjust SLA deadlines']) assert.ok(admin.html.includes(label), label);
    assert.ok(admin.html.includes('Processing cycle: 1'));
    assert.ok(!admin.html.includes('Submit resolution'));
    const staff = workflowUI('STAFF', ['START', 'ASSIGN', 'UPDATE_PRIORITY'], {presentation: 'manager'});
    assert.ok(staff.html.includes('Start work'));
    assert.ok(!staff.html.includes('Assign staff'));
    assert.ok(!staff.html.includes('Change priority'));
});


test('START and ASSIGN may omit notes per backend contract; supplied notes and other commands still validate', () => {
    for (const action of ['START', 'ASSIGN']) {
        const empty = workflowCommand(ticket(action), false, {...draft(action), reason: '   ', assigneeIds: []});
        assert.equal(empty.body.reason, undefined);
        assert.equal(empty.body.expectedVersion, 7);
        if (action === 'ASSIGN') assert.deepEqual(Array.from(empty.body.userIds), []);
        for (const reason of ['short', 'x'.repeat(4001)]) assert.throws(() => workflowCommand(ticket(action), false, {...draft(action), reason}), /10 and 4000/);
    }
    for (const action of ['REJECT', 'UPDATE_PRIORITY']) assert.throws(() => workflowCommand(ticket(action), false, {...draft(action), reason: ''}), /10 and 4000/);
});

test('manager actions open a modal, submit through the same command path, and keep timeout recovery inside it', async () => {
    let cursor = 0, options; const hooks = [], sent = [];
    const fakeReact = {...React,
        useState(initial) {const index = cursor++; if (!(index in hooks)) hooks[index] = initial; return [hooks[index], next => {hooks[index] = typeof next === 'function' ? next(hooks[index]) : next;}];},
        useRef(initial) {const index = cursor++; return hooks[index] ??= {current: initial};},
    };
    const {default: Panel} = load('src/features/tickets/components/TicketWorkflowPanel.tsx', {
        react: fakeReact, '@/features/users/admin-user.api': {}, '@/features/tickets/ticket-workflow.api': {},
        '@/providers/AuthProvider': {useAuth: () => ({session: {userId: 'staff'}, hasRole: () => false})},
        '@/features/tickets/components/AttachmentPicker': wrap(Box),
        '@tanstack/react-query': {useQuery: () => ({data: []}), useMutation: value => {options = value; return {isPending: false, mutate: command => sent.push(command)};}},
        'react-native': {View: 'View', Text: 'Text', TouchableOpacity: 'Button', TextInput: 'Input'},
        'sonner-native': {toast: {error() {}, success() {}}},
    });
    let value = {...ticket('START'), status: 'OPEN'};
    const render = () => {cursor = 0; return Panel({ticket: value, presentation: 'manager', onChanged() {}});};
    const nodes = node => {
        if (!React.isValidElement(node)) return [];
        if (node.type?.name === 'TicketWorkflowFields') return nodes(node.type(node.props));
        return [node, ...React.Children.toArray(require('./helpers/labeled-button-mock.cjs').labeledChildren(node.props.children)).flatMap(nodes)];
    };
    assert.ok(!nodes(render()).some(n => n.type?.name === 'TicketActionModal'));
    nodes(render()).find(n => n.type === 'Button' && n.props.accessibilityRole === 'button').props.onPress();
    let modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    assert.equal(modal.props.action, 'START');
    assert.ok(!nodes(render()).some(n => n.props.children === 'Submit start work'));
    modal.props.onClose(); assert.ok(!nodes(render()).some(n => n.type?.name === 'TicketActionModal'));
    nodes(render()).find(n => n.type === 'Button' && n.props.accessibilityRole === 'button').props.onPress();
    modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    nodes(modal).find(n => n.props.label === 'Reason (optional)').props.onChangeText('short');
    modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    modal.props.onSubmit(); assert.equal(sent.length, 0);
    modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    assert.ok(modal.props.error, 'validation failure is visible inside the modal');
    nodes(modal).find(n => n.props.label === 'Reason (optional)').props.onChangeText('');
    modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    modal.props.onSubmit(); assert.equal(sent.length, 1); assert.equal(sent[0].body.status, 'IN_PROGRESS');
    await options.onError({isAxiosError: true}); options.onSettled();
    value = {...value, version: 8, allowedActions: []};
    modal = nodes(render()).find(n => n.type?.name === 'TicketActionModal');
    assert.ok(modal.props.recovery); assert.equal(modal.props.busy, true);
    modal.props.onClose(); assert.ok(!nodes(render()).some(n => n.type?.name === 'TicketActionModal'));
    const retry = nodes(render()).find(n => (n.type === 'Button' || n.type?.name === 'LabeledButton') && nodes(n).some(child => child.props.children === 'Retry previous submission'));
    assert.ok(retry, 'closing an uncertain modal keeps recovery available in the panel');
    retry.props.onPress(); assert.equal(sent.length, 2); assert.equal(sent[1], sent[0]);
    await options.onSuccess({replayed: true}); options.onSettled();
    assert.ok(!nodes(render()).some(n => n.type?.name === 'TicketActionModal'));
});
