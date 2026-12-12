const { test } = require('node:test');
const assert = require('node:assert/strict');
const postcss = require('postcss');
const tailwind = require('tailwindcss');
const resolveConfig = require('tailwindcss/resolveConfig');
const { cssToReactNativeRuntime } = require('react-native-css-interop/css-to-rn');
const {
    DormlyColors: colors,
    DormlySpacing: spacing,
    DormlyRadius: radius,
    DormlyShadow: shadow,
    DormlyInput: input,
    DormlyTypographyPlatforms: typography,
} = require('../src/theme/dormly-tokens');

function contrast(foreground, background) {
    const luminance = (hex) => {
        const channels = [1, 3, 5].map((offset) => {
            const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return channels.reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
    };
    const [low, high] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
    return (high + 0.05) / (low + 0.05);
}

test('semantic foregrounds retain text contrast in action, selection and status states', () => {
    const pairs = [
        [colors.text.primary, colors.background.canvas],
        [colors.text.secondary, colors.surface.default],
        [colors.text.muted, colors.background.canvas],
        [colors.action.onPrimary, colors.action.primary],
        [colors.action.onPressed, colors.action.primaryPressed],
        [colors.action.onSecondary, colors.action.secondary],
        [colors.action.onSecondary, colors.action.secondaryPressed],
        [colors.action.onGhost, colors.surface.default],
        [colors.action.onDestructive, colors.action.destructive],
        [colors.action.onDestructivePressed, colors.action.destructivePressed],
        [colors.action.onDisabled, colors.action.disabled],
        [colors.selection.foreground, colors.selection.background],
        ...['Success', 'Warning', 'Danger', 'Info', 'Neutral'].map((name) => [
            colors.status[`on${name}`], colors.status[name.toLowerCase()],
        ]),
    ];
    for (const [foreground, background] of pairs) {
        assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
    }
    assert.ok(contrast(colors.border.control, colors.surface.default) >= 3);
    assert.ok(contrast(colors.focus.ring, colors.surface.default) >= 3);
});

async function withPlatform(platform, run) {
    const previous = process.env.NATIVEWIND_OS;
    process.env.NATIVEWIND_OS = platform;
    const configPath = require.resolve('../tailwind.config.js');
    delete require.cache[configPath];
    try {
        return await run(require(configPath));
    } finally {
        if (previous === undefined) delete process.env.NATIVEWIND_OS;
        else process.env.NATIVEWIND_OS = previous;
        delete require.cache[configPath];
    }
}

async function compile(config, classes) {
    const { css } = await postcss([
        tailwind({ ...config, content: [{ raw: classes, extension: 'html' }] }),
    ]).process('@tailwind utilities;', { from: undefined });
    return { css, native: cssToReactNativeRuntime(css, { inlineRem: 14 }) };
}

function styleOf(compiled, name) {
    const rule = compiled.rules[name];
    assert.ok(rule, `Missing compiled class ${name}`);
    assert.equal(rule.warnings, undefined, `${name} has native compiler warnings`);
    return Object.assign({}, ...rule.n.flatMap((entry) => entry.d ?? []).map(([style]) => style));
}

test('existing screen, canvas and card shadow values stay distinct and unchanged', () => {
    assert.equal(colors.background.screen, '#F4FAFD');
    assert.equal(colors.background.canvas, '#F8FAFC');
    assert.equal(shadow.listItem.boxShadow, '0px 2px 8px rgba(15, 23, 42, 0.06)');
});

test('the shared field icon row matches the Settings reference on Android, iOS and web', async () => {
    assert.equal(input.iconSize, 18);
    for (const platform of ['android', 'ios', 'web']) {
        await withPlatform(platform, async (config) => {
            const { css, native } = await compile(config, 'dormly-input-icon-row px-3 gap-2');
            if (platform === 'web') {
                const selectors = new Map();
                postcss.parse(css).walkRules((rule) => {
                    selectors.set(rule.selector, Object.fromEntries(
                        rule.nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value])
                    ));
                });
                assert.deepEqual(selectors.get('.dormly-input-icon-row'), {
                    ...selectors.get('.px-3'),
                    ...selectors.get('.gap-2'),
                });
            } else {
                assert.deepEqual(styleOf(native, 'dormly-input-icon-row'), {
                    ...styleOf(native, 'px-3'),
                    ...styleOf(native, 'gap-2'),
                });
            }
        });
    }
});

test('namespaced extensions leave all legacy Tailwind theme values intact', async () => {
    await withPlatform('android', (config) => {
        const before = resolveConfig({ ...config, theme: { extend: {} } });
        const after = resolveConfig(config);
        for (const scale of ['colors', 'spacing', 'borderRadius', 'fontSize', 'fontFamily']) {
            for (const [name, value] of Object.entries(before.theme[scale])) {
                assert.deepEqual(after.theme[scale][name], value, `Changed legacy ${scale}.${name}`);
            }
        }
    });
});

for (const platform of ['android', 'ios']) {
    test(`${platform}: NativeWind and RN tokens agree without changing legacy rem utilities`, async () => {
        await withPlatform(platform, async (config) => {
            const { native } = await compile(config, [
                'p-dormly-screen', 'gap-dormly-12', 'rounded-dormly-card',
                'bg-dormly-action-primary', 'text-dormly-action-on-primary',
                'bg-dormly-background-screen',
                'text-dormly-body', 'text-dormly-button', 'text-dormly-numeric',
                'p-4', 'rounded-xl', 'text-base',
            ].join(' '));
            const roles = platform === 'ios' ? typography.ios : typography.default;
            assert.equal(styleOf(native, 'p-dormly-screen').padding, spacing[16]);
            assert.equal(styleOf(native, 'gap-dormly-12').rowGap, spacing[12]);
            assert.equal(styleOf(native, 'rounded-dormly-card').borderRadius, radius.card);
            assert.equal(styleOf(native, 'bg-dormly-action-primary').backgroundColor, colors.action.primary.toLowerCase());
            assert.deepEqual(styleOf(native, 'bg-dormly-background-screen'), { backgroundColor: '#f4fafd' });
            assert.equal(styleOf(native, 'text-dormly-action-on-primary').color, colors.action.onPrimary.toLowerCase());
            assert.deepEqual(styleOf(native, 'text-dormly-body'), roles.body);
            assert.deepEqual(styleOf(native, 'text-dormly-button'), roles.button);
            const { fontVariant, ...numericGeometry } = roles.numeric;
            assert.deepEqual(styleOf(native, 'text-dormly-numeric'), numericGeometry);
            // This installed compiler does not support Tailwind's tabular-nums on native.
            // RN callers use the role's fontVariant through style instead.
            assert.deepEqual(fontVariant, ['tabular-nums']);
            assert.equal(styleOf(native, 'p-4').padding, 14);
            assert.equal(styleOf(native, 'rounded-xl').borderRadius, 10.5);
            assert.equal(styleOf(native, 'text-base').fontSize, 14);
        });
    });
}

test('web gets opt-in role utilities without an iOS build leaking into its type scale', async () => {
    await withPlatform('web', async (config) => {
        const { css } = await compile(config, 'text-dormly-body p-dormly-screen rounded-dormly-modal bg-dormly-background-screen');
        const rules = {};
        postcss.parse(css).walkRules((rule) => {
            rules[rule.selector] = Object.fromEntries(rule.nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value]));
        });
        assert.equal(rules['.text-dormly-body']['font-size'], '16px');
        assert.equal(rules['.text-dormly-body']['line-height'], '24px');
        assert.equal(rules['.p-dormly-screen'].padding, '16px');
        assert.equal(rules['.rounded-dormly-modal']['border-radius'], '24px');
        assert.equal(rules['.bg-dormly-background-screen']['background-color'], 'rgb(244 250 253 / var(--tw-bg-opacity, 1))');
    });
});
