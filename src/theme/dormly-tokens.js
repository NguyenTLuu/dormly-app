// Shared, side-effect-free data for the RN theme entry point and Tailwind's Node process.
// Keep this CommonJS module free of runtime React Native imports.

const color = /** @type {const} */ ({
    white: '#FFFFFF',
    transparent: 'transparent',
    blue: {
        50: '#EFF6FF',
        100: '#DBEAFE',
        200: '#BFDBFE',
        300: '#93C5FD',
        500: '#3B82F6',
        600: '#2563EB',
        700: '#1D4ED8',
        800: '#1E40AF',
    },
    slate: {
        50: '#F8FAFC',
        100: '#F1F5F9',
        200: '#E2E8F0',
        300: '#CBD5E1',
        500: '#64748B',
        600: '#475569',
        800: '#1E293B',
        900: '#0F172A',
    },
    green: { 100: '#DCFCE7', 800: '#166534' },
    amber: { 100: '#FEF3C7', 800: '#92400E' },
    red: { 100: '#FEE2E2', 700: '#B91C1C', 800: '#991B1B' },
});

const spacing = /** @type {const} */ ({
    4: 4,
    8: 8,
    12: 12,
    16: 16,
    24: 24,
    32: 32,
});

const radius = /** @type {const} */ ({ 12: 12, 16: 16, 24: 24 });
const fontWeight = /** @type {const} */ ({
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
});

const DormlyPrimitives = /** @type {const} */ ({
    color,
    spacing,
    radius,
    fontWeight,
});

// Light palette only. Defining these tokens does not change the app's theme mode.
const DormlyColors = /** @type {const} */ ({
    background: { canvas: color.slate[50], screen: '#F4FAFD' },
    surface: { default: color.white, subtle: color.slate[100] },
    text: {
        primary: color.slate[900],
        secondary: color.slate[600],
        muted: color.slate[500],
    },
    action: {
        primary: color.blue[600],
        onPrimary: color.white,
        primaryPressed: color.blue[700],
        onPressed: color.white,
        secondary: color.blue[100],
        onSecondary: color.blue[700],
        secondaryPressed: color.blue[200],
        ghost: color.transparent,
        onGhost: color.blue[700],
        destructive: color.red[700],
        onDestructive: color.white,
        destructivePressed: color.red[800],
        onDestructivePressed: color.white,
        disabled: color.slate[200],
        onDisabled: color.slate[600],
    },
    selection: { background: color.blue[100], foreground: color.blue[700] },
    border: { decorative: color.slate[200], control: '#8C96A2', neutral: '#B8C5D5' },
    focus: { ring: color.blue[700] },
    status: {
        success: color.green[100],
        onSuccess: color.green[800],
        warning: color.amber[100],
        onWarning: color.amber[800],
        danger: color.red[100],
        onDanger: color.red[800],
        info: color.blue[50],
        onInfo: color.blue[800],
        neutral: color.slate[100],
        onNeutral: color.slate[600],
    },
    loading: { indicator: color.blue[600] },
    scrim: 'rgba(15, 23, 42, 0.40)',
});

const DormlySpacing = spacing;
const DormlyLayout = /** @type {const} */ ({
    screen: spacing[16],
    section: spacing[24],
    card: spacing[16],
    row: spacing[12],
    rowComfortable: spacing[16],
    fieldLabel: spacing[8],
    fieldFeedback: spacing[4],
    itemGap: spacing[12],
});

const DormlyRadius = /** @type {const} */ ({
    input: radius[16],
    button: radius[12],
    control: radius[12],
    card: radius[16],
    groupedSurface: radius[16],
    modal: radius[24],
});

/** @type {NonNullable<import('react-native').TextStyle['fontVariant']>} */
const numericFontVariant = ['tabular-nums'];

// No fontFamily, color, scaling cap or wrapping limit: native Text keeps those policies.
const defaultTypography = /** @type {const} */ ({
    pageTitle: { fontSize: 24, lineHeight: 30, fontWeight: fontWeight.bold },
    detailTitle: {
        fontSize: 20,
        lineHeight: 28,
        fontWeight: fontWeight.semibold,
    },
    section: { fontSize: 18, lineHeight: 24, fontWeight: fontWeight.semibold },
    body: { fontSize: 16, lineHeight: 24, fontWeight: fontWeight.regular },
    supporting: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: fontWeight.regular,
    },
    fieldLabel: { fontSize: 14, lineHeight: 20, fontWeight: fontWeight.medium },
    caption: { fontSize: 13, lineHeight: 18, fontWeight: fontWeight.medium },
    navigation: { fontSize: 13, lineHeight: 18, fontWeight: fontWeight.medium },
    status: { fontSize: 13, lineHeight: 18, fontWeight: fontWeight.semibold },
    button: { fontSize: 16, lineHeight: 24, fontWeight: fontWeight.semibold },
    numeric: {
        fontSize: 24,
        lineHeight: 32,
        fontWeight: fontWeight.semibold,
        fontVariant: numericFontVariant,
    },
    numericLarge: {
        fontSize: 28,
        lineHeight: 36,
        fontWeight: fontWeight.semibold,
        fontVariant: numericFontVariant,
    },
});

const DormlyTypographyPlatforms = /** @type {const} */ ({
    default: defaultTypography,
    ios: {
        ...defaultTypography,
        body: { ...defaultTypography.body, fontSize: 17, lineHeight: 25 },
        button: { ...defaultTypography.button, fontSize: 17, lineHeight: 25 },
    },
});

module.exports = {
    DormlyShadow: {
        listItem: { boxShadow: '0px 2px 8px rgba(15, 23, 42, 0.06)' },
    },
    DormlyButton: {
        target: 48,
        borderWidth: 1,
        label: { fontSize: 13, lineHeight: 18, fontWeight: fontWeight.semibold },
        sizes: {
            compact: { minHeight: 32, minWidth: 72, borderRadius: 10, paddingHorizontal: spacing[16], paddingVertical: 6 },
            standard: { minHeight: 40, minWidth: 88, borderRadius: DormlyRadius.button, paddingHorizontal: spacing[16], paddingVertical: spacing[8] },
            form: { minHeight: 48, minWidth: 96, borderRadius: DormlyRadius.button, paddingHorizontal: 20, paddingVertical: spacing[12] },
        },
    },
    DormlyInput: {
        frame: { minHeight: 50, borderRadius: DormlyRadius.input },
        text: { fontSize: 14, lineHeight: 20, paddingVertical: 14 },
        iconSize: 18,
    },
    DormlyPrimitives,
    DormlyColors,
    DormlySpacing,
    DormlyLayout,
    DormlyRadius,
    DormlyTypographyPlatforms,
};
