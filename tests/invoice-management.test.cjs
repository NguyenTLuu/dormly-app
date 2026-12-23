const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
const {renderToStaticMarkup} = require('react-dom/server');
function loader(mocks = {}) {
    const cache = new Map();
    return function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = {exports: {}}; cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
        vm.runInNewContext(code, {module, exports: module.exports, Date, require(name) {
            if (name === '@/components/forms/SelectionControls') return mocks[name] ?? require('./helpers/filter-chip-mock.cjs');
            if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
            if (name === '@/theme/theme') return { ...tokens, DormlyTypography: tokens.DormlyTypographyPlatforms.default };
            if (name.startsWith('@/') || name.startsWith('.')) {
                const target = name.startsWith('@/') ? path.resolve('src', name.slice(2)) : path.resolve(path.dirname(file), name);
                return load(target + (fs.existsSync(target + '.ts') ? '.ts' : '.tsx'));
            }
            return require(name);
        }});
        return module.exports;
    };
}
const load = loader();
const {selectInvoices, invoiceOverview, billingMonth, invoiceDate, localBillingMonth} = load('src/features/invoices/invoice-management.utils.ts');
const {invoiceStatus} = load('src/features/invoices/invoice-billing.utils.ts');
const now = Date.parse('2026-11-16T08:00:00Z');
const records = [
    {id: 'late', studentName: 'Resident Late', roomName: 'A101', blockName: 'Block A', amount: 1200000, status: 'UNPAID', month: '2026-11', dueDate: '2026-11-10T00:00:00Z', feeCategory: 'ROOM_RENT'},
    {id: 'open', studentName: 'Resident Open', roomName: 'A102', amount: 200000, status: 'UNPAID', month: '2026-12', dueDate: '2026-12-20T00:00:00Z', feeCategory: 'WATER'},
    {id: 'paid', studentName: 'Resident Paid', roomName: 'B201', amount: 800000, status: 'PAID', month: '2026-10', dueDate: '2026-10-10T00:00:00Z', feeCategory: 'ROOM_RENT', paymentReference: 'BANK-123'},
    {id: 'explicit', studentName: 'Resident Overdue', amount: 100000, status: ' overdue ', month: '2026-11', dueDate: 'invalid', feeCategory: 'SERVICE'},
];
const ids = rows => Array.from(rows, row => row.id);
const plain = value => JSON.parse(JSON.stringify(value));

test('invoice entries export feature screens and Staff keeps its own back callback', () => {
    const management = () => null;
    const operatorDetail = () => null;
    const studentList = () => null;
    const studentDetail = () => null;
    const payment = () => null;
    let backs = 0;
    const module = screen => ({ __esModule: true, default: screen });
    const entry = loader({
        '@/features/invoices/screens/InvoiceManagementScreen': module(management),
        '@/features/invoices/screens/OperatorInvoiceDetailScreen': module(operatorDetail),
        '@/features/invoices/screens/MyInvoicesScreen': module(studentList),
        '@/features/invoices/screens/StudentInvoiceDetailScreen': module(studentDetail),
        '@/features/invoices/screens/InvoicePaymentScreen': module(payment),
        'expo-router': { useRouter: () => ({ back: () => backs++ }) },
    });
    assert.equal(entry('src/app/operations/invoices/index.tsx').default().type, management);
    assert.equal(entry('src/app/admin-details/invoices/[id].tsx').default, operatorDetail);
    assert.equal(entry('src/app/student-services/invoices/index.tsx').default, studentList);
    assert.equal(entry('src/app/student-services/invoices/[id].tsx').default, studentDetail);
    assert.equal(entry('src/app/student-services/invoices/payment/[id].tsx').default, payment);
    const staffList = entry('src/app/admin-details/invoices/index.tsx').default();
    assert.equal(staffList.type, management);
    assert.equal(backs, 0);
    staffList.props.onBack();
    assert.equal(backs, 1);
});

test('operator invoice creation keeps its payload and assignment labels use the existing sources', async () => {
    const calls = [];
    const assignment = { id: 'a', userId: 'u', roomNodeId: 'r' };
    const api = loader({
        '@/services/api/axiosClient': {
            axiosClient: {
                async get(url) {
                    calls.push(url);
                    const result = url === '/api/room-assignments'
                        ? [assignment]
                        : [{ id: 'r', name: 'R101' }];
                    return { data: { result } };
                },
                async post(...args) {
                    calls.push(args);
                },
            },
        },
        '@/features/residents/manager-resident.api': {
            async getResidentDirectory() {
                calls.push('resident-directory');
                return [{ id: 'u', fullName: 'Resident' }];
            },
        },
    })('src/features/invoices/invoice.api.ts');
    const options = await api.getInvoiceAssignmentOptions();
    assert.deepEqual(plain(options), [
        { ...assignment, residentName: 'Resident', roomName: 'R101' },
    ]);
    const input = { roomAssignmentId: 'a', feeCategory: 'WATER', amount: 50000, month: '2026-11' };
    await api.createAdminInvoice(input);
    assert.deepEqual(calls, [
        '/api/room-assignments',
        'resident-directory',
        '/api/building-nodes',
        ['/api/invoices', input],
    ]);
});

test('status tabs separate overdue unpaid records while paid past-due records remain paid', () => {
    assert.deepEqual(ids(selectInvoices(records, 'UNPAID', '', 'DUE_SOON', now)), ['open']);
    assert.deepEqual(ids(selectInvoices(records, 'OVERDUE', '', 'DUE_SOON', now)), ['late', 'explicit']);
    assert.deepEqual(ids(selectInvoices(records, 'PAID', '', 'DUE_SOON', now)), ['paid']);
    assert.equal(selectInvoices(records, 'ALL', '', 'DUE_SOON', now).length, 4);
    assert.equal(invoiceStatus({status: ' paid ', dueDate: '2020-01-01'}, now), 'PAID');
});
test('filter counts and financial totals use the same normalized status as invoice cards', () => {
    assert.deepEqual(plain(invoiceOverview(records, now)), {counts: {ALL: 4, UNPAID: 1, PAID: 1, OVERDUE: 2}, outstanding: 1500000, collected: 800000, overdue: 1300000});
});
test('search and sort compose with status without mutating the API list', () => {
    const original = records.map(row => row.id);
    assert.deepEqual(ids(selectInvoices(records, 'ALL', 'bank-123', 'DUE_SOON', now)), ['paid']);
    assert.deepEqual(ids(selectInvoices(records, 'OVERDUE', 'block a', 'DUE_SOON', now)), ['late']);
    assert.deepEqual(ids(selectInvoices(records, 'ALL', 'DEC', 'NEWEST', now)), ['open']);
    assert.deepEqual(ids(selectInvoices(records, 'ALL', '', 'AMOUNT_DESC', now)), ['late', 'paid', 'open', 'explicit']);
    assert.deepEqual(ids(selectInvoices(records, 'ALL', '', 'NEWEST', now)), ['open', 'explicit', 'late', 'paid']);
    assert.deepEqual(records.map(row => row.id), original);
});
test('missing/invalid dates are safe, sort last and do not fabricate an overdue state', () => {
    assert.equal(invoiceDate('invalid'), 'Not set');
    assert.equal(invoiceStatus({status: 'UNPAID', dueDate: 'invalid'}, now), 'UNPAID');
    assert.equal(invoiceDate(undefined), 'Not set');
    assert.equal(billingMonth('2026-13'), '2026-13');
    assert.equal(localBillingMonth(new Date(2026, 0, 1, 0, 1)), '2026-01');
});
function descendants(element, output = []) {
    if (!element?.props) return output;
    if (typeof element.type === 'function') return descendants(element.type(element.props), output);
    output.push(element);
    [element.props.children].flat(Infinity).forEach(child => descendants(child, output));
    return output;
}
const jsx = require('react/jsx-runtime');
function invoiceUi() {
    const native = {View: 'View', Text: 'Text', ScrollView: 'ScrollView', Pressable: 'Pressable', TouchableOpacity: 'Button'};
    const mocks = {'react-native': native, '@expo/vector-icons': {Ionicons: 'Icon'}, react: {...React, useState: (value) => [value, () => {}]}};
    const load = loader(mocks);
    mocks['@/components/forms/SelectionControls'] = load('src/components/forms/SelectionControls.tsx');
    return load('src/features/invoices/components/invoices/InvoiceUi.tsx');
}
test('status chips scroll in one horizontal row at their natural width', () => {
    const {InvoiceFilters} = invoiceUi();
    let selected;
    const strip = InvoiceFilters({selected: 'ALL', counts: {ALL: 4, UNPAID: 1, PAID: 1, OVERDUE: 2}, onChange: value => {selected = value;}});
    assert.equal(strip.type, 'ScrollView');
    assert.equal(strip.props.horizontal, true);
    assert.equal(strip.props.accessibilityRole, 'radiogroup');
    assert.equal(strip.props.contentContainerStyle.gap, 8);
    assert.equal(strip.props.children.length, 4);
    const buttons = descendants(strip).filter(item => item.type === 'Pressable');
    assert.equal(buttons.length, 4);
    assert.equal(buttons[0].props.accessibilityState.selected, true);
    for (const button of buttons) {
        const [target, cell] = button.props.style({ pressed: false });
        assert.equal(cell, undefined);
        assert.equal(target.minHeight, 48);
        assert.equal(button.props.children.props.style.minHeight, 32);
        assert.equal(button.props.children.props.style.paddingHorizontal, 12);
    }
    assert.equal(buttons[3].props.accessibilityRole, 'radio');
    buttons[3].props.onPress();
    assert.equal(selected, 'OVERDUE');
    assert.equal(buttons[3].props.accessibilityLabel, 'Overdue invoices, 2');
});
test('actual management screen wires status filters, search, sort and invoice navigation correctly', () => {
    let cursor = 0; const hooks = [], navigated = [];
    const fakeReact = {...React, useCallback: fn => fn, useEffect() {},
        useState(initial) {const index = cursor++; if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial; return [hooks[index], next => {hooks[index] = typeof next === 'function' ? next(hooks[index]) : next;}];},
        useRef(initial) {const index = cursor++; return hooks[index] ??= {current: initial};},
    };
    const frozen = Date.now; Date.now = () => now;
    try {
        const mocks = {react: fakeReact,
            'react-native': {View: 'View', Text: 'Text', ScrollView: 'FilterScroll', TouchableOpacity: 'Button', TextInput: 'Input', RefreshControl: 'Refresh', useWindowDimensions: () => ({width: 390, fontScale: 1})},
            '@/components/forms/KeyboardAwareScrollView': {KeyboardAwareScrollView: 'Scroll'},
            '@/features/invoices/invoice.api': {}, '@/components/layout/header/AdminHeader': { __esModule: true, default: 'Header' },
            '@/providers/AuthProvider': {
                useAuth: () => ({ session: { userId: 'billing-admin', roles: ['ADMIN'] } }),
            },
            'expo-router': {useRouter: () => ({push: value => navigated.push(value)}), useIsFocused: () => true, useFocusEffect() {}},
            '@expo/vector-icons': {Ionicons: 'Icon'},
            '@tanstack/react-query': {useQuery: options => ({data: options.queryKey[0] === 'admin-invoices' ? records : [], refetch() {}}), useQueryClient: () => ({}), useMutation: () => ({isPending: false})},
            'sonner-native': {toast: {}},
        };
        const {default: Screen} = loader(mocks)('src/features/invoices/screens/InvoiceManagementScreen.tsx');
        function render() {cursor = 0; return descendants(Screen({}));}
        function rows(elements) {return elements.filter(item => item.type === 'Button' && item.props.accessibilityLabel?.startsWith('Open '));}
        let elements = render(); assert.equal(rows(elements).length, 4);
        elements.find(item => item.props.accessibilityLabel === 'Overdue invoices, 2').props.onPress();
        elements = render(); assert.equal(rows(elements).length, 2);
        elements.find(item => item.props.accessibilityLabel === 'Search invoices').props.onChangeText('A101');
        elements = render(); assert.equal(rows(elements).length, 1);
        rows(elements)[0].props.onPress(); assert.equal(navigated[0].params.id, 'late');
        assert.equal(navigated[0].pathname, '/operations/invoices/[id]');
    } finally {Date.now = frozen;}
});
const Box = ({children}) => React.createElement('div', null, children);
const native = {View: Box, Text: ({children}) => React.createElement('span', null, children), TouchableOpacity: Box};
test('receipt view preserves billing facts and shows saved payment evidence without QR payment claims', () => {
    const {default: Content} = loader({'react-native': native, '@expo/vector-icons': {Ionicons: () => null}})('src/features/invoices/components/invoices/InvoiceDetailContent.tsx');
    const invoice = {...records[2], paymentMethod: 'BANK_TRANSFER', paymentReference: 'BANK-123', confirmedByName: 'Verified Staff', paymentNote: 'Matched bank statement', paidAt: '2026-11-16T03:00:00'};
    const html = renderToStaticMarkup(jsx.jsx(Content, {invoice}));
    for (const value of ['Resident Paid', 'B201', 'Payment received', 'Bank transfer', 'BANK-123', 'Verified Staff', 'Matched bank statement', 'Invoice reference']) assert.ok(html.includes(value), value);
    assert.ok(!html.includes('qrserver')); assert.ok(!html.includes('Not recorded'));
});

test('due-soon sort puts outstanding bills before paid records, without changing other sort choices', () => {
    assert.deepEqual(ids(selectInvoices(records, 'ALL', '', 'DUE_SOON', now)), ['late', 'open', 'explicit', 'paid']);
});
test('an unpaid bill moves between status tabs and counts after its due time passes', () => {
    const item = {...records[1], dueDate: '2026-11-16T08:00:00Z'};
    assert.equal(selectInvoices([item], 'UNPAID', '', 'DUE_SOON', now).length, 1);
    assert.equal(selectInvoices([item], 'OVERDUE', '', 'DUE_SOON', now + 60000).length, 1);
    assert.equal(invoiceOverview([item], now + 60000).counts.UNPAID, 0);
    assert.equal(invoiceOverview([item], now + 60000).counts.OVERDUE, 1);
});
