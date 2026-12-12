const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness(platform = 'default') {
    const states = [];
    let cursor = 0;
    const cache = new Map();
    const theme = {
        ...tokens,
        resolveButtonColors: require('../src/theme/button-colors.ts').resolveButtonColors,
        DormlyTypography: tokens.DormlyTypographyPlatforms[platform],
    };
    const react = {
        ...React,
        useId: () => 'field-test-id',
        useState(initial) {
            const index = cursor++;
            if (!(index in states)) states[index] = initial;
            return [
                states[index],
                (value) => {
                    states[index] =
                        typeof value === 'function'
                            ? value(states[index])
                            : value;
                },
            ];
        },
    };
    const mocks = {
        react,
        'react/jsx-runtime': require('react/jsx-runtime'),
        'react-native': Object.fromEntries(
            [
                'View',
                'Text',
                'TextInput',
                'ScrollView',
                'Modal',
                'Pressable',
                'TouchableOpacity',
                'ActivityIndicator',
            ].map((name) => [name, name])
        ),
        '@expo/vector-icons': { Ionicons: 'Icon', Entypo: 'Icon' },
        '@/theme/theme': theme,
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({
                top: 24,
                bottom: 20,
                left: 0,
                right: 0,
            }),
        },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'KeyboardScrollView',
        },
    };
    const keyboardEvents = [];
    mocks['react-native'].Keyboard = {
        dismiss: () => keyboardEvents.push('dismiss'),
    };
    function load(file) {
        const absolute = path.resolve(file);
        if (cache.has(absolute)) return cache.get(absolute);
        const module = { exports: {} };
        const output = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }).outputText;
        new Function('require', 'module', 'exports', output)(
            (name) => {
                if (name in mocks) return mocks[name];
                const target = name.startsWith('@/')
                    ? path.resolve('src', name.slice(2))
                    : path.resolve(path.dirname(absolute), name);
                const resolved = ['.tsx', '.ts']
                    .map((ext) => target + ext)
                    .find(fs.existsSync);
                assert.ok(resolved, `Unexpected import ${name}`);
                return load(resolved);
            },
            module,
            module.exports
        );
        cache.set(absolute, module.exports);
        return module.exports;
    }
    function expand(element) {
        if (!React.isValidElement(element)) return element;
        if (typeof element.type === 'function')
            return expand(element.type(element.props));
        return React.cloneElement(
            element,
            {},
            ...React.Children.toArray(element.props.children).map(expand)
        );
    }
    return {
        load,
        theme,
        keyboardEvents,
        render(Component, props) {
            cursor = 0;
            return expand(React.createElement(Component, props));
        },
    };
}
function nodes(tree) {
    return React.isValidElement(tree)
        ? [tree, ...React.Children.toArray(tree.props.children).flatMap(nodes)]
        : [];
}
function style(value) {
    return Object.assign({}, ...[value].flat(Infinity).filter(Boolean));
}
function textNodes(tree) {
    return nodes(tree).filter((node) => node.type === 'Text');
}
const root = 'src/components/';

test('SearchField forwards native ref/events/cursor and never normalizes or clears implicitly', () => {
    const h = harness();
    const Search = h.load(root + 'forms/SearchField.tsx').default;
    const calls = [];
    const ref = { current: null };
    const selection = { start: 2, end: 2 };
    const props = {
        accessibilityLabel: 'Search residents',
        value: ' Nguyễn  Ánh ',
        onChangeText: (value) => calls.push(value),
        ref,
        selection,
        onSelectionChange() {},
        keyboardType: 'default',
        returnKeyType: 'search',
        onSubmitEditing: () => calls.push('submit'),
        onFocus: () => calls.push('focus'),
        onBlur: () => calls.push('blur'),
        className: 'custom-input',
        style: { marginTop: 8 },
    };
    let tree = h.render(Search, props);
    let input = nodes(tree).find((node) => node.type === 'TextInput');
    for (const key of [
        'ref',
        'selection',
        'onSelectionChange',
        'keyboardType',
        'returnKeyType',
        'className',
        'value',
    ])
        assert.equal(input.props[key], props[key]);
    assert.equal(style(tree.props.style).minHeight, 50);
    assert.equal(style(tree.props.style).borderRadius, 16);
    assert.equal(style(input.props.style).fontSize, 14);
    assert.equal(style(input.props.style).lineHeight, 20);
    assert.equal(style(input.props.style).paddingVertical, 14);
    assert.equal(style(input.props.style).marginTop, 8);
    assert.equal(
        nodes(tree).some((node) => node.type === 'Pressable'),
        false,
        'clear is opt-in'
    );
    assert.deepEqual(calls, []);
    input.props.onChangeText('  ĐẶNG ánh ');
    input.props.onSubmitEditing();
    input.props.onFocus();
    tree = h.render(Search, props);
    assert.equal(style(tree.props.style).outlineWidth, 2);
    input = nodes(tree).find((node) => node.type === 'TextInput');
    input.props.onBlur();
    assert.deepEqual(calls, ['  ĐẶNG ánh ', 'submit', 'focus', 'blur']);
    assert.equal(input.props.value, props.value);
    const borderProps = { ...props, focusAppearance: 'border' };
    tree = h.render(Search, borderProps);
    const idleBorder = style(tree.props.style);
    nodes(tree)
        .find((node) => node.type === 'TextInput')
        .props.onFocus();
    const focusedBorder = style(h.render(Search, borderProps).props.style);
    assert.equal(focusedBorder.borderColor, tokens.DormlyColors.focus.ring);
    assert.equal(focusedBorder.borderWidth, idleBorder.borderWidth);
    assert.equal(focusedBorder.outlineWidth, 0);
});

test('Search clear is named, minimum48, controlled and disabled without moving focus', () => {
    const h = harness();
    const Search = h.load(root + 'forms/SearchField.tsx').default;
    let clears = 0;
    const props = {
        accessibilityLabel: 'Search tickets',
        value: 'abc',
        onChangeText() {},
        onClear: () => clears++,
        clearLabel: 'Clear tickets search',
    };
    const tree = h.render(Search, props);
    const clear = nodes(tree).find((node) => node.type === 'Pressable');
    assert.equal(clear.props.accessibilityLabel, 'Clear tickets search');
    assert.equal(style(clear.props.style).minHeight, 48);
    assert.equal(style(clear.props.style).minWidth, 48);
    clear.props.onPress();
    assert.equal(clears, 1);
    assert.equal(
        nodes(tree).find((node) => node.type === 'TextInput').props.value,
        'abc'
    );
    assert.equal(
        nodes(h.render(Search, { ...props, value: '' })).some(
            (node) => node.type === 'Pressable'
        ),
        false
    );
    const disabled = h.render(Search, { ...props, disabled: true });
    assert.equal(
        nodes(disabled).find((node) => node.type === 'TextInput').props
            .editable,
        false
    );
    assert.equal(
        nodes(disabled).find((node) => node.type === 'Pressable').props
            .disabled,
        true
    );
});

test('RequestSearchBar legacy and Everyday preserve scoped labels, exact callbacks and submit dismissal', () => {
    for (const variant of ['legacy', 'everyday'])
        for (const group of ['tickets', 'transfers']) {
            const h = harness();
            const Bar = h.load(
                'src/features/requests/components/RequestSearchBar.tsx'
            ).default;
            const values = [];
            const tree = h.render(Bar, {
                variant,
                group,
                value: 'abc',
                onChange: (value) => values.push(value),
            });
            const input = nodes(tree).find((node) => node.type === 'TextInput');
            assert.match(
                input.props.accessibilityLabel,
                group === 'tickets'
                    ? /code, title or reporter/
                    : /request ID, reason or room ID/
            );
            input.props.onChangeText('áng');
            input.props.onSubmitEditing();
            const clear = nodes(tree).find(
                (node) =>
                    node.props.accessibilityLabel === `Clear ${group} search`
            );
            clear.props.onPress();
            assert.deepEqual(values, ['áng', '']);
            assert.deepEqual(h.keyboardEvents, ['dismiss']);
            assert.equal(input.props.value, 'abc');
        }
});

test('ManagementSearchBar keeps filter callback/count and introduces no automatic clear', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const Bar = h.load(
            'src/features/rooms/components/ManagementSearchBar.tsx'
        ).default;
        let filters = 0;
        const values = [];
        const tree = h.render(Bar, {
            variant,
            value: 'abc',
            onChangeText: (value) => values.push(value),
            onFilterPress: () => filters++,
            activeFilterCount: 2,
        });
        const input = nodes(tree).find((node) => node.type === 'TextInput');
        input.props.onChangeText('New query');
        const target = nodes(tree).find(
            (node) =>
                node.type ===
                (variant === 'legacy' ? 'TouchableOpacity' : 'Pressable')
        );
        target.props.onPress();
        assert.equal(filters, 1);
        assert.deepEqual(values, ['New query']);
        assert.equal(
            nodes(tree).some((node) =>
                /Clear/.test(node.props.accessibilityLabel ?? '')
            ),
            false
        );
        assert.ok(
            textNodes(tree).some((node) =>
                String(node.props.children).includes('2')
            )
        );
    }
});

test('GroupTabs represent real known zero separately from null/unknown and keep controlled selection', () => {
    const h = harness();
    const { GroupTabs } = h.load(root + 'forms/SelectionControls.tsx');
    const changes = [];
    const props = {
        accessibilityLabel: 'Workspaces',
        value: 'tickets',
        onChange: (value) => changes.push(value),
        options: [
            { value: 'tickets', label: 'Tickets', count: 0 },
            { value: 'transfers', label: 'Transfers', count: null },
            { value: 'unknown', label: 'Chưa có số lượng' },
            { value: 'disabled', label: 'Unavailable', disabled: true },
        ],
    };
    const tree = h.render(GroupTabs, props);
    const tabs = nodes(tree).filter((node) => node.type === 'Pressable');
    assert.equal(tree.props.accessibilityRole, 'tablist');
    assert.equal(tabs[0].props.accessibilityLabel, 'Tickets (0)');
    assert.equal(tabs[1].props.accessibilityLabel, 'Transfers');
    assert.equal(tabs[2].props.accessibilityLabel, 'Chưa có số lượng');
    assert.equal(tabs[3].props.disabled, true);
    assert.equal(tabs[0].props.accessibilityRole, 'tab');
    assert.equal(tabs[0].props.accessibilityState.selected, true);
    tabs[1].props.onPress();
    assert.deepEqual(changes, ['transfers']);
    assert.equal(
        tabs[0].props.accessibilityState.selected,
        true,
        'parent still owns value'
    );
    assert.equal(
        nodes(h.render(GroupTabs, { ...props, options: [] })).some(
            (node) => node.type === 'Pressable'
        ),
        false
    );
});

test('FilterChip is an attribute control with checked/selected state and no implicit Apply', () => {
    const h = harness();
    const { FilterChip } = h.load(root + 'forms/SelectionControls.tsx');
    let calls = 0;
    const props = {
        label: 'Chờ xác nhận — nhãn rất dài',
        selected: true,
        onPress: () => calls++,
    };
    const chip = h.render(FilterChip, props);
    assert.equal(chip.props.accessibilityRole, 'radio');
    for (const [label, expected] of [
        ['IN_PROGRESS', 'In progress'],
        ['All Priorities', 'All priorities'],
        ['WI-FI', 'Wi-Fi'],
        ['A301', 'A301'],
    ]) {
        const example = h.render(FilterChip, { ...props, label });
        assert.equal(example.props.accessibilityLabel, expected);
        assert.equal(textNodes(example).at(-1).props.children, expected);
    }
    assert.equal(chip.props.accessibilityState.checked, true);
    assert.equal(chip.props.accessibilityState.selected, true);
    assert.equal(style(chip.props.style({ pressed: false })).minWidth, 48);
    assert.equal(style(chip.props.style({ pressed: false })).minHeight, 48);
    const face = chip.props.children;
    assert.deepEqual(
        [
            face.props.style.minHeight,
            face.props.style.paddingHorizontal,
            face.props.style.paddingVertical,
            face.props.style.borderRadius,
        ],
        [32, 12, 4, 14]
    );
    assert.equal(face.props.children.props.style.fontSize, 13);
    assert.ok(
        textNodes(chip).every(
            (node) =>
                node.props.numberOfLines === undefined &&
                node.props.allowFontScaling !== false
        )
    );
    chip.props.onPress();
    assert.equal(calls, 1);
    assert.equal(
        h.render(FilterChip, { ...props, selected: false }).props
            .accessibilityState.checked,
        false
    );
});

test('fixture wiring preserves independent Tickets/Transfers search and filters through group switches', () => {
    const h = harness();
    const Preview = h.load(
        root + '__fixtures__/SearchFilterStatusShowcase.tsx'
    ).default;
    let tree = h.render(Preview, {});
    nodes(tree)
        .find((node) => node.type === 'TextInput')
        .props.onChangeText('ticket-query');
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityRole === 'tab' &&
                node.props.accessibilityLabel === 'Transfers'
        )
        .props.onPress();
    tree = h.render(Preview, {});
    assert.equal(
        nodes(tree).find((node) => node.type === 'TextInput').props.value,
        ''
    );
    nodes(tree)
        .find((node) => node.type === 'TextInput')
        .props.onChangeText('transfer-query');
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityRole === 'radio' &&
                node.props.accessibilityLabel === 'Approved'
        )
        .props.onPress();
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityRole === 'tab' &&
                node.props.accessibilityLabel === 'Tickets'
        )
        .props.onPress();
    tree = h.render(Preview, {});
    assert.equal(
        nodes(tree).find((node) => node.type === 'TextInput').props.value,
        'ticket-query'
    );
    assert.equal(
        nodes(tree).find(
            (node) =>
                node.props.accessibilityRole === 'radio' &&
                node.props.accessibilityLabel === 'Open'
        ).props.accessibilityState.selected,
        true
    );
});

test('approved domain mappings keep processing, priority, documents, invoice and transfer meanings separate', () => {
    const h = harness();
    const { domainBadgeDisplay } = h.load(root + 'data-display/DomainStatusBadge.tsx');
    const expected = {
        ticket: {
            OPEN: 'info',
            IN_PROGRESS: 'info',
            RESOLVED: 'warning',
            CLOSED: 'success',
            REJECTED: 'danger',
        },
        ticketPriority: {
            LOW: 'neutral',
            MEDIUM: 'warning',
            HIGH: 'warning',
            URGENT: 'danger',
        },
        document: {
            MISSING: 'neutral',
            PENDING: 'warning',
            APPROVED: 'success',
            REJECTED: 'danger',
        },
        invoice: { UNPAID: 'warning', OVERDUE: 'danger', PAID: 'success' },
        transfer: {
            PENDING: 'warning',
            APPROVED: 'success',
            REJECTED: 'danger',
        },
        notificationPriority: {
            Normal: 'info',
            Important: 'warning',
            Emergency: 'danger',
        },
    };
    for (const [domain, values] of Object.entries(expected))
        for (const [value, tone] of Object.entries(values))
            assert.equal(
                domainBadgeDisplay(domain, value).tone,
                tone,
                `${domain}.${value}`
            );
    assert.equal(
        domainBadgeDisplay('ticket', 'RESOLVED').label,
        'Awaiting confirmation'
    );
    assert.equal(domainBadgeDisplay('ticket', 'HIGH').tone, 'neutral');
    assert.equal(
        domainBadgeDisplay('ticketPriority', 'CLOSED').tone,
        'neutral'
    );
});

test('unknown/missing statuses never fabricate success, explicit Missing or measured zero', () => {
    const h = harness();
    const { domainBadgeDisplay } = h.load(root + 'data-display/DomainStatusBadge.tsx');
    for (const value of [
        undefined,
        null,
        '',
        'UNKNOWN',
        '0',
        '__proto__',
        ' paid ',
    ]) {
        const badge = domainBadgeDisplay('invoice', value);
        assert.equal(badge.tone, 'neutral');
        if (value) assert.equal(badge.label, value);
        else assert.equal(badge.label, 'Not recorded');
    }
    assert.equal(domainBadgeDisplay('document').label, 'Not recorded');
    assert.equal(domainBadgeDisplay('document', 'MISSING').label, 'Missing');
});

test('StatusBadge keeps legacy default-success while Everyday omission is neutral', () => {
    const h = harness();
    const Badge = h.load(root + 'data-display/StatusBadge.tsx').default;
    const legacy = h.render(Badge, { text: 'Original label' });
    assert.ok(legacy.props.className.includes('bg-[#E8F5E9]'));
    const modern = h.render(Badge, {
        text: 'Not recorded',
        variant: 'everyday',
    });
    assert.equal(
        style(modern.props.style).backgroundColor,
        tokens.DormlyColors.status.neutral
    );
    const warning = h.render(Badge, {
        text: 'Pending',
        type: 'warning',
        variant: 'everyday',
    });
    assert.equal(
        style(warning.props.style).backgroundColor,
        tokens.DormlyColors.status.warning
    );
    const info = h.render(Badge, {
        text: 'Open',
        tone: 'info',
        variant: 'everyday',
    });
    assert.equal(
        style(info.props.style).backgroundColor,
        tokens.DormlyColors.status.info
    );
});

test('TicketBadge explicit Everyday domain and notification missing-priority compatibility', () => {
    const h = harness();
    const Ticket = h.load('src/features/tickets/components/TicketBadge.tsx').default;
    const Priority = h.load('src/features/notifications/components/NotificationPriorityBadge.tsx').default;
    assert.equal(
        style(h.render(Ticket, { value: 'RESOLVED' }).props.style)
            .backgroundColor,
        '#DCFCE7'
    );
    assert.equal(
        style(
            h.render(Ticket, {
                value: 'RESOLVED',
                variant: 'everyday',
                domain: 'status',
            }).props.style
        ).backgroundColor,
        tokens.DormlyColors.status.warning
    );
    assert.equal(
        style(
            h.render(Ticket, {
                value: 'LOW',
                variant: 'everyday',
                domain: 'priority',
            }).props.style
        ).backgroundColor,
        tokens.DormlyColors.status.neutral
    );
    assert.equal(h.render(Priority, {}), null);
    assert.equal(h.render(Priority, { variant: 'everyday' }), null);
    assert.equal(
        h.render(Priority, { priority: 'Emergency', variant: 'everyday' }).props
            .accessibilityLabel,
        'Emergency'
    );
});

test('operator invoice badge only changes presentation when explicitly opted in', () => {
    const h = harness();
    const { InvoiceStatusBadge } = h.load(
        'src/features/invoices/components/invoices/InvoiceUi.tsx'
    );
    assert.equal(
        style(h.render(InvoiceStatusBadge, { status: 'UNKNOWN' }).props.style)
            .backgroundColor,
        '#FEF3C7'
    );
    assert.equal(
        style(
            h.render(InvoiceStatusBadge, {
                status: 'UNKNOWN',
                variant: 'everyday',
            }).props.style
        ).backgroundColor,
        tokens.DormlyColors.status.neutral
    );
    assert.equal(
        h.render(InvoiceStatusBadge, { status: 'PAID', variant: 'everyday' })
            .props.accessibilityLabel,
        'Paid'
    );
});

test('display badges remain noninteractive, named, wrapping and use approved native status role', () => {
    const h = harness();
    const Badge = h.load(root + 'ui/SemanticBadge.tsx').default;
    const label = 'Chờ người ở xác nhận — tên trạng thái dài';
    const badge = h.render(Badge, {
        label,
        tone: 'warning',
        icon: 'time-outline',
    });
    assert.equal(badge.props.accessibilityLabel, label);
    assert.equal(badge.props.onPress, undefined);
    assert.equal(
        nodes(badge).some(
            (node) =>
                node.type === 'Pressable' || node.type === 'TouchableOpacity'
        ),
        false
    );
    const text = textNodes(badge)[0];
    assert.equal(text.props.children, label);
    assert.equal(text.props.numberOfLines, undefined);
    assert.notEqual(text.props.allowFontScaling, false);
    assert.equal(
        style(text.props.style).fontSize,
        h.theme.DormlyTypography.status.fontSize
    );
    assert.equal(
        nodes(badge).find((node) => node.type === 'Icon').props.accessible,
        false
    );
});

test('legacy status tabs and building filters preserve options, counts and immediate callbacks', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const Tabs = h.load(
            'src/features/notifications/components/ActionStatusTabs.tsx'
        ).default;
        const Blocks = h.load(
            'src/features/rooms/components/RoomBlockTabs.tsx'
        ).default;
        const calls = [];
        const tree = h.render(Tabs, {
            variant,
            options: ['Pending', 'Approved'],
            value: 'Pending',
            counts: { Pending: 0, Approved: 2 },
            onChange: (value) => calls.push(value),
        });
        nodes(tree)
            .filter(
                (node) =>
                    node.type ===
                    (variant === 'legacy' ? 'TouchableOpacity' : 'Pressable')
            )[1]
            .props.onPress();
        assert.deepEqual(calls, ['Approved']);
        const blocks = h.render(Blocks, {
            variant,
            blocks: ['All', 'Building A'],
            selectedBlock: 'All',
            onChange: (value) => calls.push(value),
        });
        assert.equal(blocks.props.horizontal, true);
        nodes(blocks)
            .filter((node) => node.type === 'Pressable')[1]
            .props.onPress();
        assert.deepEqual(calls, ['Approved', 'Building A']);
    }
});
