const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
    vm = require('node:vm'),
    ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
const { resolveButtonColors } = require('../src/theme/button-colors.ts');

function harness(
    file = 'src/features/tickets/components/TicketActionModal.tsx'
) {
    const states = new Map();
    let current, cursor;
    const mocks = {
        react: {
            ...React,
            useState(initial) {
                const slots = states.get(current),
                    index = cursor++;
                if (!(index in slots))
                    slots[index] =
                        typeof initial === 'function' ? initial() : initial;
                return [
                    slots[index],
                    (next) => {
                        slots[index] =
                            typeof next === 'function'
                                ? next(slots[index])
                                : next;
                    },
                ];
            },
        },
        '@/components/ui/ActionButton': { __esModule: true, default: 'Action' },
        '@/components/forms/FormField': { __esModule: true, default: 'Field' },
        '@/components/forms/FormSheet': { __esModule: true, default: 'Sheet' },
        '@/features/tickets/student-tickets.utils': { ticketTime: (value) => value },
        '@/theme/theme': {
            ...tokens,
            resolveButtonColors,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        'react-native': {
            View: 'View',
            Text: 'Text',
            TouchableOpacity: 'Button',
            Image: 'Image',
            useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
        },
    };
    const module = { exports: {} };
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
    }).outputText;
    vm.runInNewContext(output, {
        module,
        exports: module.exports,
        require(name) {
            if (name === 'react/jsx-runtime') return require(name);
            if (name === '@/utils/date-time-input') return require('../src/utils/date-time-input.ts');
            if (name === '@/components/forms/DateTimeFields')
                return { __esModule: true, default: harness('src/components/forms/DateTimeFields.tsx').default };
            assert.ok(name in mocks, name);
            return mocks[name];
        },
    });
    return {
        ...module.exports,
        render(fn, props) {
            current = fn;
            cursor = 0;
            if (!states.has(fn)) states.set(fn, []);
            return fn(props);
        },
    };
}
const nodes = (node) =>
    React.isValidElement(node)
        ? node.type?.name === 'DateTimeFields'
            ? nodes(node.type(node.props))
            : [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
const text = (node) =>
    typeof node === 'string' || typeof node === 'number'
        ? String(node)
        : React.isValidElement(node)
          ? React.Children.toArray(node.props.children).map(text).join('')
          : '';
const users = [
    {
        id: 'manager',
        fullName: 'Nguyễn Văn An',
        email: 'an@example.com',
        roles: ['ROLE_ADMIN'],
    },
    {
        id: 'staff',
        fullName: 'Lê Minh',
        email: 'minh@example.com',
        roles: ['STAFF'],
    },
];

test('staff search and collapsed groups retain selections and emit full IDs for multi-select/clear', () => {
    const h = harness();
    let selected = ['manager'];
    const props = () => ({
        users,
        selected,
        onChange: (next) => {
            selected = Array.from(next);
        },
        disabled: false,
        loading: false,
        error: false,
        onRetry() {},
    });
    let tree = h.render(h.TicketStaffPicker, props());
    nodes(tree)
        .find((n) => n.props.accessibilityLabel === 'Staff (1)')
        .props.onPress();
    tree = h.render(h.TicketStaffPicker, props());
    assert.ok(
        !nodes(tree).some(
            (n) => n.props.accessibilityLabel === 'Lê Minh, minh@example.com'
        )
    );
    assert.deepEqual(selected, ['manager']);
    nodes(tree)
        .find((n) => n.props.accessibilityLabel === 'Staff (1)')
        .props.onPress();
    tree = h.render(h.TicketStaffPicker, props());
    nodes(tree)
        .find((n) => n.props.accessibilityLabel === 'Lê Minh, minh@example.com')
        .props.onPress();
    assert.deepEqual(selected, ['manager', 'staff']);
    nodes(tree)
        .find((n) => n.type === 'Field')
        .props.onChangeText('minh@example.com');
    tree = h.render(h.TicketStaffPicker, props());
    assert.ok(
        !nodes(tree).some((n) => n.props.accessibilityLabel === 'Manager (1)')
    );
    assert.deepEqual(selected, ['manager', 'staff']);
    nodes(tree)
        .find((n) => n.props.label === 'Clear staff selection')
        .props.onPress();
    assert.deepEqual(selected, []);
});

test('staff avatar uses Unicode name initials when absent or when loading an avatar fails', () => {
    const h = harness();
    assert.equal(h.staffInitials('  Nguyễn Văn An '), 'NA');
    assert.equal(h.staffInitials('Minh'), 'M');
    assert.equal(h.staffInitials(''), '?');
    let tree = h.render(h.TicketStaffPicker, {
        users,
        selected: [],
        disabled: false,
        onChange() {},
        loading: false,
        error: false,
        onRetry() {},
    });
    const avatar = nodes(tree).find((n) => n.type?.name === 'StaffAvatar');
    assert.equal(text(h.render(avatar.type, avatar.props)), 'NA');
    const props = {
        user: { ...users[0], avatar: 'https://example.com/avatar.png' },
    };
    tree = h.render(avatar.type, props);
    nodes(tree)
        .find((n) => n.type === 'Image')
        .props.onError();
    assert.equal(text(h.render(avatar.type, props)), 'NA');
});

test('priority choices remain single-select radio options, return canonical values and expose disabled state', () => {
    const h = harness();
    let value = 'MEDIUM';
    const props = () => ({
        value,
        disabled: false,
        onChange: (next) => {
            value = next;
        },
    });
    let tree = h.render(h.TicketPriorityPicker, props());
    let options = nodes(tree).filter(
        (n) => n.props.accessibilityRole === 'radio'
    );
    assert.equal(options.length, 4);
    assert.equal(
        options.filter((n) => n.props.accessibilityState.checked).length,
        1
    );
    options
        .find((n) => n.props.accessibilityLabel.startsWith('Urgent.'))
        .props.onPress();
    assert.equal(value, 'URGENT');
    tree = h.render(h.TicketPriorityPicker, { ...props(), disabled: true });
    options = nodes(tree).filter((n) => n.props.accessibilityRole === 'radio');
    assert.ok(options.every((n) => n.props.disabled));
    assert.equal(
        options
            .find((n) => n.props.accessibilityState.checked)
            .props.accessibilityLabel.startsWith('Urgent.'),
        true
    );
});

test('modal footer uses action-specific submit labels/colors and keeps recovery reachable without allowing a second submit', () => {
    const h = harness();
    let submits = 0,
        retries = 0;
    const props = {
        title: 'Reject ticket',
        action: 'REJECT',
        confirmationFamily: 'red',
        icon: 'close-outline',
        busy: false,
        pending: false,
        recovery: false,
        selectedCount: 1,
        onSubmit: () => submits++,
        onRetry: () => retries++,
        onClose() {},
    };
    let sheet = h.render(h.default, props);
    assert.equal(sheet.type, 'Sheet');
    assert.equal(sheet.props.fixedHeight, '72%');
    assert.equal(sheet.props.avoidKeyboard, true);
    assert.equal(sheet.props.closeColorFamily, 'slate');
    assert.equal(sheet.props.headerLeading.props.style.backgroundColor, resolveButtonColors('borderless', 'red').background);
    const sla = h.render(h.default, {
        ...props,
        action: 'UPDATE_DEADLINES',
        title: 'Adjust SLA deadlines',
    });
    assert.ok(
        nodes(sla.props.footer).some(
            (n) =>
                n.props.label === 'Save deadlines' &&
                n.props.onPress === props.onSubmit
        )
    );
    const invalid = h.render(h.default, {
        ...props,
        error: 'Enter a valid reason.',
    });
    assert.ok(
        nodes(invalid).some(
            (n) =>
                n.props.accessibilityRole === 'alert' &&
                n.props.children === 'Enter a valid reason.'
        )
    );
    const reject = nodes(sheet.props.footer).find(
        (n) => n.props.label === 'Reject ticket'
    );
    assert.equal(reject.props.colorStyle, 'primary');
    assert.equal(reject.props.colorFamily, 'red');
    reject.props.onPress();
    assert.equal(submits, 1);
    sheet = h.render(h.default, {
        ...props,
        action: 'ASSIGN',
        title: 'Assign staff',
    });
    assert.ok(
        nodes(sheet.props.footer).some((n) => n.props.label === 'Assign (1)')
    );
    sheet = h.render(h.default, {
        ...props,
        action: 'ASSIGN',
        selectedCount: 0,
    });
    assert.ok(
        nodes(sheet.props.footer).some(
            (n) => n.props.label === 'Clear assignments'
        )
    );
    sheet = h.render(h.default, {
        ...props,
        busy: true,
        recovery: React.createElement('Recovery'),
    });
    assert.equal(
        sheet.props.busy,
        false,
        'an uncertain result may be dismissed without discarding recovery'
    );
    assert.ok(
        !nodes(sheet.props.footer).some(
            (n) => n.props.onPress === props.onSubmit
        )
    );
    nodes(sheet.props.footer)
        .find((n) => n.props.label === 'Retry previous submission')
        .props.onPress();
    assert.equal(retries, 1);
    sheet = h.render(h.default, { ...props, busy: true, pending: true });
    assert.equal(
        sheet.props.busy,
        true,
        'in-flight submissions still block native dismissal'
    );
});

test('SLA split fields keep empty deadlines untouched and produce the original validated local-time draft', () => {
    const h = harness('src/features/tickets/components/TicketSlaFields.tsx');
    const policy = harness('src/features/tickets/ticket-workflow.utils.ts');
    let responseValue = '',
        resolutionValue = '';
    const props = () => ({
        responseValue,
        resolutionValue,
        currentResponse: '2099-12-01T08:00:00Z',
        currentResolution: null,
        disabled: false,
        onResponseChange: (next) => {
            responseValue = next;
        },
        onResolutionChange: (next) => {
            resolutionValue = next;
        },
    });
    const response = () => {
        const node = nodes(h.render(h.default, props())).find(
            (n) => n.props.title === 'First response deadline'
        );
        assert.equal(node.props.current, '2099-12-01T08:00:00Z');
        return h.render(node.type, node.props);
    };
    let tree = response();
    assert.ok(
        nodes(tree)
            .filter((n) => n.type === 'Field')
            .every((n) => n.props.value === '')
    );
    nodes(tree)
        .find((n) => n.props.label === 'Time')
        .props.onChangeText('09:30');
    assert.throws(() => policy.deadlineInput(responseValue), /YYYY/);
    tree = response();
    nodes(tree)
        .find((n) => n.props.label === 'Date')
        .props.onChangeText('01122099');
    assert.equal(responseValue, '2099-12-01T09:30');
    assert.equal(
        policy.deadlineInput(responseValue),
        new Date(2099, 11, 1, 9, 30).toISOString()
    );
    assert.equal(
        resolutionValue,
        '',
        'editing response must not replace the resolution deadline'
    );
    tree = response();
    nodes(tree)
        .find((n) => n.props.label === 'Date')
        .props.onChangeText('');
    tree = response();
    nodes(tree)
        .find((n) => n.props.label === 'Time')
        .props.onChangeText('');
    assert.equal(
        responseValue,
        '',
        'clearing both fields preserves the original keep-deadline semantic'
    );
});

test('SLA fields expose unique accessible labels and preserve partial values while busy', () => {
    const h = harness('src/features/tickets/components/TicketSlaFields.tsx');
    const tree = h.render(h.default, {
        responseValue: '2099-12-01T',
        resolutionValue: '',
        disabled: true,
        onResponseChange() {},
        onResolutionChange() {},
    });
    const fields = nodes(tree)
        .filter((n) => n.type?.name === 'DeadlineField')
        .flatMap((n) => nodes(h.render(n.type, n.props)))
        .filter((n) => n.type === 'Field');
    assert.equal(
        new Set(fields.map((n) => n.props.accessibilityLabel)).size,
        4
    );
    assert.ok(fields.every((n) => n.props.disabled === true));
    assert.equal(fields[0].props.value, '01/12/2099');
    assert.equal(fields[1].props.value, '');
});
