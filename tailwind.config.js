const {
    DormlyColors,
    DormlyInput,
    DormlySpacing,
    DormlyLayout,
    DormlyRadius,
    DormlyShadow,
    DormlyTypographyPlatforms,
} = require('./src/theme/dormly-tokens');

const kebabCase = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const colorNames = (tokens) => Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [
        kebabCase(name),
        typeof value === 'string' ? value : colorNames(value),
    ]),
);
const dimensions = (tokens) => Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [`dormly-${kebabCase(name)}`, `${value}px`]),
);

// NativeWind's existing Metro adapter sets NATIVEWIND_OS per platform compilation.
const typography = process.env.NATIVEWIND_OS === 'ios'
    ? DormlyTypographyPlatforms.ios
    : DormlyTypographyPlatforms.default;

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './src/app/**/*.{js,jsx,ts,tsx}',
        './src/components/**/*.{js,jsx,ts,tsx}',
        './src/features/**/*.{js,jsx,ts,tsx}',
    ],
    presets: [require('nativewind/preset')],
    theme: {
        // Namespaced additions only: existing colors, rem scale and defaults are unchanged.
        extend: {
            colors: { dormly: colorNames(DormlyColors) },
            spacing: dimensions({ ...DormlySpacing, ...DormlyLayout }),
            borderRadius: dimensions(DormlyRadius),
            boxShadow: { 'dormly-card': DormlyShadow.listItem.boxShadow },
            fontSize: Object.fromEntries(Object.entries(typography).map(([role, style]) => [
                `dormly-${kebabCase(role)}`,
                [`${style.fontSize}px`, {
                    lineHeight: `${style.lineHeight}px`,
                    fontWeight: style.fontWeight,
                }],
            ])),
        },
    },
    plugins: [
        ({ addUtilities, theme }) => {
            const toCss = (values) => Object.fromEntries(
                Object.entries(values).map(([key, value]) => [kebabCase(key), `${value}px`]),
            );
            const { paddingVertical, ...inputText } = DormlyInput.text;
            addUtilities({
                '.dormly-input-frame': toCss(DormlyInput.frame),
                '.dormly-input-icon-row': {
                    paddingLeft: theme('spacing.3'),
                    paddingRight: theme('spacing.3'),
                    gap: theme('spacing.2'),
                },
                '.dormly-input-text': toCss({
                    ...inputText,
                    paddingTop: paddingVertical,
                    paddingBottom: paddingVertical,
                }),
            });
        },
    ],
};
