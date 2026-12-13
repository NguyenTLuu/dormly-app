import tokens from './dormly-tokens.js';

export type ButtonColorStyle = 'primary' | 'saturated' | 'outline' | 'borderless' | 'ghost';
export type ButtonColorFamily = 'blue' | 'green' | 'red' | 'slate' | 'amber' | 'orange';

export interface ButtonColorState {
    pressed?: boolean;
    disabled?: boolean;
    busy?: boolean;
}

interface ButtonColorRecipe {
    readonly background: string;
    readonly foreground: string;
    readonly border: string;
    readonly borderWidth: 0 | 1;
    readonly pressedBackground: string;
    readonly pressedBorder: string;
    readonly pressedContentOpacity: number;
}

const { DormlyColors: colors, DormlyPrimitives: { color } } = tokens;
const greenAction = '#15803D';
const slateStrong = '#334155';

const familyBorders = {
    blue: { border: color.blue[300], pressedBorder: '#60A5FA' },
    green: { border: '#86EFAC', pressedBorder: '#4ADE80' },
    red: { border: '#FCA5A5', pressedBorder: '#F87171' },
    slate: { border: color.slate[300], pressedBorder: '#94A3B8' },
    amber: { border: '#FCD34D', pressedBorder: '#F59E0B' },
    orange: { border: '#FDBA74', pressedBorder: '#FB923C' },
} as const;

function bordered(
    background: string,
    foreground: string,
    pressedBackground: string,
    borders: Pick<ButtonColorRecipe, 'border' | 'pressedBorder'>,
): ButtonColorRecipe {
    return { background, foreground, pressedBackground, ...borders, borderWidth: 1, pressedContentOpacity: 1 };
}

function primary(background: string, pressedBackground: string): ButtonColorRecipe {
    return bordered(background, color.white, pressedBackground, { border: background, pressedBorder: pressedBackground });
}

function borderless(background: string, foreground: string, pressedBackground: string): ButtonColorRecipe {
    return {
        background, foreground, pressedBackground,
        border: color.transparent, pressedBorder: color.transparent,
        borderWidth: 0, pressedContentOpacity: 1,
    };
}

function ghost(foreground: string): ButtonColorRecipe {
    return { ...borderless(color.transparent, foreground, color.transparent), pressedContentOpacity: 0.6 };
}

export const DormlyButtonColorRecipes = {
    primary: {
        blue: primary(color.blue[600], color.blue[700]),
        green: primary(greenAction, color.green[800]),
        red: primary(color.red[700], color.red[800]),
        slate: primary(color.slate[600], slateStrong),
        amber: primary('#B45309', color.amber[800]),
        orange: primary('#C2410C', '#9A3412'),
    },
    saturated: {
        blue: bordered(color.blue[100], color.blue[800], color.blue[200], familyBorders.blue),
        green: bordered(color.green[100], color.green[800], '#BBF7D0', familyBorders.green),
        red: bordered(color.red[100], color.red[800], '#FECACA', familyBorders.red),
        slate: bordered(color.slate[100], slateStrong, color.slate[200], familyBorders.slate),
        amber: bordered(color.amber[100], color.amber[800], '#FDE68A', familyBorders.amber),
        orange: bordered('#FFEDD5', '#9A3412', '#FED7AA', familyBorders.orange),
    },
    outline: {
        blue: bordered(color.white, color.blue[700], color.blue[50], familyBorders.blue),
        green: bordered(color.white, greenAction, '#F0FDF4', familyBorders.green),
        red: bordered(color.white, color.red[700], '#FEF2F2', familyBorders.red),
        slate: bordered(color.white, color.slate[600], color.slate[50], { ...familyBorders.slate, border: colors.border.neutral }),
        amber: bordered(color.white, color.amber[800], '#FFFBEB', familyBorders.amber),
        orange: bordered(color.white, '#C2410C', '#FFF7ED', familyBorders.orange),
    },
    borderless: {
        blue: borderless('#E8F0FE', color.blue[700], color.blue[100]),
        green: borderless('#E6F4EA', color.green[800], color.green[100]),
        red: borderless('#FCE8E8', color.red[700], color.red[100]),
        slate: borderless('#EEF2F6', color.slate[600], color.slate[200]),
        amber: borderless('#FFF4D6', color.amber[800], color.amber[100]),
        orange: borderless('#FFF7ED', '#9A3412', '#FFEDD5'),
    },
    ghost: {
        blue: ghost(color.blue[700]),
        green: ghost(greenAction),
        red: ghost(color.red[700]),
        slate: ghost(color.slate[600]),
        amber: ghost(color.amber[800]),
        orange: ghost('#C2410C'),
    },
} as const satisfies Record<ButtonColorStyle, Record<ButtonColorFamily, ButtonColorRecipe>>;

export function resolveButtonColors(
    colorStyle: ButtonColorStyle,
    colorFamily: ButtonColorFamily,
    { pressed = false, disabled = false, busy = false }: ButtonColorState = {},
) {
    const recipe = DormlyButtonColorRecipes[colorStyle][colorFamily];
    const unavailable = disabled || busy;
    const isPressed = pressed && !unavailable;
    const useDisabledPalette = unavailable && colorStyle !== 'ghost';
    const foreground = useDisabledPalette ? colors.action.onDisabled : recipe.foreground;
    const contentOpacity = colorStyle === 'ghost' && disabled
        ? 0.4
        : isPressed ? recipe.pressedContentOpacity : 1;

    return {
        background: useDisabledPalette
            ? colors.action.disabled
            : isPressed ? recipe.pressedBackground : recipe.background,
        foreground,
        iconColor: foreground,
        border: useDisabledPalette && recipe.borderWidth === 1
            ? colors.border.neutral
            : isPressed ? recipe.pressedBorder : recipe.border,
        borderWidth: recipe.borderWidth,
        contentOpacity,
        unavailable,
    };
}
