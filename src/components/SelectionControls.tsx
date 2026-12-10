import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    Text,
    View,
    type PressableProps,
    type TextProps,
} from 'react-native';

interface SelectionItemProps extends Omit<PressableProps, 'children'> {
    label: string;
    selected: boolean;
    count?: number | null;
    textStyle?: TextProps['style'];
}

function SelectionItem({
    label,
    selected,
    count,
    disabled,
    accessibilityRole = 'radio',
    accessibilityLabel,
    accessibilityState,
    onFocus,
    onBlur,
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
    style,
    textStyle,
    ...props
}: SelectionItemProps) {
    const [focused, setFocused] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [hovered, setHovered] = useState(false);
    const display = count == null ? label : `${label} (${count})`;
    return (
        <Pressable
            {...props}
            disabled={disabled}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel ?? display}
            accessibilityState={{
                ...accessibilityState,
                selected,
                ...(accessibilityRole === 'radio' ? { checked: selected } : {}),
                disabled: Boolean(disabled),
            }}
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
            // Resolve interaction state before NativeWind processes this style.
            style={[
                {
                    minHeight: 48,
                    minWidth: 48,
                    maxWidth: '100%',
                    flexShrink: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: DormlySpacing[8],
                    paddingHorizontal: DormlySpacing[12],
                    paddingVertical: DormlySpacing[12],
                    borderRadius: DormlyRadius.control,
                    borderWidth: 1,
                    borderColor: selected
                        ? colors.selection.foreground
                        : colors.border.control,
                    backgroundColor: disabled
                        ? colors.action.disabled
                        : pressed
                          ? colors.action.secondaryPressed
                          : selected
                            ? colors.selection.background
                            : colors.surface.default,
                    outlineWidth: focused ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                },
                typeof style === 'function'
                    ? style({ pressed, hovered })
                    : style,
            ]}
        >
            {selected ? (
                <Ionicons
                    name="checkmark"
                    size={16}
                    color={
                        disabled
                            ? colors.action.onDisabled
                            : colors.selection.foreground
                    }
                    accessible={false}
                />
            ) : null}
            <Text
                style={[
                    DormlyTypography.fieldLabel,
                    {
                        flexShrink: 1,
                        color: disabled
                            ? colors.action.onDisabled
                            : selected
                              ? colors.selection.foreground
                              : colors.text.secondary,
                    },
                    textStyle,
                ]}
            >
                {display}
            </Text>
        </Pressable>
    );
}

/** Attribute selection only; no automatic toggling or applying a draft filter. */
export const filterChipGap = 8;

export interface FilterChipPalette {
    fill: string;
    ink: string;
    border: string;
}

function filterChipLabel(label: string) {
    const value = label.replace(/_/g, ' ').trim();
    if (/^[A-Z]+[- ]?\d[\dA-Z-]*$/.test(value)) return value;

    const sentence = value.toLowerCase();
    return (sentence.charAt(0).toUpperCase() + sentence.slice(1))
        .replace(/\bwi-fi\b/gi, 'Wi-Fi')
        .replace(/\b(?:sla|api|id|qr|pdf)\b/gi, (word) => word.toUpperCase());
}

export function FilterChip({
    label,
    selected,
    count,
    selectedPalette,
    disabled,
    style,
    accessibilityLabel,
    ...props
}: Omit<SelectionItemProps, 'textStyle'> & {
    selectedPalette?: FilterChipPalette;
}) {
    const [focused, setFocused] = useState(false);
    const palette = selectedPalette ?? {
        fill: colors.selection.background,
        ink: colors.selection.foreground,
        border: colors.selection.foreground,
    };
    const text = filterChipLabel(label);
    const display = count == null ? text : text + ' (' + count + ')';
    return (
        <Pressable
            {...props}
            accessibilityRole="radio"
            accessibilityLabel={accessibilityLabel ?? display}
            accessibilityState={{
                selected,
                checked: selected,
                disabled: Boolean(disabled),
            }}
            disabled={disabled}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            cssInterop={false}
            style={(state) => [
                {
                    minHeight: 48,
                    minWidth: 48,
                    justifyContent: 'center',
                    opacity: state.pressed || disabled ? 0.7 : 1,
                },
                typeof style === 'function' ? style(state) : style,
            ]}
        >
            <View
                style={{
                    minHeight: 32,
                    paddingVertical: 4,
                    paddingHorizontal: 12,
                    borderRadius: 14,
                    borderWidth: 1,
                    justifyContent: 'center',
                    borderColor: focused
                        ? colors.focus.ring
                        : selected
                          ? palette.border
                          : colors.border.decorative,
                    backgroundColor: selected
                        ? palette.fill
                        : colors.surface.default,
                }}
            >
                <Text
                    style={{
                        ...DormlyTypography.caption,
                        fontWeight: selected ? '700' : '500',
                        textAlign: 'center',
                        color: selected ? palette.ink : colors.text.secondary,
                    }}
                >
                    {display}
                </Text>
            </View>
        </Pressable>
    );
}

export interface GroupOption<T extends string> {
    value: T;
    label: string;
    count?: number | null;
    disabled?: boolean;
}
export function GroupTabs<T extends string>({
    options,
    value,
    onChange,
    accessibilityLabel,
    disabled = false,
    layout = 'wrap',
}: {
    options: readonly GroupOption<T>[];
    value: T;
    onChange: (value: T) => void;
    accessibilityLabel: string;
    disabled?: boolean;
    layout?: 'wrap' | 'scroll';
}) {
    const content = options.map((option) => (
        <SelectionItem
            key={option.value}
            label={option.label}
            count={option.count}
            selected={value === option.value}
            disabled={disabled || option.disabled}
            accessibilityRole="tab"
            onPress={() => onChange(option.value)}
        />
    ));
    return layout === 'scroll' ? (
        <ScrollView
            horizontal
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            contentContainerStyle={{
                gap: DormlySpacing[8],
                padding: DormlySpacing[4],
            }}
        >
            {content}
        </ScrollView>
    ) : (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: DormlySpacing[8],
                padding: DormlySpacing[4],
            }}
        >
            {content}
        </View>
    );
}
