import {
    DormlyButton,
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { useState, type ReactNode, type ComponentPropsWithRef } from 'react';
import {
    ActivityIndicator,
    Pressable,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import type {
    StyleProp,
    TextProps,
    TextStyle,
    TouchableOpacityProps,
    ViewStyle,
} from 'react-native';

export type ButtonSize = keyof typeof DormlyButton.sizes;

function mergeButtonStyle(style: StyleProp<ViewStyle>): ViewStyle {
    const merged: ViewStyle = {};
    if (Array.isArray(style))
        return Object.assign(merged, ...style.map(mergeButtonStyle));
    return style && typeof style === 'object'
        ? Object.assign(merged, style)
        : merged;
}

function buttonFrame(size: ButtonSize, style?: StyleProp<ViewStyle>) {
    const {
        flex,
        flexBasis,
        flexGrow,
        flexShrink,
        alignSelf,
        margin,
        marginTop,
        marginBottom,
        marginLeft,
        marginRight,
        marginStart,
        marginEnd,
        marginHorizontal,
        marginVertical,
        width,
        maxWidth,
        ...surfaceStyle
    } = mergeButtonStyle(style);
    return {
        targetStyle: {
            flex,
            flexBasis,
            flexGrow,
            flexShrink,
            alignSelf:
                alignSelf ??
                (size === 'compact' && !flex && !flexGrow && !width
                    ? 'flex-start'
                    : undefined),
            margin,
            marginTop,
            marginBottom,
            marginLeft,
            marginRight,
            marginStart,
            marginEnd,
            marginHorizontal,
            marginVertical,
            width,
            maxWidth,
            minHeight: DormlyButton.target,
            minWidth: DormlyButton.sizes[size].minWidth,
            justifyContent: 'center',
        } satisfies ViewStyle,
        surfaceStyle: {
            ...surfaceStyle,
            ...DormlyButton.sizes[size],
            height: undefined,
            maxHeight: undefined,
            aspectRatio: undefined,
            borderWidth: DormlyButton.borderWidth,
        } satisfies ViewStyle,
        hitSlop: {
            top: DormlyButton.target / 2,
            bottom: DormlyButton.target / 2,
            left: 0,
            right: 0,
        },
    };
}

export function ButtonLabel({ style, ...props }: TextProps) {
    return (
        <Text
            {...props}
            style={[
                style,
                DormlyButton.label,
                {
                    fontFamily: undefined,
                    includeFontPadding: false,
                    flexShrink: 1,
                    textAlign: 'center',
                },
            ]}
        />
    );
}

// For existing touchables that need to keep custom content or press feedback.
export function LabeledButton({
    size,
    borderless = false,
    layoutClassName,
    className,
    style,
    hitSlop,
    accessibilityRole = 'button',
    ...props
}: Omit<TouchableOpacityProps, 'style'> & {
    size: ButtonSize;
    borderless?: boolean;
    layoutClassName?: string;
    style?: StyleProp<ViewStyle>;
}) {
    const frame = buttonFrame(size, style);
    const borderClass = /(?:^|\s)border-(?:\[|[a-z]+(?:[-/]|\s|$))/.test(
        className ?? ''
    )
        ? className
        : `border-slate-300 ${className ?? ''}`;
    return (
        <View className={layoutClassName} style={frame.targetStyle}>
            <TouchableOpacity
                {...props}
                className={borderless ? className : borderClass}
                accessibilityRole={accessibilityRole}
                hitSlop={{
                    ...(typeof hitSlop === 'object' ? hitSlop : {}),
                    ...frame.hitSlop,
                }}
                style={[
                    { alignItems: 'center', justifyContent: 'center' },
                    frame.surfaceStyle,
                    borderless && { borderWidth: 0 },
                ]}
            />
        </View>
    );
}

export type ButtonVariant =
    'primary' | 'secondary' | 'neutral' | 'outline' | 'ghost' | 'destructive';

export interface ActionButtonProps extends Omit<
    ComponentPropsWithRef<typeof Pressable>,
    'children'
> {
    label: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    borderless?: boolean;
    busy?: boolean;
    icon?: (color: string) => ReactNode;
    textStyle?: StyleProp<TextStyle>;
}

const appearances: Record<
    ButtonVariant,
    { foreground: string; background: string; pressed: string }
> = {
    primary: {
        foreground: colors.action.onPrimary,
        background: colors.action.primary,
        pressed: colors.action.primaryPressed,
    },
    secondary: {
        foreground: colors.action.onSecondary,
        background: colors.action.secondary,
        pressed: colors.action.secondaryPressed,
    },
    neutral: {
        foreground: colors.text.primary,
        background: colors.surface.subtle,
        pressed: colors.border.decorative,
    },
    outline: {
        foreground: colors.action.onGhost,
        background: colors.action.ghost,
        pressed: colors.action.secondary,
    },
    ghost: {
        foreground: colors.action.onGhost,
        background: colors.action.ghost,
        pressed: colors.action.secondary,
    },
    destructive: {
        foreground: colors.action.onDestructive,
        background: colors.action.destructive,
        pressed: colors.action.destructivePressed,
    },
};

// Presentation only: the caller supplies pending/disabled state and the command.
function ButtonContent({
    label,
    variant = 'primary',
    size,
    borderless = false,
    busy = false,
    icon,
    textStyle,
    disabled,
    style,
    className,
    hitSlop,
    accessibilityLabel,
    accessibilityRole = 'button',
    accessibilityState,
    onFocus,
    onBlur,
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
    iconOnly = false,
    ...props
}: ActionButtonProps & { iconOnly?: boolean }) {
    const [focused, setFocused] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [hovered, setHovered] = useState(false);
    const unavailable = Boolean(disabled || busy);
    const appearance = appearances[variant];
    const foreground = unavailable
        ? colors.action.onDisabled
        : appearance.foreground;
    const background = (pressed: boolean) =>
        unavailable
            ? colors.action.disabled
            : pressed
              ? appearance.pressed
              : appearance.background;

    const callerStyle =
        typeof style === 'function' ? style({ pressed, hovered }) : style;
    const frame =
        size && !iconOnly ? buttonFrame(size, callerStyle) : undefined;
    const Label = frame ? ButtonLabel : Text;
    const surface = (
        <Pressable
            {...props}
            className={frame ? undefined : className}
            hitSlop={frame?.hitSlop ?? hitSlop}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{
                ...accessibilityState,
                disabled: unavailable,
                busy,
            }}
            disabled={unavailable}
            onHoverIn={(event) => {
                setHovered(true);
                onHoverIn?.(event);
            }}
            onHoverOut={(event) => {
                setHovered(false);
                onHoverOut?.(event);
            }}
            onPressIn={(event) => {
                setPressed(true);
                onPressIn?.(event);
            }}
            onPressOut={(event) => {
                setPressed(false);
                onPressOut?.(event);
            }}
            onFocus={(event) => {
                setFocused(true);
                onFocus?.(event);
            }}
            onBlur={(event) => {
                setFocused(false);
                onBlur?.(event);
            }}
            // NativeWind cannot resolve a Pressable style callback. Keep a concrete
            // style array here while preserving the caller's callback contract.
            style={[
                {
                    minWidth: 48,
                    minHeight: iconOnly ? 48 : 52,
                    paddingHorizontal: iconOnly
                        ? DormlySpacing[12]
                        : DormlySpacing[16],
                    paddingVertical: DormlySpacing[12],
                    borderRadius: DormlyRadius.button,
                    borderCurve: 'continuous',
                    backgroundColor: background(pressed),
                    borderWidth: variant === 'outline' ? 1 : 0,
                    borderColor: colors.border.neutral,
                    outlineWidth: focused ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: DormlySpacing[8],
                } satisfies ViewStyle,
                frame?.surfaceStyle ?? callerStyle,
                borderless && { borderWidth: 0 },
            ]}
        >
            {busy ? (
                <ActivityIndicator color={foreground} accessible={false} />
            ) : icon ? (
                <View
                    accessible={false}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                >
                    {icon(foreground)}
                </View>
            ) : null}
            {!iconOnly ? (
                <Label
                    style={[
                        DormlyTypography.button,
                        {
                            color: foreground,
                            flexShrink: 1,
                            textAlign: 'center',
                        },
                        textStyle,
                    ]}
                >
                    {label}
                </Label>
            ) : null}
        </Pressable>
    );
    return frame ? (
        <View className={className} style={frame.targetStyle}>
            {surface}
        </View>
    ) : (
        surface
    );
}

export default function ActionButton(props: ActionButtonProps) {
    return <ButtonContent {...props} />;
}

export interface IconButtonProps extends Omit<
    ActionButtonProps,
    'label' | 'icon' | 'textStyle' | 'size' | 'borderless'
> {
    accessibilityLabel: string;
    icon: NonNullable<ActionButtonProps['icon']>;
}

export function IconButton({
    accessibilityLabel,
    variant = 'ghost',
    ...props
}: IconButtonProps) {
    return (
        <ButtonContent
            {...props}
            variant={variant}
            label={accessibilityLabel}
            accessibilityLabel={accessibilityLabel}
            iconOnly
        />
    );
}
