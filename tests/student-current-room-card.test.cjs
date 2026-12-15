const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const theme = require('../src/theme/dormly-tokens');
const { formatVnd } = require('../src/features/account/student-services.utils.ts');
const invoiceBilling = require('../src/features/invoices/invoice-billing.utils.ts');

const source = readFileSync('src/features/room-assignments/components/StudentCurrentRoomCard.tsx', 'utf8');
const { outputText } = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
});

function renderMetrics(width, fontScale = 1) {
    const exports = {};
    const imports = {
        'react/jsx-runtime': require('react/jsx-runtime'),
        'react-native': {
            View: 'View',
            Text: 'Text',
            StyleSheet: { create: (styles) => styles },
            useWindowDimensions: () => ({ width, fontScale }),
        },
        'react-native-svg': { default: 'Svg', Defs: 'Defs', LinearGradient: 'LinearGradient', Path: 'Path', Stop: 'Stop' },
        'expo-image': { Image: 'Image' },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/assets/icons/door-icon.png': 1,
        '@/components/ui/ActionButton': { LabeledButton: 'Button' },
        '@/components/ui/SectionCard': { default: 'Card' },
        '@/components/data-display/DetailFacts': { FactDivider: 'FactDivider' },
        '@/theme/theme': theme,
        '@/features/account/hooks/useStudentServiceQuery': {
            useStudentServiceQuery: () => ({
                isSuccess: true,
                data: [{ roomAssignmentId: 'active', month: '2026-12', amount: 250000 }],
            }),
        },
        '@/features/account/student-services.utils': { formatVnd },
        '@/features/invoices/invoice-billing.utils': invoiceBilling,
        '@/features/invoices/invoice-management.utils': { localBillingMonth: () => '2026-12' },
        '@/features/invoices/invoices.keys': { invoiceKeys: { studentList: 'studentList' } },
        '@/features/invoices/student-invoice.api': { getMyInvoices() {} },
    };
    runInNewContext(outputText, {
        exports,
        require(id) {
            assert.ok(Object.hasOwn(imports, id), `Missing mock for ${id}`);
            return imports[id];
        },
    });
    const tree = exports.default({
        room: { hasCurrentRoom: true, assignmentId: 'active', roomName: 'Room 102', capacity: 4 },
        occupancy: 1,
        loading: false,
        error: false,
        onOpenStay() {},
    });
    const metrics = tree.props.children.at(-1);
    const [occupancy, divider, billing] = metrics.props.children;
    return { metrics, occupancy, divider, billing };
}

test('Current Room assigns native flex space to both metric columns and Billing text', () => {
    const { metrics, occupancy, divider, billing } = renderMetrics(411);
    assert.match(metrics.props.className, /\bflex-row\b/);
    const billingStyle = Object.assign({}, ...billing.props.style);
    assert.equal(occupancy.props.style.flexBasis, 0);
    assert.equal(occupancy.props.style.flexGrow, 1);
    assert.equal(billingStyle.flexBasis, 0);
    assert.equal(billingStyle.flexGrow, 1.2);
    assert.equal(divider.props.stacked, false);
    const [, billingText] = billing.props.children;
    const [label, amount] = billingText.props.children;
    assert.equal(billingText.props.style.flexGrow, 1);
    assert.equal(label.props.children[0].props.children, 'Billing');
    assert.equal(amount.props.children, formatVnd(250000));
});

test('Current Room metrics use their content height on narrow screens and at larger font sizes', () => {
    for (const [width, fontScale] of [[359, 1], [411, 1.5]]) {
        const { metrics, occupancy, divider, billing } = renderMetrics(width, fontScale);
        assert.doesNotMatch(metrics.props.className, /\bflex-row\b/);
        assert.equal(occupancy.props.style, undefined);
        assert.equal(billing.props.style, undefined);
        assert.equal(divider.props.stacked, true);
    }
});
