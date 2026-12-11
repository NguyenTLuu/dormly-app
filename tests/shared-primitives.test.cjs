const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
const { resolveButtonColors } = require('../src/theme/button-colors.ts');

test('SectionCard opt-in classes compile to approved native dimensions', async () => {
    const postcss = require('postcss');
    const tailwind = require('tailwindcss');
    const {
        cssToReactNativeRuntime,
    } = require('react-native-css-interop/css-to-rn');
    const config = require('../tailwind.config');
    const { css } = await postcss([
        tailwind({
            ...config,
            content: [
                {
                    raw: fs.readFileSync(
                        'src/components/ui/SectionCard.tsx',
                        'utf8'
                    ),
                    extension: 'tsx',
                },
            ],
        }),
    ]).process('@tailwind utilities;', { from: undefined });
    const native = cssToReactNativeRuntime(css, { inlineRem: 14 });
    for (const [name, property, value] of [
        ['p-dormly-card', 'padding', 16],
        ['rounded-dormly-grouped-surface', 'borderRadius', 16],
        ['gap-dormly-section', 'rowGap', 24],
    ]) {
        const rule = native.rules[name];
        assert.ok(rule, name);
        assert.equal(rule.warnings, undefined);
        const compiled = Object.assign(
            {},
            ...rule.n.flatMap((entry) => entry.d ?? []).map(([style]) => style)
        );
        assert.equal(compiled[property], value);
    }
});

function harness(platform = 'default', fontScale = 1) {
    const states = [];
    let cursor = 0;
    const cache = new Map();
    const theme = {
        ...tokens,
        resolveButtonColors,
        DormlyTypography: tokens.DormlyTypographyPlatforms[platform],
    };
    const react = {
        ...React,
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
            ...Object.fromEntries([
                'View',
                'Text',
                'TextInput',
                'ScrollView',
                'Modal',
                'Pressable',
                'TouchableOpacity',
                'ActivityIndicator',
            ].map((name) => [name, name])),
            useWindowDimensions: () => ({ width: 390, fontScale }),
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

test('Header actions preserve their appearance and touch target and grow for accessibility text', () => {
    for (const fontScale of [1, 1.5]) {
        const h = harness('ios', fontScale);
        const HeaderActionButton = h.load(root + 'layout/header/HeaderActionButton.tsx').default;
        const onPress = () => {};
        const tree = h.render(HeaderActionButton, { label: 'Metrics', icon: 'stats-chart-outline', onPress });
        const button = nodes(tree).find((node) => node.type === 'TouchableOpacity');
        assert.equal(tree.props.style.minHeight, 48);
        assert.equal(button.props.style.minHeight, 36);
        assert.equal(button.props.style.minWidth, 72);
        assert.equal(button.props.style.maxWidth, fontScale === 1 ? 100 : 326);
        assert.equal(button.props.style.gap, 6);
        assert.equal(button.props.hitSlop.top, 6);
        assert.equal(button.props.onPress, onPress);
        assert.equal(nodes(tree).find((node) => node.type === 'Icon').props.size, 16);
        assert.equal(style(textNodes(tree)[0].props.style).fontSize, 13);
        assert.equal(textNodes(tree)[0].props.numberOfLines, undefined);
    }
});

for (const platform of ['default', 'ios']) {
    test(`${platform}: button variants retain labels, callbacks, states and native typography`, () => {
        const h = harness(platform);
        const Button = h.load(root + 'ui/ActionButton.tsx').default;
        let presses = 0;
        for (const [variant, fill, pressedFill] of [
            ['primary', 'primary', 'primaryPressed'],
            ['secondary', 'secondary', 'secondaryPressed'],
            ['destructive', 'destructive', 'destructivePressed'],
            ['outline', 'ghost', 'secondary'],
            ['ghost', 'ghost', 'secondary'],
        ]) {
            const label =
                'Xác nhận yêu cầu của Nguyễn Thị Ánh với nội dung rất dài';
            let button = h.render(Button, {
                label,
                variant,
                onPress: () => presses++,
            });
            assert.equal(button.props.accessibilityRole, 'button');
            assert.equal(button.props.accessibilityLabel, label);
            assert.equal(
                style(button.props.style).backgroundColor,
                tokens.DormlyColors.action[fill]
            );
            button.props.onPressIn('press-in');
            button = h.render(Button, {
                label,
                variant,
                onPress: () => presses++,
            });
            assert.equal(
                style(button.props.style).backgroundColor,
                tokens.DormlyColors.action[pressedFill]
            );
            assert.equal(style(button.props.style).minHeight, 52);
            assert.equal(style(button.props.style).borderRadius, 12);
            button.props.onPressOut('press-out');
            button = h.render(Button, {
                label,
                variant,
                onPress: () => presses++,
            });
            assert.equal(
                style(button.props.style).backgroundColor,
                tokens.DormlyColors.action[fill]
            );
            const text = textNodes(button)[0];
            assert.equal(text.props.children, label);
            assert.equal(
                style(text.props.style).fontSize,
                h.theme.DormlyTypography.button.fontSize
            );
            assert.equal(text.props.numberOfLines, undefined);
            assert.notEqual(text.props.allowFontScaling, false);
            button.props.onPress();
        }
        assert.equal(presses, 5);
        for (const props of [
            { disabled: true },
            { busy: true },
            { disabled: true, busy: true },
        ]) {
            const button = h.render(Button, {
                ...props,
                label: 'Save',
                accessibilityState: { selected: true },
            });
            assert.equal(button.props.disabled, true);
            assert.equal(button.props.accessibilityState.selected, true);
            assert.equal(
                button.props.accessibilityState.busy,
                Boolean(props.busy)
            );
            assert.equal(button.props.accessibilityState.disabled, true);
            assert.equal(textNodes(button)[0].props.children, 'Save');
            assert.equal(
                style(button.props.style).backgroundColor,
                tokens.DormlyColors.action.disabled
            );
            assert.equal(
                nodes(button).some((node) => node.type === 'ActivityIndicator'),
                Boolean(props.busy)
            );
        }
    });
}

test('button focus, style functions, native props and ref are preserved', () => {
    const h = harness();
    const Button = h.load(root + 'ui/ActionButton.tsx').default;
    const events = [];
    const ref = { current: null };
    const props = {
        label: 'Save',
        ref,
        testID: 'save',
        className: 'mx-2',
        onFocus: (event) => events.push(event),
        onBlur: (event) => events.push(event),
        onPressIn: (event) => events.push(event),
        onPressOut: (event) => events.push(event),
        onHoverIn: (event) => events.push(event),
        onHoverOut: (event) => events.push(event),
        style: ({ pressed, hovered }) => ({
            marginTop: pressed ? 8 : 4,
            opacity: hovered ? 0.9 : 1,
        }),
    };
    let button = h.render(Button, props);
    assert.equal(button.props.ref, ref);
    assert.equal(button.props.testID, 'save');
    assert.equal(button.props.className, 'mx-2');
    button.props.onPressIn('press-in');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).marginTop, 8);
    button.props.onPressOut('press-out');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).marginTop, 4);
    button.props.onHoverIn('hover-in');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).opacity, 0.9);
    button.props.onHoverOut('hover-out');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).opacity, 1);
    assert.equal(style(button.props.style).outlineWidth, 0);
    button.props.onFocus('focus-event');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).outlineWidth, 2);
    button.props.onBlur('blur-event');
    button = h.render(Button, props);
    assert.equal(style(button.props.style).outlineWidth, 0);
    assert.deepEqual(events, [
        'press-in',
        'press-out',
        'hover-in',
        'hover-out',
        'focus-event',
        'blur-event',
    ]);
});

test('icon button requires a persistent name and minimum48 target including busy state', () => {
    const h = harness();
    const { IconButton } = h.load(root + 'ui/ActionButton.tsx');
    for (const busy of [false, true]) {
        const button = h.render(IconButton, {
            accessibilityLabel: 'Open notifications',
            icon: (color) => React.createElement('Artwork', { color }),
            busy,
        });
        assert.equal(button.props.accessibilityLabel, 'Open notifications');
        assert.equal(style(button.props.style).minWidth, 48);
        assert.equal(style(button.props.style).minHeight, 48);
        assert.equal(button.props.disabled, busy);
        assert.equal(textNodes(button).length, 0);
    }
});

test('ManagementButton legacy contract and explicit Everyday adapter remain compatible', () => {
    const h = harness();
    const { ManagementButton } = h.load(
        root + 'forms/ManagementFormControls.tsx'
    );
    let calls = 0;
    const onPress = () => calls++;
    const legacyTree = h.render(ManagementButton, {
        label: 'Confirm',
        onPress,
        disabled: true,
        destructive: true,
    });
    const legacy = nodes(legacyTree).find((node) => node.type === 'TouchableOpacity');
    assert.match(legacy.props.className, /bg-slate-300/);
    assert.equal(style(legacy.props.style).minHeight, 48);
    assert.equal(legacy.props.onPress, onPress);
    assert.equal(legacy.props.disabled, true);
    assert.equal(
        nodes(legacy).some((node) => node.type === 'ActivityIndicator'),
        false
    );
    const legacyBusyTree = h.render(ManagementButton, {
        label: 'Save',
        onPress: () => {},
        busy: true,
    });
    const legacyBusy = nodes(legacyBusyTree).find((node) => node.type === 'TouchableOpacity');
    assert.equal(legacyBusy.props.disabled, true);
    assert.equal(legacyBusy.props.accessibilityState.busy, true);
    assert.equal(textNodes(legacyBusy)[0].props.children, 'Save');
    assert.equal(
        style(legacyBusy.props.style).backgroundColor,
        tokens.DormlyColors.action.disabled
    );
    const everydayTree = h.render(ManagementButton, {
        label: 'Confirm',
        onPress,
        variant: 'everyday',
        tone: 'outline',
        destructive: true,
        busy: true,
    });
    const everyday = nodes(everydayTree).find((node) => node.type === 'Pressable');
    assert.equal(everyday.props.disabled, true);
    assert.equal(everyday.props.accessibilityState.busy, true);
    const enabledTree = h.render(ManagementButton, {
        label: 'Confirm',
        onPress,
        variant: 'everyday',
        destructive: true,
    });
    const enabled = nodes(enabledTree).find((node) => node.type === 'Pressable');
    assert.equal(
        style(enabled.props.style).backgroundColor,
        tokens.DormlyColors.action.destructive
    );
    enabled.props.onPress();
    assert.equal(calls, 1);
});

test('button density presets keep an independent touch target and scalable system label', () => {
    const h = harness('ios');
    const { default: ActionButton } = h.load(root + 'ui/ActionButton.tsx');
    for (const [size, dimensions] of Object.entries(tokens.DormlyButton.sizes)) {
        const tree = h.render(ActionButton, {
            size,
            label: 'Edit',
            style: { height: 90, marginTop: 8, alignSelf: 'flex-start' },
            textStyle: { fontSize: 22, color: 'red' },
        });
        const surface = nodes(tree).find((node) => node.type === 'Pressable');
        assert.equal(style(tree.props.style).minHeight, 48);
        assert.equal(style(tree.props.style).marginTop, 8);
        assert.equal(style(surface.props.style).height, undefined);
        for (const [key, value] of Object.entries(dimensions))
            assert.equal(style(surface.props.style)[key], value, key);
        assert.equal(style(surface.props.style).borderWidth, 1);
        assert.equal(surface.props.hitSlop.left, 0);
        const label = textNodes(tree)[0];
        assert.equal(style(label.props.style).fontSize, 13);
        assert.equal(style(label.props.style).lineHeight, 18);
        assert.equal(style(label.props.style).fontWeight, '600');
        assert.equal(style(label.props.style).color, 'red');
        assert.notEqual(label.props.allowFontScaling, false);
    }
});

test('borderless labeled buttons preserve the compact target and press behavior', () => {
    const h = harness();
    const { LabeledButton } = h.load(root + 'ui/ActionButton.tsx');
    let presses = 0;
    for (const borderless of [false, true]) {
        const tree = h.render(LabeledButton, {
            size: 'compact',
            borderless,
            accessibilityLabel: 'View assignment history',
            onPress: () => { presses += 1; },
        });
        const button = nodes(tree).find((node) => node.type === 'TouchableOpacity');
        assert.equal(style(tree.props.style).minHeight, 48);
        assert.equal(style(button.props.style).borderWidth, borderless ? 0 : 1);
        assert.equal(button.props.accessibilityLabel, 'View assignment history');
        button.props.onPress();
    }
    assert.equal(presses, 2);
});

test('a borderless ghost action retains its message background and touch target', () => {
    const h = harness();
    const ActionButton = h.load(root + 'ui/ActionButton.tsx').default;
    const onPress = () => {};
    const backgroundColor = tokens.DormlyColors.status.danger;
    const tree = h.render(ActionButton, {
        size: 'standard',
        variant: 'ghost',
        borderless: true,
        label: 'Tap to retry',
        onPress,
        style: { backgroundColor },
    });
    const button = nodes(tree).find((node) => node.type === 'Pressable');
    assert.equal(style(tree.props.style).minHeight, 48);
    assert.equal(style(button.props.style).borderWidth, 0);
    assert.equal(style(button.props.style).backgroundColor, backgroundColor);
    assert.equal(button.props.onPress, onPress);
});

test('recipe colors own the surface and label at every density', () => {
    const h = harness();
    const Button = h.load(root + 'ui/ActionButton.tsx').default;
    for (const [size, geometry] of Object.entries(tokens.DormlyButton.sizes)) {
        for (const [colorStyle, background, borderWidth] of [
            ['outline', '#FFFFFF', 1], ['borderless', '#E8F0FE', 0], ['ghost', 'transparent', 0],
        ]) {
            const tree = h.render(Button, {
                label: 'Edit', size, colorStyle, colorFamily: 'blue',
                className: 'flex-1 bg-red-500 active:bg-red-900 shadow-xl border-red-500',
                style: () => ({
                    flex: 1, marginTop: 8, backgroundColor: 'red', borderColor: 'red',
                    borderTopColor: 'red', borderWidth: 3, borderTopWidth: 4,
                    boxShadow: '0px 2px 8px red', opacity: 0.2,
                }),
                textStyle: { color: 'red', opacity: 0.2, backgroundColor: 'red' },
                icon: (color) => React.createElement('Artwork', { color }),
                android_ripple: { color: 'red' },
                variant: 'destructive', borderless: true, // recipe wins even for untyped callers
            });
            const surface = nodes(tree).find((node) => node.type === 'Pressable');
            const appearance = style(surface.props.style);
            assert.equal(tree.props.className, 'flex-1');
            assert.equal(style(tree.props.style).minHeight, 48);
            assert.equal(style(tree.props.style).marginTop, 8);
            assert.equal(style(tree.props.style).flex, 1);
            for (const [key, value] of Object.entries(geometry)) assert.equal(appearance[key], value, key);
            assert.equal(appearance.backgroundColor, background);
            assert.equal(appearance.borderWidth, borderWidth);
            assert.equal(appearance.borderColor, borderWidth ? '#93C5FD' : 'transparent');
            assert.equal(appearance.borderTopWidth, undefined);
            assert.equal(appearance.borderTopColor, undefined);
            assert.equal(appearance.boxShadow, undefined);
            assert.equal(appearance.opacity, undefined);
            assert.equal(surface.props.android_ripple, undefined);
            assert.equal(style(textNodes(tree)[0].props.style).color, '#1D4ED8');
            assert.equal(style(textNodes(tree)[0].props.style).backgroundColor, undefined);
            assert.equal(style(textNodes(tree)[0].props.style).opacity, 1);
            assert.equal(nodes(tree).find((node) => node.type === 'Artwork').props.color, '#1D4ED8');
        }
    }
});

test('Ghost recipes preserve a transparent surface, focus ring and content-only feedback', () => {
    const h = harness();
    const Button = h.load(root + 'ui/ActionButton.tsx').default;
    const onPress = () => {};
    const props = {
        label: 'View History', colorStyle: 'ghost', colorFamily: 'green', size: 'compact', onPress,
        icon: (color) => React.createElement('Artwork', { color }),
    };
    const render = (overrides) => {
        const tree = h.render(Button, { ...props, ...overrides });
        const surface = nodes(tree).find((node) => node.type === 'Pressable');
        const appearance = style(surface.props.style);
        assert.equal(appearance.backgroundColor, 'transparent');
        assert.equal(appearance.borderColor, 'transparent');
        assert.equal(appearance.borderWidth, 0);
        assert.equal(appearance.opacity, undefined);
        const artwork = nodes(tree).find((node) => node.type === 'Artwork');
        const content = nodes(tree).find((node) => node.props.accessibilityElementsHidden && node.type === 'View');
        assert.equal(artwork.props.color, '#15803D');
        return { tree, surface, appearance, content, label: textNodes(tree)[0] };
    };
    let state = render();
    state.surface.props.onHoverIn();
    state.surface.props.onFocus();
    state.surface.props.onPressIn();
    state = render();
    assert.equal(state.appearance.outlineWidth, 2);
    assert.equal(style(state.content.props.style).opacity, 0.6);
    assert.equal(style(state.label.props.style).opacity, 0.6);
    state.surface.props.onPressOut();
    assert.equal(style(render().label.props.style).opacity, 1);
    render().surface.props.onPressIn();
    state = render({ disabled: true });
    assert.equal(state.surface.props.disabled, true);
    assert.equal(state.surface.props.onPress, undefined);
    assert.equal(style(state.label.props.style).opacity, 0.4);
    assert.equal(style(render().label.props.style).opacity, 1);
    state = render({ busy: true });
    assert.equal(state.surface.props.accessibilityState.busy, true);
    assert.equal(state.surface.props.onPress, undefined);
    assert.equal(nodes(state.tree).find((node) => node.type === 'ActivityIndicator').props.color, '#15803D');
});

test('IconButton and custom LabeledButton share the recipe, touch targets and locked state', () => {
    const h = harness();
    const { IconButton, LabeledButton } = h.load(root + 'ui/ActionButton.tsx');
    const recipe = { colorStyle: 'ghost', colorFamily: 'red' };
    const artwork = (color) => React.createElement('Artwork', { color });
    let tree = h.render(IconButton, { ...recipe, accessibilityLabel: 'Remove', icon: artwork, busy: true });
    assert.equal(style(tree.props.style).minHeight, 48);
    assert.equal(style(tree.props.style).backgroundColor, 'transparent');
    assert.equal(tree.props.accessibilityLabel, 'Remove');
    assert.equal(nodes(tree).find((node) => node.type === 'ActivityIndicator').props.color, '#B91C1C');

    const props = {
        ...recipe, size: 'standard', accessibilityLabel: 'Move out',
        layoutClassName: 'mt-3 shadow-xl', className: 'flex-row gap-2 bg-red-500',
        children: ({ icon, label }) => [icon(artwork), label({ children: 'Move out', style: { color: 'blue' } })],
    };
    const render = (extra) => {
        tree = h.render(LabeledButton, { ...props, ...extra });
        return nodes(tree).find((node) => node.type === 'Pressable');
    };
    let surface = render();
    assert.equal(tree.props.className, 'mt-3');
    assert.equal(surface.props.className, 'flex-row gap-2');
    assert.equal(style(surface.props.style).flexDirection, 'row');
    assert.equal(style(render({ className: 'flex-col' }).props.style).flexDirection, 'column');
    assert.equal(style(render({ style: { flexDirection: 'row-reverse' } }).props.style).flexDirection, 'row-reverse');
    assert.equal(style(tree.props.style).minHeight, 48);
    surface.props.onPressIn();
    surface = render();
    assert.equal(style(surface.props.style).borderWidth, 0);
    assert.equal(style(textNodes(tree)[0].props.style).color, '#B91C1C');
    assert.equal(style(textNodes(tree)[0].props.style).opacity, 0.6);
    assert.equal(style(nodes(tree).find((node) => node.props.accessibilityElementsHidden).props.style).opacity, 0.6);
    surface = render({ busy: true });
    assert.equal(surface.props.disabled, true);
    assert.equal(style(surface.props.style).minWidth, 88);
    assert.equal(textNodes(tree)[0].props.children, 'Move out');
    assert.equal(nodes(tree).find((node) => node.type === 'ActivityIndicator').props.color, '#B91C1C');
});

test('SectionCard preserves legacy classes/children/View props and opt-in style precedence', () => {
    const h = harness();
    const Card = h.load(root + 'ui/SectionCard.tsx').default;
    const onLayout = () => {};
    const custom = { marginTop: 24, padding: 32 };
    for (const variant of [undefined, 'section', 'grouped', 'elevated']) {
        const card = h.render(Card, {
            variant,
            style: custom,
            onLayout,
            testID: 'card',
            className: 'mx-4',
            children: React.createElement('Content'),
        });
        assert.equal(card.type, 'View');
        assert.equal(card.props.onLayout, onLayout);
        assert.equal(card.props.testID, 'card');
        assert.equal(style(card.props.style).padding, 32);
        assert.ok(nodes(card).some((node) => node.type === 'Content'));
        assert.equal(
            nodes(card).some((node) => node.type === 'Pressable'),
            false
        );
        assert.ok(card.props.className.endsWith('mx-4'));
        if (variant === undefined)
            assert.equal(
                card.props.className,
                'bg-white rounded-2xl p-4 border-gray-900 mx-4'
            );
        assert.equal(
            style(card.props.style).boxShadow,
            variant === 'section' ? undefined : tokens.DormlyShadow.listItem.boxShadow
        );
    }
});

test('readonly/metadata/history rows wrap complete strings and retain numeric fontVariant', () => {
    const h = harness();
    const Row = h.load(root + 'data-display/DataRow.tsx').default;
    for (const variant of ['information', 'metadata', 'history']) {
        const row = h.render(Row, {
            variant,
            title: 'Nguyễn Thị Ánh — tên dài',
            value: '123.456.789.000 ₫',
            numeric: true,
            supportingText: 'Thông tin bổ sung',
            metadata: '2026-11-18 • original date string',
        });
        assert.equal(
            nodes(row).some(
                (node) => node.type === 'Pressable' || node.type === 'Icon'
            ),
            false
        );
        assert.equal(textNodes(row).length, 4);
        assert.ok(
            textNodes(row).every(
                (node) =>
                    node.props.numberOfLines === undefined &&
                    node.props.allowFontScaling !== false
            )
        );
        assert.equal(textNodes(row)[1].props.children, '123.456.789.000 ₫');
        assert.deepEqual(style(textNodes(row)[1].props.style).fontVariant, [
            'tabular-nums',
        ]);
    }
});

test('navigation action and trailing control are sibling targets, with separate callbacks', () => {
    const h = harness();
    const Row = h.load(root + 'data-display/DataRow.tsx').default;
    let main = 0;
    let trailing = 0;
    const trailingAction = React.createElement('Pressable', {
        testID: 'trailing',
        onPress: () => trailing++,
    });
    const props = {
        variant: 'navigation',
        title: 'Open resident',
        value: 'Nguyễn Thị Ánh',
        onPress: () => main++,
        trailingAction,
        navigationProps: {
            accessibilityState: { expanded: true },
            disabled: false,
        },
    };
    const row = h.render(Row, props);
    const targets = nodes(row).filter((node) => node.type === 'Pressable');
    assert.equal(targets.length, 2);
    assert.equal(nodes(targets[0]).includes(targets[1]), false);
    assert.equal(
        targets[0].props.accessibilityLabel,
        'Open resident, Nguyễn Thị Ánh'
    );
    assert.equal(targets[0].props.accessibilityState.expanded, true);
    targets[1].props.onPress();
    assert.equal(main, 0);
    assert.equal(trailing, 1);
    targets[0].props.onPress();
    assert.equal(main, 1);
    assert.equal(
        style(targets[0].props.style({ pressed: true })).minHeight,
        48
    );
});

test('InfoRow and ActionRow keep legacy defaults and map opt-in slots without inventing navigation', () => {
    const h = harness();
    const Info = h.load(root + 'data-display/InfoRow.tsx').default;
    const Action = h.load(root + 'data-display/ActionRow.tsx').default;
    const info = h.render(Info, {
        label: 'Reference',
        value: 'long-reference',
        children: null,
    });
    assert.equal(textNodes(info)[1].props.numberOfLines, 1);
    const modern = h.render(Info, {
        variant: 'everyday',
        label: 'Reference',
        value: 'long-reference',
        children: null,
    });
    assert.ok(
        textNodes(modern).every(
            (node) => node.props.numberOfLines === undefined
        )
    );
    const oldAction = h.render(Action, { label: 'Settings' });
    assert.equal(oldAction.type, 'TouchableOpacity');
    assert.ok(nodes(oldAction).some((node) => node.type === 'Icon'));
    const readonly = h.render(Action, {
        variant: 'everyday',
        label: 'Information',
    });
    assert.equal(
        nodes(readonly).some(
            (node) => node.type === 'Pressable' || node.type === 'Icon'
        ),
        false
    );
});
