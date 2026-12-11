import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { FilterChip } from '@/components/forms/SelectionControls';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import {
    DormlyColors,
    DormlyPrimitives,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    Text,
    TouchableOpacity,
    View,
    type StyleProp,
    type TextStyle,
} from 'react-native';

// Blue reuses Dormly tokens; purple preserves the existing Resident Documents accent.
const palettes = {
    orange: {
        accent: '#F97316',
        tint: '#FFEDD5',
        ink: '#9A3412',
        border: '#FDBA74',
    },
    blue: {
        accent: DormlyColors.action.primary,
        tint: DormlyColors.selection.background,
        ink: DormlyColors.selection.foreground,
        border: DormlyPrimitives.color.blue[300],
    },
    purple: {
        accent: '#7C3AED',
        tint: '#F3E8FF',
        ink: '#6B21A8',
        border: '#D8B4FE',
    },
};
export type ListControlTone = keyof typeof palettes;

export function ManagementListTabs<T extends string>({
    value,
    options,
    onChange,
    accessibilityLabel,
}: {
    value: T;
    accessibilityLabel?: string;
    options: {
        value: T;
        label: string;
        tone?: ListControlTone;
        icon?: keyof typeof Ionicons.glyphMap;
    }[];
    onChange: (value: T) => void;
}) {
    return (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            style={{ flexDirection: 'row', gap: DormlySpacing[8] }}
        >
            {options.map((option) => (
                <ListTab
                    key={option.value}
                    label={option.label}
                    icon={option.icon}
                    selected={value === option.value}
                    tone={option.tone ?? 'blue'}
                    onPress={() => onChange(option.value)}
                />
            ))}
        </View>
    );
}

function ListTab({
    icon,
    label,
    selected,
    tone,
    onPress,
}: {
    icon?: keyof typeof Ionicons.glyphMap;
    label: string;
    selected: boolean;
    tone: ListControlTone;
    onPress: () => void;
}) {
    const [focused, setFocused] = useState(false);
    const palette = palettes[tone];
    return (
        <TouchableOpacity
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={onPress}
            activeOpacity={0.7}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={{
                flex: 1,
                minWidth: 0,
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: DormlySpacing[8],
                padding: DormlySpacing[8],
                borderRadius: DormlyRadius.button,
                backgroundColor: selected
                    ? palette.tint
                    : DormlyColors.surface.default,
                borderWidth: 1,
                borderColor: selected
                    ? palette.ink
                    : DormlyColors.border.decorative,
                borderBottomWidth: 3,
                borderBottomColor: selected
                    ? palette.accent
                    : DormlyColors.border.decorative,
                outlineWidth: focused ? 2 : 0,
                outlineOffset: 2,
                outlineStyle: 'solid',
                outlineColor: palette.ink,
            }}
        >
            {icon ? (
                <Ionicons
                    name={icon}
                    size={18}
                    color={palette.ink}
                    accessible={false}
                />
            ) : null}
            <Text
                style={[
                    DormlyTypography.supporting,
                    {
                        textAlign: 'center',
                        color: palette.ink,
                        fontWeight: selected ? '700' : '600',
                        flexShrink: 1,
                        includeFontPadding: false,
                    },
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}

export interface ManagementFilterGroup {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
}

export function ManagementFilterPanel({
    groups,
    tone = 'blue',
    onClear,
    canClear = false,
    compact = false,
    textStyle,
    typography = 'default',
}: {
    groups: ManagementFilterGroup[];
    tone?: ListControlTone;
    onClear?: () => void;
    canClear?: boolean;
    /** Opt-in inline groups for compact history filters; legacy layout stays unchanged. */
    compact?: boolean;
    textStyle?: StyleProp<TextStyle>;
    typography?: 'default' | 'form';
}) {
    return (
        <View
            style={{
                borderRadius: DormlyRadius.card,
                borderWidth: 1,
                borderColor: DormlyColors.border.decorative,
                backgroundColor: DormlyColors.surface.default,
                paddingHorizontal: compact
                    ? DormlySpacing[8]
                    : DormlySpacing[12],
            }}
        >
            {groups.map((group, index) => (
                <View
                    key={group.id}
                    style={
                        index
                            ? {
                                  borderTopWidth: 1,
                                  borderTopColor:
                                      DormlyColors.border.decorative,
                              }
                            : undefined
                    }
                >
                    <FilterGroup
                        group={group}
                        tone={tone}
                        compact={compact}
                        textStyle={textStyle}
                        typography={typography}
                    />
                </View>
            ))}
            {onClear ? (
                <LabeledButton
                    size="compact"
                    accessibilityRole="button"
                    accessibilityLabel="Clear all location filters"
                    accessibilityState={{ disabled: !canClear }}
                    disabled={!canClear}
                    onPress={onClear}
                    activeOpacity={0.7}
                    style={{
                        alignSelf: 'flex-end',
                        minHeight: 48,
                        minWidth: 48,
                        justifyContent: 'center',
                        paddingHorizontal: DormlySpacing[8],
                    }}
                >
                    <ButtonLabel
                        style={[
                            DormlyTypography.supporting,
                            {
                                color: canClear
                                    ? palettes[tone].ink
                                    : DormlyColors.text.muted,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        Clear all
                    </ButtonLabel>
                </LabeledButton>
            ) : null}
        </View>
    );
}

function FilterGroup({
    group,
    tone,
    compact = false,
    textStyle,
    typography = 'default',
}: {
    group: ManagementFilterGroup;
    tone: ListControlTone;
    compact?: boolean;
    textStyle?: StyleProp<TextStyle>;
    typography?: 'default' | 'form';
}) {
    const [expanded, setExpanded] = useState(true);
    const palette = palettes[tone];
    return (
        <View
            style={{
                paddingBottom: !compact && expanded ? DormlySpacing[8] : 0,
                flexDirection: compact ? 'row' : 'column',
                alignItems: compact ? 'center' : undefined,
                gap: compact && expanded ? DormlySpacing[8] : 0,
            }}
        >
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={group.label}
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((current) => !current)}
                activeOpacity={0.7}
                style={{
                    minHeight: 48,
                    width: compact && expanded ? 112 : undefined,
                    flex: compact && !expanded ? 1 : undefined,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: compact ? DormlySpacing[4] : DormlySpacing[8],
                }}
            >
                <Ionicons
                    name={group.icon}
                    size={compact ? 16 : 18}
                    color={DormlyColors.text.secondary}
                    accessible={false}
                />
                <Text
                    style={[
                        typography === 'form'
                            ? DormlyTypography.fieldLabel
                            : compact
                              ? DormlyTypography.caption
                              : DormlyTypography.supporting,
                        {
                            flex: 1,
                            color: DormlyColors.text.primary,
                            fontWeight: typography === 'form' ? '500' : '700',
                        },
                        textStyle,
                    ]}
                >
                    {group.label}
                </Text>
                {!expanded ? (
                    <Text
                        numberOfLines={1}
                        style={[
                            DormlyTypography.caption,
                            { maxWidth: '35%', color: palette.ink },
                            textStyle,
                        ]}
                    >
                        {
                            group.options.find(
                                (option) => option.value === group.value
                            )?.label
                        }
                    </Text>
                ) : null}
                <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={DormlyColors.text.secondary}
                    accessible={false}
                />
            </TouchableOpacity>
            {expanded ? (
                <ScrollView
                    style={compact ? { flex: 1, minWidth: 0 } : undefined}
                    horizontal
                    nestedScrollEnabled
                    showsHorizontalScrollIndicator
                    contentContainerStyle={{
                        gap: DormlySpacing[8],
                        paddingRight: DormlySpacing[4],
                    }}
                    accessibilityLabel={`${group.label} options`}
                >
                    {group.options.map((option) => (
                        <FilterChip
                            key={option.value}
                            label={option.label}
                            accessibilityLabel={
                                group.label + ': ' + option.label
                            }
                            selected={group.value === option.value}
                            selectedPalette={{
                                fill: palette.tint,
                                ink: palette.ink,
                                border: palette.border,
                            }}
                            onPress={() => group.onChange(option.value)}
                        />
                    ))}
                </ScrollView>
            ) : null}
        </View>
    );
}
