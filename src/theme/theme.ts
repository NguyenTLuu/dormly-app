/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import type { TextStyle } from 'react-native';
import { Platform } from 'react-native';
import { DormlyTypographyPlatforms } from './dormly-tokens';

// Additive Everyday API. Existing Colors/Fonts/Spacing exports below keep their values.
export {
    DormlyButton,
    DormlyColors,
    DormlyInput,
    DormlyLayout,
    DormlyPrimitives,
    DormlyRadius,
    DormlyShadow,
    DormlySpacing,
    DormlyTypographyPlatforms,
} from './dormly-tokens';

export { DormlyButtonColorRecipes, resolveButtonColors } from './button-colors';
export type { ButtonColorFamily, ButtonColorState, ButtonColorStyle } from './button-colors';

export type DormlyTextRole = keyof typeof DormlyTypographyPlatforms.default;

export const DormlyTypography = Platform.select<
    Record<DormlyTextRole, TextStyle>
>({
    ios: DormlyTypographyPlatforms.ios,
    default: DormlyTypographyPlatforms.default,
}) satisfies Record<DormlyTextRole, TextStyle>;

export const Colors = {
    light: {
        text: '#000000',
        background: '#ffffff',
        backgroundElement: '#F0F0F3',
        backgroundSelected: '#E0E1E6',
        textSecondary: '#60646C',
    },
    dark: {
        text: '#ffffff',
        background: '#000000',
        backgroundElement: '#212225',
        backgroundSelected: '#2E3135',
        textSecondary: '#B0B4BA',
    },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
    ios: {
        /** iOS `UIFontDescriptorSystemDesignDefault` */
        sans: 'system-ui',
        /** iOS `UIFontDescriptorSystemDesignSerif` */
        serif: 'ui-serif',
        /** iOS `UIFontDescriptorSystemDesignRounded` */
        rounded: 'ui-rounded',
        /** iOS `UIFontDescriptorSystemDesignMonospaced` */
        mono: 'ui-monospace',
    },
    default: {
        sans: 'normal',
        serif: 'serif',
        rounded: 'normal',
        mono: 'monospace',
    },
    web: {
        sans: 'var(--font-display)',
        serif: 'var(--font-serif)',
        rounded: 'var(--font-rounded)',
        mono: 'var(--font-mono)',
    },
});

export const Spacing = {
    half: 2,
    one: 4,
    two: 8,
    three: 16,
    four: 24,
    five: 32,
    six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
