import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { useFocusEffect } from 'expo-router';
import {
    StatusBar,
    Pressable,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
    type TextStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
    interpolate,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
} from 'react-native-reanimated';
import { useScrollHeader } from './ScrollHeaderScope';

export interface DormlyHeaderProps {
    title?: string;
    subtitle?: string;
    onBack?: () => void;
    rightAction?: ReactNode;
    children?: ReactNode;
    compactContent?: ReactNode;
    canvasColor?: string;
    leadingAction?: ReactNode;
    expandedFooter?: ReactNode;
    subtitleAboveTitle?: boolean;
    titleTextStyle?: TextStyle;
    compactTitleTextStyle?: TextStyle;
}

const defaultTitle = { fontSize: 22, lineHeight: 28 };

export default function DormlyHeader({
    title,
    subtitle,
    onBack,
    rightAction,
    children,
    compactContent,
    canvasColor = '#F4FAFD',
    leadingAction,
    expandedFooter,
    subtitleAboveTitle = false,
    titleTextStyle,
    compactTitleTextStyle,
}: DormlyHeaderProps) {
    const state = useScrollHeader();
    const fallback = useSharedValue(0);
    const progress = state?.progress ?? fallback;
    const compact = state?.compact ?? false;
    const reduced = useReducedMotion();
    const insets = useSafeAreaInsets();
    const { width, fontScale } = useWindowDimensions();
    const gradientId = useId().replace(/:/g, '');
    const stackedActions =
        Boolean(rightAction) && !leadingAction && (fontScale > 1.3 || width < 360);
    const [sizes, setSizes] = useState({
        title: titleTextStyle?.lineHeight ?? defaultTitle.lineHeight,
        compactTitle:
            compactTitleTextStyle?.lineHeight ?? defaultTitle.lineHeight,
        subtitle: subtitle ? 20 : 0,
        action: rightAction ? 48 : 0,
        expandedCustom: 60,
        compactCustom: 48,
        footer: 0,
    });
    const record = (key: keyof typeof sizes, height: number) =>
        setSizes((current) =>
            Math.abs(current[key] - height) < 0.5
                ? current
                : { ...current, [key]: height }
        );
    const expandedText = sizes.title + (subtitle ? sizes.subtitle + 4 : 0);
    const compactText = sizes.compactTitle;
    const expandedRow = Math.max(
        expandedText,
        onBack ? 48 : 0,
        !stackedActions ? sizes.action : 0
    );
    const compactRow = Math.max(
        compactText,
        onBack ? 48 : 0,
        !stackedActions ? sizes.action : 0
    );
    const secondary = stackedActions ? sizes.action + 8 : 0;
    const expandedContent = Math.max(
        80,
        (children ? sizes.expandedCustom : expandedRow + sizes.footer) +
            20 +
            secondary
    );
    const compactContentHeight = Math.max(
        56,
        (children
            ? compactContent
                ? sizes.compactCustom
                : sizes.expandedCustom
            : compactRow) +
            8 +
            secondary
    );
    const register = state?.setHeaderRange;
    useEffect(() => {
        register?.(
            insets.top + compactContentHeight,
            insets.top + expandedContent + 44
        );
    }, [register, insets.top, compactContentHeight, expandedContent]);
    useFocusEffect(
        useCallback(() => {
            StatusBar.setBarStyle('light-content');
        }, [])
    );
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
    return (
        <View
            pointerEvents="box-none"
            style={{ backgroundColor: canvasColor }}
        >
            <View
                pointerEvents="box-none"
                style={{ paddingTop: insets.top, backgroundColor: '#3274CF' }}
            >
                <Svg
                    pointerEvents="none"
                    accessible={false}
                    style={StyleSheet.absoluteFill}
                    width="100%"
                    height="100%"
                >
                    <Defs>
                        <LinearGradient
                            id={gradientId}
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="0"
                        >
                            <Stop offset="0" stopColor="#3274CF" />
                            <Stop offset={0.57} stopColor="#3474CB" />
                            <Stop offset="1" stopColor="#316CC5" />
                        </LinearGradient>
                    </Defs>
                    <Rect
                        width="100%"
                        height="100%"
                        fill={`url(#${gradientId})`}
                    />
                </Svg>
                <Animated.View
                    pointerEvents="box-none"
                    style={[
                        {
                            paddingHorizontal: width < 360 ? 20 : 24,
                            overflow: 'hidden',
                        },
                        contentStyle,
                    ]}
                >
                    {children ? (
                        <>
                            <Animated.View
                                pointerEvents={
                                    compactContent && compact
                                        ? 'none'
                                        : 'box-none'
                                }
                                accessibilityElementsHidden={Boolean(
                                    compactContent && compact
                                )}
                                importantForAccessibility={
                                    compactContent && compact
                                        ? 'no-hide-descendants'
                                        : 'auto'
                                }
                                style={[
                                    styles.custom,
                                    {
                                        left: width < 360 ? 20 : 24,
                                        right: width < 360 ? 20 : 24,
                                    },
                                    expandedCustomStyle,
                                ]}
                            >
                                <View
                                    onLayout={(event) =>
                                        record(
                                            'expandedCustom',
                                            event.nativeEvent.layout.height
                                        )
                                    }
                                >
                                    {children}
                                </View>
                            </Animated.View>
                            {compactContent ? (
                                <Animated.View
                                    pointerEvents={
                                        compact ? 'box-none' : 'none'
                                    }
                                    accessibilityElementsHidden={!compact}
                                    importantForAccessibility={
                                        compact ? 'auto' : 'no-hide-descendants'
                                    }
                                    style={[
                                        styles.custom,
                                        {
                                            left: width < 360 ? 20 : 24,
                                            right: width < 360 ? 20 : 24,
                                        },
                                        compactCustomStyle,
                                    ]}
                                >
                                    <View
                                        onLayout={(event) =>
                                            record(
                                                'compactCustom',
                                                event.nativeEvent.layout.height
                                            )
                                        }
                                    >
                                        {compactContent}
                                    </View>
                                </Animated.View>
                            ) : null}
                        </>
                    ) : (
                        <>
                            <Animated.View
                                style={[
                                    styles.row,
                                    rowStyle,
                                    secondary
                                        ? { marginBottom: secondary }
                                        : undefined,
                                ]}
                            >
                                {onBack ? (
                                    <Pressable
                                        cssInterop={false}
                                        onPress={onBack}
                                        accessibilityRole="button"
                                        accessibilityLabel="Go back"
                                        style={styles.backTarget}
                                    >
                                        {({ pressed }) => (
                                            <View
                                                style={[
                                                    styles.back,
                                                    compact &&
                                                        styles.backCompact,
                                                    {
                                                        backgroundColor: pressed
                                                            ? '#FFFFFF38'
                                                            : 'rgba(255,255,255,0.15)',
                                                    },
                                                ]}
                                            >
                                                <Svg
                                                    width={18}
                                                    height={18}
                                                    viewBox="0 0 18 18"
                                                    accessible={false}
                                                >
                                                    <Path
                                                        d={
                                                            compact
                                                                ? 'M8 4 L3 9 L8 14 M3 9 H15'
                                                                : 'M11 4 L6 9 L11 14'
                                                        }
                                                        fill="none"
                                                        stroke="#FFFFFF"
                                                        strokeWidth={2}
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    />
                                                </Svg>
                                            </View>
                                        )}
                                    </Pressable>
                                ) : null}
                                {leadingAction}
                                <Animated.View
                                    style={[
                                        { flex: 1, minWidth: 0 },
                                        textFrame,
                                    ]}
                                >
                                    <View
                                        pointerEvents="none"
                                        accessibilityElementsHidden
                                        importantForAccessibility="no-hide-descendants"
                                        style={styles.measure}
                                    >
                                        <Text
                                            accessible={false}
                                            onLayout={(event) =>
                                                record(
                                                    'title',
                                                    event.nativeEvent.layout
                                                        .height
                                                )
                                            }
                                            style={[
                                                styles.title,
                                                defaultTitle,
                                                titleTextStyle,
                                            ]}
                                        >
                                            {title}
                                        </Text>
                                        <Text
                                            accessible={false}
                                            onLayout={(event) =>
                                                record(
                                                    'compactTitle',
                                                    event.nativeEvent.layout
                                                        .height
                                                )
                                            }
                                            style={[
                                                styles.title,
                                                defaultTitle,
                                                compactTitleTextStyle,
                                            ]}
                                        >
                                            {title}
                                        </Text>
                                        <Text
                                            accessible={false}
                                            onLayout={(event) =>
                                                record(
                                                    'subtitle',
                                                    event.nativeEvent.layout
                                                        .height
                                                )
                                            }
                                            style={styles.subtitle}
                                        >
                                            {subtitle}
                                        </Text>
                                    </View>
                                    {subtitleAboveTitle ? (
                                        <Animated.View
                                            pointerEvents="none"
                                            accessibilityElementsHidden={
                                                compact
                                            }
                                            importantForAccessibility={
                                                compact
                                                    ? 'no-hide-descendants'
                                                    : 'auto'
                                            }
                                            style={[
                                                styles.subtitleClip,
                                                subtitleStyle,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.subtitle,
                                                    { fontWeight: '500' },
                                                ]}
                                            >
                                                {subtitle}
                                            </Text>
                                        </Animated.View>
                                    ) : null}
                                    <Animated.Text
                                        accessibilityRole="header"
                                        style={[
                                            styles.title,
                                            titleTextStyle,
                                            titleStyle,
                                        ]}
                                    >
                                        {title}
                                    </Animated.Text>
                                    {!subtitleAboveTitle ? (
                                        <Animated.View
                                            pointerEvents="none"
                                            accessibilityElementsHidden={
                                                compact
                                            }
                                            importantForAccessibility={
                                                compact
                                                    ? 'no-hide-descendants'
                                                    : 'auto'
                                            }
                                            style={[
                                                styles.subtitleClip,
                                                subtitleStyle,
                                            ]}
                                        >
                                            <Text style={styles.subtitle}>
                                                {subtitle}
                                            </Text>
                                        </Animated.View>
                                    ) : null}
                                </Animated.View>
                                {!stackedActions && rightAction ? (
                                    <View
                                        onLayout={(event) =>
                                            record(
                                                'action',
                                                event.nativeEvent.layout.height
                                            )
                                        }
                                        style={{
                                            flexShrink: 0,
                                        }}
                                    >
                                        {rightAction}
                                    </View>
                                ) : null}
                            </Animated.View>
                            {expandedFooter ? (
                                <Animated.View
                                    pointerEvents={compact ? 'none' : 'auto'}
                                    accessibilityElementsHidden={compact}
                                    importantForAccessibility={
                                        compact ? 'no-hide-descendants' : 'auto'
                                    }
                                    style={[
                                        { overflow: 'hidden' },
                                        footerStyle,
                                    ]}
                                >
                                    <View
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                        }}
                                        onLayout={(event) =>
                                            record(
                                                'footer',
                                                event.nativeEvent.layout.height
                                            )
                                        }
                                    >
                                        {expandedFooter}
                                    </View>
                                </Animated.View>
                            ) : null}
                        </>
                    )}
                    {stackedActions && rightAction ? (
                        <Animated.View style={secondaryStyle}>
                            <View
                                onLayout={(event) =>
                                    record(
                                        'action',
                                        event.nativeEvent.layout.height
                                    )
                                }
                            >
                                {rightAction}
                            </View>
                        </Animated.View>
                    ) : null}
                </Animated.View>
            </View>
            <Animated.View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[{ overflow: 'hidden' }, waveStyle]}
            >
                <Svg
                    pointerEvents="none"
                    accessible={false}
                    width="100%"
                    height={44}
                    viewBox="0 0 400 60"
                    preserveAspectRatio="none"
                >
                    <Defs>
                        <LinearGradient
                            id={`${gradientId}Wave`}
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="0"
                        >
                            <Stop offset="0" stopColor="#3274CF" />
                            <Stop offset={0.57} stopColor="#3474CB" />
                            <Stop offset="1" stopColor="#316CC5" />
                        </LinearGradient>
                    </Defs>
                    <Rect
                        width="400"
                        height="60"
                        fill={`url(#${gradientId}Wave)`}
                    />
                    <Path
                        d="M0 5 C95 45 157 47 242 25 C312 7 359 4 400 14 L400 60 L0 60Z"
                        fill="#96C3FA"
                    />
                    <Path
                        d="M0 44 C89 65 169 62 259 46 C325 32 365 30 400 38 L400 60 L0 60Z"
                        fill="#DBEDFF"
                    />
                    <Path
                        d="M0 59 C130 61 276 59 400 59 L400 60 L0 60Z"
                        fill={canvasColor}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { color: '#FFFFFF', fontWeight: '600', flexShrink: 0 },
    subtitle: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
    subtitleClip: { overflow: 'hidden', flexShrink: 0 },
    measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
    custom: { position: 'absolute' },
    backTarget: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    back: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    backCompact: { width: 32, height: 32, borderRadius: 16 },
});
