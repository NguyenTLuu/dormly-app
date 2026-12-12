import {
    DormlyButton,
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
    resolveButtonColors,
    type ButtonColorFamily,
    type ButtonColorStyle,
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
export type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'outline' | 'ghost' | 'destructive';

type RecipeColors = {
    colorStyle: ButtonColorStyle;
    colorFamily: ButtonColorFamily;
    variant?: never;
    borderless?: never;
};

type LegacyColors = {
    colorStyle?: never;
    colorFamily?: never;
    /** @deprecated Use colorStyle and colorFamily for new buttons. */
    variant?: ButtonVariant;
    /** @deprecated Select a borderless or ghost recipe for new buttons. */
    borderless?: boolean;
};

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

export type LegacyLabeledButtonProps = Omit<TouchableOpacityProps, 'style'> & Omit<LegacyColors, 'variant'> & {
    size: ButtonSize;
    layoutClassName?: string;
    style?: StyleProp<ViewStyle>;
};

type LabeledContent = {
    icon: (render: (color: string) => ReactNode) => ReactNode;
    label: (props: TextProps) => ReactNode;
};

type RecipeLabeledProps = ButtonPressableProps & RecipeColors & {
    size?: ButtonSize;
    layoutClassName?: string;
    busy?: boolean;
    children: (content: LabeledContent) => ReactNode;
};

export function LabeledButton(props: LegacyLabeledButtonProps | RecipeLabeledProps) {
    if (props.colorStyle !== undefined && props.colorFamily !== undefined) {
        const { children, ...buttonProps } = props;
        return <ButtonContent {...buttonProps} renderContent={children} />;
    }
    return <LegacyLabeledButton {...props} />;
}

// Existing touchables keep their caller-supplied appearance and feedback.
function LegacyLabeledButton({
    size,
    borderless = false,
    colorStyle: _colorStyle,
    colorFamily: _colorFamily,
    layoutClassName,
    className,
    style,
    hitSlop,
    accessibilityRole = 'button',
    ...props
}: LegacyLabeledButtonProps) {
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
                    { borderWidth: borderless ? 0 : DormlyButton.borderWidth },
                ]}
            />
        </View>
    );
}

type ButtonPressableProps = Omit<ComponentPropsWithRef<typeof Pressable>, 'children'>;
type ButtonPresentationProps = {
    size?: ButtonSize;
    busy?: boolean;
    icon?: (color: string) => ReactNode;
    textStyle?: StyleProp<TextStyle>;
};

export type ActionButtonProps = ButtonPressableProps & ButtonPresentationProps &
    (RecipeColors | LegacyColors) & { label: string };

// Recipe color props own the surface. NativeWind classes may contribute layout only.
function recipeLayoutClasses(className?: string, includeTypography = false) {
    return className?.split(/\s+/).filter((name) =>
        /^!?(?:-?[mp][trblxyse]?-|flex(?:$|-)|grow(?:$|-)|shrink(?:$|-)|(?:self|items|justify|content|gap(?:-[xy])?|w|h|min-[wh]|max-[wh]|basis|rounded)-)/.test(name) ||
        (includeTypography && /^(?:text-(?:xs|sm|base|lg|xl|center|left|right|dormly-(?:supporting|body|caption|button|status))|font-(?:medium|semibold|bold))$/.test(name))
    ).join(' ');
}

function recipeLayoutStyle(style: StyleProp<ViewStyle>) {
    return Object.fromEntries(Object.entries(mergeButtonStyle(style)).filter(([key]) =>
        !/background|^(?:border(?!.*Radius$|Curve$)|outline|shadow|boxShadow|textShadow|elevation|opacity|filter)/i.test(key)
    )) as ViewStyle;
}

const labeledDirections = {
    'flex-row': 'row',
    'flex-row-reverse': 'row-reverse',
    'flex-col': 'column',
    'flex-col-reverse': 'column-reverse',
} as const;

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
    colorStyle,
    colorFamily,
    size,
    borderless = false,
    busy = false,
    icon,
    textStyle,
    disabled,
    style,
    className,
    layoutClassName,
    hitSlop,
    accessibilityLabel,
    accessibilityRole = 'button',
    accessibilityState,
    onFocus,
    onBlur,
    onPress,
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
    iconOnly = false,
    renderContent,
    android_ripple: androidRipple,
    ...props
}: ButtonPressableProps & ButtonPresentationProps & (RecipeColors | LegacyColors) & {
    label?: string;
    iconOnly?: boolean;
    renderContent?: RecipeLabeledProps['children'];
    layoutClassName?: string;
}) {
    const [focused, setFocused] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [hovered, setHovered] = useState(false);
    const recipe = colorStyle !== undefined && colorFamily !== undefined
        ? resolveButtonColors(colorStyle, colorFamily, { pressed, disabled: Boolean(disabled), busy })
        : undefined;
    const unavailable = recipe?.unavailable ?? Boolean(disabled || busy);
    if (recipe && unavailable && pressed) setPressed(false);
    const appearance = appearances[variant];
    const foreground = recipe?.foreground ?? (unavailable
        ? colors.action.onDisabled
        : appearance.foreground);
    const background = (pressed: boolean) =>
        unavailable
            ? colors.action.disabled
            : pressed
              ? appearance.pressed
              : appearance.background;

    const rawStyle =
        typeof style === 'function' ? style({ pressed, hovered }) : style;
    const callerStyle = recipe ? recipeLayoutStyle(rawStyle) : rawStyle;
    const frame =
        size && !iconOnly ? buttonFrame(size, callerStyle) : undefined;
    const Label = frame ? ButtonLabel : Text;
    const replaceContent = Boolean(recipe && busy && (renderContent || !icon));
    const contentColor = recipe && { color: foreground, opacity: replaceContent ? 0 : recipe.contentOpacity };
    const iconColor = recipe?.iconColor ?? foreground;
    const surfaceClass = recipe ? recipeLayoutClasses(className) : className;
    const directionClass = renderContent && surfaceClass?.split(/\s+/).find(
        (name): name is keyof typeof labeledDirections => Object.hasOwn(labeledDirections, name)
    );
    const spinner = busy ? <ActivityIndicator color={foreground} accessible={false} /> : null;
    const spinnerOverlay = {
        position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
        alignItems: 'center', justifyContent: 'center',
    } satisfies ViewStyle;
    const renderIcon = (render: (color: string) => ReactNode) => (
        <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={recipe && { opacity: replaceContent ? 0 : recipe.contentOpacity }}
        >
            {recipe && busy && !replaceContent ? (
                <>
                    <View style={{ opacity: 0 }}>{render(iconColor)}</View>
                    <View pointerEvents="none" style={spinnerOverlay}>{spinner}</View>
                </>
            ) : render(iconColor)}
        </View>
    );
    const surface = (
        <Pressable
            {...props}
            className={frame && !renderContent ? undefined : surfaceClass}
            android_ripple={recipe ? undefined : androidRipple}
            hitSlop={frame?.hitSlop ?? hitSlop}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{
                ...accessibilityState,
                disabled: unavailable,
                busy,
            }}
            disabled={unavailable}
            onPress={recipe && unavailable ? undefined : onPress}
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
                if (recipe) setPressed(false);
                onBlur?.(event);
            }}
            // NativeWind cannot resolve a Pressable style callback. Keep a concrete
            // style array here while preserving the caller's callback contract.
            style={[
                {
                    minWidth: renderContent ? undefined : 48,
                    minHeight: renderContent ? undefined : iconOnly ? 48 : 52,
                    paddingHorizontal: renderContent ? undefined : iconOnly
                        ? DormlySpacing[12]
                        : DormlySpacing[16],
                    paddingVertical: renderContent ? undefined : DormlySpacing[12],
                    borderRadius: renderContent ? undefined : DormlyRadius.button,
                    borderCurve: renderContent ? undefined : 'continuous',
                    backgroundColor: recipe?.background ?? background(pressed),
                    borderWidth: variant === 'outline' ? 1 : 0,
                    borderColor: colors.border.neutral,
                    outlineWidth: focused ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                    ...(renderContent
                        ? directionClass && { flexDirection: labeledDirections[directionClass] }
                        : { flexDirection: 'row', gap: DormlySpacing[8] }),
                    alignItems: 'center',
                    justifyContent: 'center',
                } satisfies ViewStyle,
                frame?.surfaceStyle ?? callerStyle,
                recipe ? {
                    borderWidth: recipe.borderWidth,
                    borderColor: recipe.border,
                    outlineWidth: focused ? 2 : 0,
                } : frame && { borderWidth: DormlyButton.borderWidth },
                !recipe && borderless && { borderWidth: 0 },
            ]}
        >
            {busy && !recipe ? spinner : renderContent ? renderContent({
                icon: renderIcon,
                label: ({ style: labelStyle, className: labelClass, ...labelProps }) => (
                    <Label
                        {...labelProps}
                        className={recipeLayoutClasses(labelClass, true)}
                        style={[recipeLayoutStyle(labelStyle), contentColor]}
                    />
                ),
            }) : icon ? renderIcon(icon) : null}
            {replaceContent ? <View pointerEvents="none" style={spinnerOverlay}>{spinner}</View> : null}
            {!iconOnly && !renderContent ? (
                <Label
                    style={[
                        DormlyTypography.button,
                        {
                            color: foreground,
                            flexShrink: 1,
                            textAlign: 'center',
                        },
                        recipe ? recipeLayoutStyle(textStyle) : textStyle,
                        contentColor,
                    ]}
                >
                    {label}
                </Label>
            ) : null}
        </Pressable>
    );
    return frame ? (
        <View className={renderContent ? recipeLayoutClasses(layoutClassName) : surfaceClass} style={frame.targetStyle}>
            {surface}
        </View>
    ) : (
        surface
    );
}

export default function ActionButton(props: ActionButtonProps) {
    return <ButtonContent {...props} />;
}

export type IconButtonProps = ButtonPressableProps & (RecipeColors | Omit<LegacyColors, 'borderless'>) & {
    accessibilityLabel: string;
    icon: NonNullable<ActionButtonProps['icon']>;
    busy?: boolean;
};

export function IconButton({
    accessibilityLabel,
    ...props
}: IconButtonProps) {
    const appearance = props.colorStyle !== undefined && props.colorFamily !== undefined
        ? props
        : { ...props, variant: props.variant ?? 'ghost' };
    return (
        <ButtonContent
            {...appearance}
            label={accessibilityLabel}
            accessibilityLabel={accessibilityLabel}
            iconOnly
        />
    );
}
