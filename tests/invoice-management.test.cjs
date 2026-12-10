const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const React = require('react');
const tokens = require('../src/constants/dormly-tokens');
const {renderToStaticMarkup} = require('react-dom/server');
function loader(mocks = {}) {
    const cache = new Map();
    return function load(file) {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = {exports: {}}; cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
        vm.runInNewContext(code, {module, exports: module.exports, Date, require(name) {
            if (name === '@/components/SelectionControls') return require('./helpers/filter-chip-mock.cjs');
            if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
            if (name === '@/constants/theme') return { ...tokens, DormlyTypography: tokens.DormlyTypographyPlatforms.default };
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
const {selectInvoices, invoiceOverview, billingMonth, invoiceDate, localBillingMonth} = load('src/utils/invoice-management.ts');
const {invoiceStatus} = load('src/utils/student-services.ts');
const now = Date.parse('2026-11-16T08:00:00Z');
const records = [
    {id: 'late', studentName: 'Resident Late', roomName: 'A101', blockName: 'Block A', amount: 1200000, status: 'UNPAID', month: '2026-11', dueDate: '2026-11-10T00:00:00Z', feeCategory: 'ROOM_RENT'},
    {id: 'open', studentName: 'Resident Open', roomName: 'A102', amount: 200000, status: 'UNPAID', month: '2026-12', dueDate: '2026-12-20T00:00:00Z', feeCategory: 'WATER'},
    {id: 'paid', studentName: 'Resident Paid', roomName: 'B201', amount: 800000, status: 'PAID', month: '2026-10', dueDate: '2026-10-10T00:00:00Z', feeCategory: 'ROOM_RENT', paymentReference: 'BANK-123'},
    {id: 'explicit', studentName: 'Resident Overdue', amount: 100000, status: ' overdue ', month: '2026-11', dueDate: 'invalid', feeCategory: 'SERVICE'},
];
const ids = rows => Array.from(rows, row => row.id);
const plain = value => JSON.parse(JSON.stringify(value));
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
function media(width, fontScale) {
    const native = {View: 'View', Text: 'Text', TouchableOpacity: 'Button', useWindowDimensions: () => ({width, height: 844, fontScale})};
    return loader({'react-native': native, '@expo/vector-icons': {Ionicons: 'Icon'}})('src/components/admin/invoices/InvoiceUi.tsx');
}
test('status tabs use equal cells on normal phones and wrap on narrow or larger-text displays', () => {
    for (const [width, scale, narrow] of [[390, 1, false], [320, 1, true], [390, 1.4, true]]) {
        const {InvoiceFilters} = media(width, scale); let selected;
        const elements = descendants(InvoiceFilters({selected: 'ALL', counts: {ALL: 4, UNPAID: 1, PAID: 1, OVERDUE: 2}, onChange: value => {selected = value;}}));
        const buttons = elements.filter(item => item.type === 'Pressable');
        assert.equal(buttons.length, 4); assert.equal(buttons[0].props.accessibilityState.selected, true);
        assert.equal(buttons[3].props.style.width, narrow ? '48%' : undefined);
        assert.equal(buttons[3].props.accessibilityRole, 'radio');
        buttons[3].props.onPress(); assert.equal(selected, 'OVERDUE');
        assert.equal(buttons[3].props.accessibilityLabel, 'Overdue invoices, 2');
    }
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
            'react-native': {View: 'View', Text: 'Text', TouchableOpacity: 'Button', TextInput: 'Input', RefreshControl: 'Refresh', useWindowDimensions: () => ({width: 390, fontScale: 1})},
            '@/components/KeyboardAwareScrollView': {KeyboardAwareScrollView: 'Scroll'},
            '@/api/adminApi': {}, '@/components/admin': {AdminHeader: 'Header'},
            'expo-router': {useRouter: () => ({push: value => navigated.push(value)}), useIsFocused: () => true, useFocusEffect() {}},
            '@expo/vector-icons': {Ionicons: 'Icon'},
            '@tanstack/react-query': {useQuery: options => ({data: options.queryKey[0] === 'admin-invoices' ? records : [], refetch() {}}), useQueryClient: () => ({}), useMutation: () => ({isPending: false})},
            'sonner-native': {toast: {}},
        };
        const {default: Screen} = loader(mocks)('src/components/admin/InvoiceManagementScreen.tsx');
        function render() {cursor = 0; return descendants(Screen({}));}
        function rows(elements) {return elements.filter(item => item.type === 'Button' && item.props.accessibilityLabel?.startsWith('Open '));}
        let elements = render(); assert.equal(rows(elements).length, 4);
        elements.find(item => item.props.accessibilityLabel === 'Overdue invoices, 2').props.onPress();
        elements = render(); assert.equal(rows(elements).length, 2);
        elements.find(item => item.props.accessibilityLabel === 'Search invoices').props.onChangeText('A101');
        elements = render(); assert.equal(rows(elements).length, 1);
        rows(elements)[0].props.onPress(); assert.equal(navigated[0].params.id, 'late');
        assert.equal(navigated[0].pathname, '/admin-details/invoices/[id]');
    } finally {Date.now = frozen;}
});
const Box = ({children}) => React.createElement('div', null, children);
const native = {View: Box, Text: ({children}) => React.createElement('span', null, children), TouchableOpacity: Box};
test('receipt view preserves billing facts and shows saved payment evidence without QR payment claims', () => {
    const {default: Content} = loader({'react-native': native, '@expo/vector-icons': {Ionicons: () => null}})('src/components/admin/invoices/InvoiceDetailContent.tsx');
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
