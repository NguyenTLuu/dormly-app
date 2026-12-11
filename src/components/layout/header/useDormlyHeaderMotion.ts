import type { ReactNode } from 'react';
import type { TextStyle } from 'react-native';
import { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

export function useDormlyHeaderMotion({
    progress,
    reduced,
    sizes,
    expandedContent,
    compactContentHeight,
    expandedRow,
    compactRow,
    expandedText,
    compactText,
    titleTextStyle,
    compactTitleTextStyle,
    defaultTitle,
    subtitle,
    subtitleAboveTitle,
    compactContent,
    children,
    width,
}: {
    progress: SharedValue<number>;
    reduced: boolean;
    sizes: { subtitle: number; footer: number; expandedCustom: number; compactCustom: number };
    expandedContent: number;
    compactContentHeight: number;
    expandedRow: number;
    compactRow: number;
    expandedText: number;
    compactText: number;
    titleTextStyle?: TextStyle;
    compactTitleTextStyle?: TextStyle;
    defaultTitle: { fontSize: number; lineHeight: number };
    subtitle?: string;
    subtitleAboveTitle: boolean;
    compactContent?: ReactNode;
    children?: ReactNode;
    width: number;
}) {
    const contentStyle = useAnimatedStyle(() => ({
        justifyContent: 'center',
        height: interpolate(
            progress.get(),
            [0, 1],
            [expandedContent, compactContentHeight]
        ),
        paddingTop: 10 - 6 * progress.get(),
        paddingBottom: 10 - 6 * progress.get(),
    }));
    const rowStyle = useAnimatedStyle(() => ({
        height: interpolate(progress.get(), [0, 1], [expandedRow, compactRow]),
    }));
    const textFrame = useAnimatedStyle(() => ({
        height: interpolate(
            progress.get(),
            [0, 1],
            [expandedText, compactText]
        ),
    }));
    const titleStyle = useAnimatedStyle(() => ({
        fontSize: interpolate(
            progress.get(),
            [0, 1],
            [
                titleTextStyle?.fontSize ?? defaultTitle.fontSize,
                compactTitleTextStyle?.fontSize ?? defaultTitle.fontSize,
            ]
        ),
        lineHeight: interpolate(
            progress.get(),
            [0, 1],
            [
                titleTextStyle?.lineHeight ?? defaultTitle.lineHeight,
                compactTitleTextStyle?.lineHeight ?? defaultTitle.lineHeight,
            ]
        ),
    }));
    const subtitleStyle = useAnimatedStyle(() => ({
        marginTop:
            subtitle && !subtitleAboveTitle ? 4 * (1 - progress.get()) : 0,
        marginBottom:
            subtitle && subtitleAboveTitle ? 4 * (1 - progress.get()) : 0,
        height: subtitle ? sizes.subtitle * (1 - progress.get()) : 0,
        opacity: reduced ? 1 : 1 - progress.get(),
    }));
    const footerStyle = useAnimatedStyle(() => ({
        height: sizes.footer * (1 - progress.get()),
        opacity: reduced ? 1 : 1 - progress.get(),
    }));
    const waveStyle = useAnimatedStyle(() => ({
        height: 44 * (1 - progress.get()),
        opacity: reduced ? 1 : 1 - progress.get(),
    }));
    const expandedCustomStyle = useAnimatedStyle(() => ({
        top: 10 - 6 * progress.get(),
        // Opaque legacy subtrees cannot share a text node. Never paint both titles.
        opacity: compactContent
            ? reduced
                ? Number(progress.get() < 0.5)
                : Math.max(0, 1 - 2 * progress.get())
            : 1,
        transform: [
            {
                translateY: reduced
                    ? 0
                    : compactContent
                      ? -6 * progress.get()
                      : 0,
            },
        ],
    }));
    const secondaryStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        right: width < 360 ? 20 : 24,
        top:
            10 -
            6 * progress.get() +
            interpolate(
                progress.get(),
                [0, 1],
                [
                    children ? sizes.expandedCustom : expandedRow,
                    children
                        ? compactContent
                            ? sizes.compactCustom
                            : sizes.expandedCustom
                        : compactRow,
                ]
            ) +
            8,
    }));
    const compactCustomStyle = useAnimatedStyle(() => ({
        top: 10 - 6 * progress.get(),
        opacity: reduced
            ? Number(progress.get() >= 0.5)
            : Math.max(0, 2 * progress.get() - 1),
        transform: [{ translateY: reduced ? 0 : 6 * (1 - progress.get()) }],
    }));
    return {
        contentStyle,
        rowStyle,
        textFrame,
        titleStyle,
        subtitleStyle,
        footerStyle,
        waveStyle,
        expandedCustomStyle,
        secondaryStyle,
        compactCustomStyle,
    };
}
