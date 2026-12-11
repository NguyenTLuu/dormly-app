const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');

function screen(item, flags = {}) {
    const calls = [];
    const query = {
        data: item,
        refetch: () => calls.push('refresh'),
        ...flags,
    };
    const mocks = {
        '@/components/ui/ActionButton': { LabeledButton: 'Button', ButtonLabel: 'Text' },
        'react/jsx-runtime': require('react/jsx-runtime'),
        'react-native': {
            View: 'View',
            Text: 'Text',
            TouchableOpacity: 'Button',
        },
        'expo-router': {
            useRouter: () => ({ push: (route) => calls.push(route) }),
            useLocalSearchParams: () => ({ id: 'invoice-1' }),
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { userId: 'resident', fullName: 'Resident fallback' },
            }),
        },
        '@/features/invoices/student-invoice.api': {
            getMyInvoice: (...args) => calls.push(args),
        },
        '@/features/account/hooks/useStudentServiceQuery': {
            useStudentServiceQuery: (key, fn) => {
                calls.push(Array.from(key));
                fn();
                return query;
            },
        },
        '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
        '@/features/invoices/invoice-billing.utils': require('../src/features/invoices/invoice-billing.utils.ts'),
        '@/features/invoices/invoice-payment.utils': require('../src/features/invoices/invoice-payment.utils.ts'),
        '@/components/feedback/FeatureInfo': { __esModule: true, default: 'Guidance' },
        '@/features/invoices/components/InvoicePaymentEvidence': {
            __esModule: true,
            default: 'Evidence',
        },
        '@/features/account/components/ServicePage': {
            __esModule: true,
            default: 'Page',
            ServiceState: 'State',
        },
        '@/features/invoices/components/StudentInvoiceStatusBadge': {
            InvoiceStatusBadge: 'Badge',
        },
    };
    const module = { exports: {} };
    const code = ts.transpileModule(
        fs.readFileSync(
            'src/features/invoices/screens/StudentInvoiceDetailScreen.tsx',
            'utf8'
        ),
        {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
            },
        }
    ).outputText;
    vm.runInNewContext(code, {
        module,
        exports: module.exports,
        require: (name) => {
            const queryModule = loadQueryKeyModule(name);
            if (queryModule) return queryModule;
            assert.ok(name in mocks, name);
            return mocks[name];
        },
    });
    const nodes = [];
    function walk(node) {
        if (!React.isValidElement(node)) return;
        if (typeof node.type === 'function') return walk(node.type(node.props));
        nodes.push(node);
        React.Children.forEach(node.props.children, walk);
    }
    walk(module.exports.default());
    return {
        nodes,
        calls,
        text: nodes
            .filter((n) => n.type === 'Text')
            .flatMap((n) => [n.props.children].flat(Infinity))
            .join(' '),
    };
}

for (const status of ['UNPAID', 'PAID'])
    test(`Compact invoice details retain all data and payment behavior for ${status}`, () => {
        const item = {
            id: 'invoice-1',
            feeCategory: 'ROOM_RENT',
            status,
            amount: 1200000,
            month: '2026-11',
            roomName: 'Room 101',
            studentName: 'Nguyễn Thị Ánh',
            dueDate: '2026-12-10',
            notes: 'Long invoice note',
            paidAt: status === 'PAID' ? '2026-11-22T12:00:00Z' : undefined,
            paymentMethod: 'CASH',
        };
        const state = screen(item);
        for (const value of [
            'Room Rent',
            'Billing month',
            '2026-11',
            'Room 101',
            'Nguyễn Thị Ánh',
            'Due',
            'Long invoice note',
            'invoice-1',
        ])
            assert.ok(state.text.includes(value), value);
        assert.deepEqual(state.calls, [
            ['invoice', 'invoice-1'],
            ['invoice-1', 'resident'],
        ]);
        assert.equal(
            state.nodes.find((n) => n.type === 'Evidence').props.invoice,
            item
        );
        const button = state.nodes.find((n) => n.type === 'Button');
        assert.equal(Boolean(button), status === 'UNPAID');
        if (button) {
            button.props.onPress();
            assert.equal(
                state.calls.at(-1).pathname,
                '/student/services/invoices/payment/[id]'
            );
            assert.equal(state.calls.at(-1).params.id, item.id);
        }
        state.nodes.find((n) => n.type === 'Page').props.onRefresh();
        assert.equal(state.calls.at(-1), 'refresh');
        assert.equal(state.text.includes('Paid'), status === 'PAID');
    });

test('Invoice loading, refresh failure and unavailable states remain intact', () => {
    const state = screen(null, { isLoading: true, isError: true });
    const states = state.nodes.filter((n) => n.type === 'State');
    assert.deepEqual(
        states.map((n) => n.props.title),
        [
            'Loading invoice...',
            'Could not refresh invoice',
            'Invoice unavailable',
        ]
    );
    states[1].props.retry();
    assert.equal(state.calls.at(-1), 'refresh');
    assert.equal(
        state.nodes.some((n) => n.type === 'Button'),
        false
    );
});
