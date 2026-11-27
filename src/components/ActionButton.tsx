import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { useState, type ReactNode, type ComponentPropsWithRef } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export type ButtonVariant =
    'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';

export interface ActionButtonProps extends Omit<
    ComponentPropsWithRef<typeof Pressable>,
    'children'
> {
    label: string;
    variant?: ButtonVariant;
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
    busy = false,
    icon,
    textStyle,
    disabled,
    style,
    accessibilityLabel,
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

    return (
        <Pressable
            {...props}
            accessibilityRole="button"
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
                    borderColor: unavailable
                        ? colors.action.onDisabled
                        : colors.border.control,
                    outlineWidth: focused ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: DormlySpacing[8],
                } satisfies ViewStyle,
                typeof style === 'function'
                    ? style({ pressed, hovered })
                    : style,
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
                <Text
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
                </Text>
            ) : null}
        </Pressable>
    );
}

export default function ActionButton(props: ActionButtonProps) {
    return <ButtonContent {...props} />;
}

export interface IconButtonProps extends Omit<
    ActionButtonProps,
    'label' | 'icon' | 'textStyle'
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
