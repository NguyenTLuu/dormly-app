const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

test('contained field focus stays inside a stable border and preserves error priority', () => {
    const h = harness();
    const Field = h.load('src/components/forms/FormField.tsx').default;
    const props = {
        label: 'Email',
        value: 'kept@example.com',
        focusAppearance: 'border',
        leadingIcon: React.createElement('LeadingFieldIcon'),
    };
    let tree = h.render(Field, props);
    assert.ok(nodes(tree).some((node) => node.type === 'LeadingFieldIcon'));
    const border = (tree) =>
        nodes(tree).find((n) => style(n.props.style).borderWidth === 1);
    assert.equal(border(tree).props.className, 'dormly-input-icon-row');
    assert.equal(style(nodes(tree).find((n) => n.type === 'TextInput').props.style).paddingHorizontal, 0);
    assert.equal(
        style(border(tree).props.style).borderColor,
        tokens.DormlyColors.border.decorative
    );
    nodes(tree)
        .find((n) => n.type === 'TextInput')
        .props.onFocus({});
    tree = h.render(Field, props);
    assert.equal(
        style(border(tree).props.style).borderColor,
        tokens.DormlyColors.focus.ring
    );
    assert.equal(style(border(tree).props.style).outlineWidth, 0);
    assert.equal(
        nodes(tree).find((n) => n.type === 'TextInput').props.focusAppearance,
        undefined
    );
    tree = h.render(Field, { ...props, error: 'Invalid' });
    assert.equal(
        style(border(tree).props.style).borderColor,
        tokens.DormlyColors.action.destructive
    );
    assert.equal(
        nodes(tree).find((n) => n.type === 'TextInput').props.value,
        props.value
    );
    nodes(tree)
        .find((n) => n.type === 'TextInput')
        .props.onBlur({});
    tree = h.render(Field, props);
    assert.equal(style(border(tree).props.style).borderWidth, 1);
    assert.equal(
        style(border(tree).props.style).borderColor,
        tokens.DormlyColors.border.decorative
    );
});

test('sheet title/header overrides are opt-in and retain keyboard scroll and busy close guard', () => {
    const h = harness();
    const Sheet = h.load('src/components/forms/FormSheet.tsx').default;
    let closes = 0;
    const base = { title: 'Roles', onClose: () => closes++ };
    const title = (tree) =>
        textNodes(tree).find((n) => n.props.accessibilityRole === 'header');
    const legacy = h.render(Sheet, base);
    assert.equal(
        style(title(legacy).props.style).color,
        tokens.DormlyColors.text.primary
    );
    const current = h.render(Sheet, {
        ...base,
        busy: true,
        titleStyle: {
            color: tokens.DormlyColors.action.onSecondary,
            fontSize: 20,
        },
        headerStyle: { borderBottomWidth: 1 },
        fixedHeight: '88%',
    });
    assert.equal(style(title(current).props.style).fontSize, 20);
    assert.equal(
        style(title(current).props.style).color,
        tokens.DormlyColors.action.onSecondary
    );
    assert.ok(
        nodes(current).some((n) => style(n.props.style).borderBottomWidth === 1)
    );
    assert.ok(nodes(current).some((n) => n.type === 'KeyboardScrollView'));
    assert.equal(
        nodes(current).find((n) => n.props.accessibilityViewIsModal).props.style
            .height,
        '88%'
    );
    assert.equal(
        nodes(current).find((n) => n.type === 'KeyboardScrollView').props.style
            .flex,
        1
    );
    current.props.onRequestClose();
    assert.equal(closes, 0);
    assert.equal(
        style(title(h.render(Sheet, base)).props.style).color,
        tokens.DormlyColors.text.primary
    );
});

test('centered sheets fade and can size to their content while existing sheets slide', () => {
    const h = harness();
    const Sheet = h.load('src/components/forms/FormSheet.tsx').default;
    const props = { title: 'Incident action', onClose() {} };
    assert.equal(h.render(Sheet, props).props.animationType, 'slide');
    const popup = h.render(Sheet, { ...props, centered: true });
    assert.equal(popup.props.animationType, 'fade');
    assert.equal(style(popup.props.children.props.style).justifyContent, 'center');
    assert.equal(style(nodes(popup).find((node) => node.props.accessibilityViewIsModal).props.style).height, undefined);
});

test('ticket-style sheets raise the footer on iOS and use the window resize on Android', () => {
    for (const platform of ['ios', 'android']) {
        const h = harness(platform);
        const Sheet = h.load('src/components/forms/FormSheet.tsx').default;
        const tree = h.render(Sheet, {
            title: 'Ticket action',
            onClose() {},
            avoidKeyboard: true,
            fixedHeight: '72%',
            children: React.createElement('TextInput'),
            footer: React.createElement('Submit'),
        });
        const viewport = tree.props.children;
        assert.equal(viewport.type, platform === 'ios' ? 'KeyboardAvoidingView' : 'View');
        if (platform === 'ios') {
            assert.equal(viewport.props.behavior, 'height');
            assert.equal(viewport.props.automaticOffset, true);
        }
        const panel = nodes(viewport).find((node) => node.props.accessibilityViewIsModal);
        const [, body, footer] = React.Children.toArray(panel.props.children);
        assert.equal(body.type, 'KeyboardScrollView');
        assert.equal(body.props.style.flex, 1);
        assert.equal(body.props.children.type, 'TextInput');
        assert.equal(footer.props.children.type, 'Submit');
    }
});

function harness(platform = 'default') {
    const states = [];
    let cursor = 0;
    const cache = new Map();
    const theme = {
        ...tokens,
        DormlyTypography: tokens.DormlyTypographyPlatforms[platform] ?? tokens.DormlyTypographyPlatforms.default,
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
        'react-native': {
            Platform: { OS: platform },
            useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
            ...Object.fromEntries(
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
        },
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
        'react-native-keyboard-controller': { KeyboardAvoidingView: 'KeyboardAvoidingView' },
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

test('ManagementInput preserves legacy native refs/events/style and class precedence', () => {
    const h = harness();
    const { ManagementInput } = h.load(
        root + 'forms/ManagementFormControls.tsx'
    );
    const ref = { current: null };
    const events = [];
    const selection = { start: 2, end: 3 };
    const customStyle = { marginTop: 8 };
    const props = {
        label: 'Name',
        value: 'Draft',
        ref,
        selection,
        style: customStyle,
        className: 'caller-class',
        onChangeText: (text) => events.push(text),
        onSubmitEditing: (event) => events.push(event),
    };
    const input = nodes(h.render(ManagementInput, props)).find(
        (node) => node.type === 'TextInput'
    );
    assert.equal(input.props.ref, ref);
    assert.equal(input.props.style, customStyle);
    assert.equal(input.props.selection, selection);
    assert.equal(
        input.props.className,
        'border border-slate-200 px-3 text-slate-800 dormly-input-text dormly-input-frame'
    );
    assert.deepEqual(events, []);
    input.props.onChangeText('Updated');
    input.props.onSubmitEditing('submit');
    assert.deepEqual(events, ['Updated', 'submit']);
});

for (const platform of ['default', 'ios']) {
    test(`${platform}: Everyday input forwards native behavior and keeps long labels/values`, () => {
        const h = harness(platform);
        const { ManagementInput } = h.load(
            root + 'forms/ManagementFormControls.tsx'
        );
        const ref = { current: null };
        const events = [];
        const selection = { start: 1, end: 2 };
        const nativeProps = {
            ref,
            selection,
            keyboardType: 'email-address',
            autoComplete: 'email',
            returnKeyType: 'next',
            submitBehavior: 'submit',
            onSelectionChange: (value) => events.push(value),
            onSubmitEditing: (value) => events.push(value),
            onLayout: (value) => events.push(value),
        };
        const label = 'Nguyễn Thị Ánh — nhãn dài có dấu';
        const tree = h.render(ManagementInput, {
            ...nativeProps,
            variant: 'everyday',
            label,
            value: 'A long original string',
            requirement: 'required',
            helperText: 'Helper',
            className: 'test-class',
            style: { marginTop: 4 },
        });
        const input = nodes(tree).find((node) => node.type === 'TextInput');
        for (const [key, value] of Object.entries(nativeProps))
            assert.equal(input.props[key], value, key);
        assert.equal(input.props.className, 'test-class');
        assert.equal(style(input.props.style).marginTop, 4);
        const frame = nodes(tree).find((node) => style(node.props.style).borderWidth === 1);
        assert.equal(style(frame.props.style).minHeight, 50);
        assert.equal(style(frame.props.style).borderRadius, 16);
        assert.equal(style(input.props.style).fontSize, 14);
        assert.equal(style(input.props.style).lineHeight, 20);
        assert.equal(style(input.props.style).paddingVertical, 14);
        assert.equal(style(input.props.style).height, undefined);
        assert.equal(input.props.value, 'A long original string');
        assert.equal(input.props.accessibilityLabel, `${label} (required)`);
        assert.equal(input.props.accessibilityLabelledBy, 'field-test-id');
        assert.ok(
            textNodes(tree).every(
                (node) =>
                    node.props.numberOfLines === undefined &&
                    node.props.allowFontScaling !== false
            )
        );
        assert.deepEqual(events, []);
        input.props.onSelectionChange('selection');
        input.props.onSubmitEditing('submit');
        input.props.onLayout('layout');
        assert.deepEqual(events, ['selection', 'submit', 'layout']);
    });
}

test('focus/error/pending presentations preserve drafts, editability and event timing', () => {
    const h = harness();
    const Field = h.load(root + 'forms/FormField.tsx').default;
    const calls = [];
    const props = {
        label: 'Name',
        value: 'Unchanged draft',
        pending: true,
        error: 'Supplied error',
        accessibilityHint: 'Caller hint',
        onFocus: (event) => calls.push(event),
        onBlur: (event) => calls.push(event),
        onChangeText: (value) => calls.push(value),
    };
    let tree = h.render(Field, props);
    let input = nodes(tree).find((node) => node.type === 'TextInput');
    assert.equal(
        input.props.editable,
        undefined,
        'pending must not infer an editing lock'
    );
    assert.equal(input.props.accessibilityState.busy, true);
    assert.equal(input.props.value, props.value);
    assert.match(input.props.accessibilityHint, /Caller hint.*Supplied error/);
    assert.equal(
        textNodes(tree).find((node) => node.props.accessibilityRole === 'alert')
            .props.accessibilityLiveRegion,
        'polite'
    );
    assert.deepEqual(calls, []);
    input.props.onFocus('focus');
    tree = h.render(Field, props);
    assert.ok(
        nodes(tree).some((node) => style(node.props.style).outlineWidth === 2)
    );
    input = nodes(tree).find((node) => node.type === 'TextInput');
    input.props.onBlur('blur');
    assert.deepEqual(calls, ['focus', 'blur']);
    assert.equal(input.props.value, props.value);
    const readonly = nodes(
        h.render(Field, {
            label: 'Reference',
            value: 'Original',
            readOnly: true,
        })
    ).find((node) => node.type === 'TextInput');
    assert.equal(readonly.props.readOnly, true);
    const disabled = nodes(
        h.render(Field, { label: 'Name', editable: true, disabled: true })
    ).find((node) => node.type === 'TextInput');
    assert.equal(disabled.props.editable, false);
    assert.equal(disabled.props.accessibilityState.disabled, true);
    const nativeStates = nodes(
        h.render(Field, {
            label: 'State',
            accessibilityState: { busy: true, selected: true },
        })
    ).find((node) => node.type === 'TextInput');
    assert.equal(nativeStates.props.accessibilityState.busy, true);
    assert.equal(nativeStates.props.accessibilityState.selected, true);
});

test('controlled password visibility keeps selection/ref and invokes only supplied toggle', () => {
    const h = harness();
    const Field = h.load(root + 'forms/FormField.tsx').default;
    const ref = { current: null };
    const selection = { start: 3, end: 3 };
    let toggles = 0;
    let changes = 0;
    const props = {
        label: 'Current password',
        value: 'original',
        ref,
        selection,
        onChangeText: () => changes++,
    };
    const tree = h.render(Field, {
        ...props,
        passwordVisibility: { visible: false, onToggle: () => toggles++ },
    });
    const input = nodes(tree).find((node) => node.type === 'TextInput');
    const eye = nodes(tree).find((node) => node.type === 'Pressable');
    assert.equal(input.props.ref, ref);
    assert.equal(input.props.selection, selection);
    assert.equal(input.props.secureTextEntry, true);
    assert.equal(eye.props.accessibilityLabel, 'Show Current password');
    assert.equal(style(eye.props.style).minWidth, 48);
    assert.equal(style(eye.props.style).minHeight, 48);
    eye.props.onPress();
    assert.equal(toggles, 1);
    assert.equal(changes, 0);
    const shown = h.render(Field, {
        ...props,
        passwordVisibility: { visible: true, onToggle: () => toggles++ },
    });
    assert.equal(
        nodes(shown).find((node) => node.type === 'TextInput').props
            .secureTextEntry,
        false
    );
    assert.equal(
        nodes(shown).find((node) => node.type === 'Pressable').props
            .accessibilityLabel,
        'Hide Current password'
    );
});

test('multiline, optional labels and form error summaries have no fixed heights or auto focus', () => {
    const h = harness();
    const { default: Field, FormErrorSummary } = h.load(root + 'forms/FormField.tsx');
    const tree = h.render(Field, {
        label: 'Notes',
        requirement: 'optional',
        multiline: true,
        value: 'Long notes',
        error: 'Invalid',
    });
    const input = nodes(tree).find((node) => node.type === 'TextInput');
    assert.equal(style(input.props.style).textAlignVertical, 'top');
    assert.equal(style(input.props.style).height, undefined);
    assert.equal(input.props.autoFocus, undefined);
    assert.equal(h.render(FormErrorSummary, { errors: [] }), null);
    const summary = h.render(FormErrorSummary, {
        errors: ['First supplied error', 'Second supplied error'],
    });
    assert.equal(summary.props.accessibilityRole, 'alert');
    assert.equal(textNodes(summary).length, 3);
});

test('Choice legacy/Everyday retain exact search, selection and callback contracts', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const { ManagementChoice } = h.load(
            root + 'forms/ManagementFormControls.tsx'
        );
        const calls = [];
        const props = {
            variant,
            label: 'Room',
            value: '2',
            options: Array.from({ length: 8 }, (_, i) => ({
                value: String(i),
                label: `Room ${i}`,
            })),
            onChange: (value) => calls.push(value),
        };
        let tree = h.render(ManagementChoice, props);
        const search = nodes(tree).find((node) => node.type === 'TextInput');
        search.props.onChangeText(' ROOM 2 ');
        tree = h.render(ManagementChoice, props);
        const rows = nodes(tree).filter(
            (node) => node.props.accessibilityRole === 'radio'
        );
        assert.equal(rows.length, 1);
        assert.equal(rows[0].props.accessibilityState.selected, true);
        assert.deepEqual(calls, []);
        rows[0].props.onPress();
        assert.deepEqual(calls, ['2']);
        const disabled = h.render(ManagementChoice, {
            ...props,
            disabled: true,
        });
        assert.ok(
            nodes(disabled)
                .filter((node) => node.props.accessibilityRole === 'radio')
                .every((node) => node.props.disabled)
        );
        if (variant === 'everyday') {
            const rowStyle = rows[0].props.style({ pressed: false });
            const compact = h.render(ManagementChoice, {
                ...props,
                compact: true,
            });
            const compactRow = nodes(compact).find(
                (node) => node.props.accessibilityRole === 'radio'
            );
            const compactField = nodes(compact).find(
                (node) => node.type === 'TextInput'
            );
            assert.equal(rowStyle.minHeight, 52);
            assert.equal(rowStyle.borderColor, tokens.DormlyColors.border.control);
            const outlined = h.render(ManagementChoice, {
                ...props,
                selectedBorder: true,
            });
            const outlinedRow = nodes(outlined).find((node) => node.props.accessibilityRole === 'radio');
            assert.equal(outlinedRow.props.style({ pressed: false }).borderColor, tokens.DormlyColors.selection.foreground);
            assert.equal(outlinedRow.props.style({ pressed: true }).borderColor, tokens.DormlyColors.selection.foreground);
            assert.equal(
                compactRow.props.style({ pressed: false }).minHeight,
                48
            );
            assert.equal(
                compactRow.props.style({ pressed: false }).paddingVertical,
                6
            );
            assert.equal(
                Object.assign({}, ...compactField.props.style.flat())
                    .paddingVertical,
                14
            );
            const custom = h.render(ManagementChoice, {
                ...props,
                renderOptions: (options, onSelect) =>
                    React.createElement('CustomChoices', { options, onSelect }),
            });
            const customRows = nodes(custom).find((node) => node.type === 'CustomChoices');
            assert.deepEqual(customRows.props.options, [props.options[2]]);
            assert.equal(customRows.props.onSelect, props.onChange);
        }
    }
});

test('sheets keep legacy close guard and Everyday native callbacks/one keyboard host', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const { ManagementSheet } = h.load(
            root + 'forms/ManagementFormControls.tsx'
        );
        let closes = 0;
        let shown = 0;
        const props = {
            variant,
            title: 'Long modal title',
            onClose: () => closes++,
            modalProps: { onShow: () => shown++ },
            children: React.createElement('Draft', { value: 'original' }),
        };
        let modal = h.render(ManagementSheet, { ...props, busy: true });
        assert.equal(modal.type, 'Modal');
        assert.equal(modal.props.animationType, 'slide');
        modal.props.onRequestClose();
        assert.equal(closes, 0);
        assert.equal(
            nodes(modal).filter((node) => node.type === 'KeyboardScrollView')
                .length,
            1
        );
        const close = nodes(modal).find(
            (node) =>
                node.type ===
                (variant === 'everyday' ? 'Pressable' : 'TouchableOpacity')
        );
        assert.equal(close.props.disabled, true);
        assert.ok(
            nodes(modal).some(
                (node) =>
                    node.type === 'Draft' && node.props.value === 'original'
            )
        );
        modal = h.render(ManagementSheet, { ...props, busy: false });
        modal.props.onRequestClose();
        assert.equal(closes, 1);
        if (variant === 'everyday') {
            modal.props.onShow();
            assert.equal(shown, 1);
            const scroll = nodes(modal).find(
                (node) => node.type === 'KeyboardScrollView'
            );
            assert.equal(
                style(scroll.props.contentContainerStyle).paddingBottom,
                36
            );
            assert.ok(
                textNodes(modal).some(
                    (node) => node.props.accessibilityRole === 'header'
                )
            );
        }
    }
});

test('confirmation callbacks never auto-close, and busy guards remain equivalent', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const { ManagementConfirm } = h.load(
            root + 'forms/ManagementFormControls.tsx'
        );
        let confirms = 0,
            cancels = 0;
        const props = {
            variant,
            title: 'Delete?',
            message: 'Original confirmation text',
            onConfirm: () => confirms++,
            onCancel: () => cancels++,
            destructive: true,
        };
        let modal = h.render(ManagementConfirm, { ...props, busy: false });
        const targets = nodes(modal).filter(
            (node) =>
                node.type ===
                (variant === 'everyday' ? 'Pressable' : 'TouchableOpacity')
        );
        const confirm = targets.find((node) =>
            textNodes(node).some((text) => text.props.children === 'Confirm')
        );
        confirm.props.onPress();
        assert.equal(confirms, 1);
        assert.equal(cancels, 0);
        const cancel = targets.find((node) =>
            textNodes(node).some((text) => text.props.children === 'Cancel')
        );
        cancel.props.onPress();
        assert.equal(cancels, 1);
        modal = h.render(ManagementConfirm, { ...props, busy: true });
        modal.props.onRequestClose();
        assert.equal(cancels, 1);
        assert.ok(
            nodes(modal)
                .filter(
                    (node) =>
                        node.type ===
                        (variant === 'everyday'
                            ? 'Pressable'
                            : 'TouchableOpacity')
                )
                .every((node) => node.props.disabled)
        );
    }
});

test('sheet header leading and fixed footer are opt-in and preserve safe area and native close guard', () => {
    const h = harness(),
        Sheet = h.load('src/components/forms/FormSheet.tsx').default;
    const leading = React.createElement('Leading'),
        footer = React.createElement('Footer'),
        field = React.createElement('Field');
    let closes = 0;
    const tree = h.render(Sheet, {
        title: 'Ticket action',
        headerLeading: leading,
        footer,
        children: field,
        busy: true,
        onClose: () => closes++,
    });
    const scroller = nodes(tree).find((n) => n.type === 'KeyboardScrollView');
    assert.ok(nodes(scroller).some((n) => n.type === 'Field'));
    assert.ok(!nodes(scroller).some((n) => n.type === 'Footer'));
    assert.ok(nodes(tree).some((n) => n.type === 'Leading'));
    assert.ok(nodes(tree).some((n) => n.type === 'Footer'));
    tree.props.onRequestClose();
    assert.equal(closes, 0);
    const normal = h.render(Sheet, {
        title: 'Ticket action',
        footer,
        children: field,
        onClose: () => closes++,
    });
    normal.props.onRequestClose();
    assert.equal(closes, 1);
});
