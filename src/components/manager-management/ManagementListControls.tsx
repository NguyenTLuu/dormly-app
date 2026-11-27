import { KeyboardAwareScrollView as ScrollView } from '@/components/KeyboardAwareScrollView';
import {
    DormlyColors,
    DormlyPrimitives,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

// Blue reuses Dormly tokens; purple preserves the existing Resident Documents accent.
const palettes = {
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
}: {
    value: T;
    options: {
        value: T;
        label: string;
        tone?: ListControlTone;
        icon?: keyof typeof Ionicons.glyphMap;
    }[];
    onChange: (value: T) => void;
}) {
    return (
        <View style={{ flexDirection: 'row', gap: DormlySpacing[8] }}>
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
}: {
    groups: ManagementFilterGroup[];
    tone?: ListControlTone;
    onClear?: () => void;
    canClear?: boolean;
}) {
    return (
        <View
            style={{
                borderRadius: DormlyRadius.card,
                borderWidth: 1,
                borderColor: DormlyColors.border.decorative,
                backgroundColor: DormlyColors.surface.default,
                paddingHorizontal: DormlySpacing[12],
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
                    <FilterGroup group={group} tone={tone} />
                </View>
            ))}
            {onClear ? (
                <TouchableOpacity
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
                    <Text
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
                    </Text>
                </TouchableOpacity>
            ) : null}
        </View>
    );
}

function FilterGroup({
    group,
    tone,
}: {
    group: ManagementFilterGroup;
    tone: ListControlTone;
}) {
    const [expanded, setExpanded] = useState(true);
    const palette = palettes[tone];
    return (
        <View style={{ paddingBottom: expanded ? DormlySpacing[8] : 0 }}>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={group.label}
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((current) => !current)}
                activeOpacity={0.7}
                style={{
                    minHeight: 48,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: DormlySpacing[8],
                }}
            >
                <Ionicons
                    name={group.icon}
                    size={18}
                    color={DormlyColors.text.secondary}
                    accessible={false}
                />
                <Text
                    style={[
                        DormlyTypography.supporting,
                        {
                            flex: 1,
                            color: DormlyColors.text.primary,
                            fontWeight: '700',
                        },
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
                    horizontal
                    nestedScrollEnabled
                    showsHorizontalScrollIndicator
                    contentContainerStyle={{
                        gap: DormlySpacing[8],
                        paddingRight: DormlySpacing[4],
                    }}
                    accessibilityLabel={`${group.label} options`}
                >
                    {group.options.map((option) => {
                        const selected = group.value === option.value;
                        return (
                            <TouchableOpacity
                                key={option.value}
                                accessibilityRole="radio"
                                accessibilityLabel={`${group.label}: ${option.label}`}
                                accessibilityState={{ selected }}
                                onPress={() => group.onChange(option.value)}
                                activeOpacity={0.7}
                                style={{
                                    minHeight: 48,
                                    minWidth: 48,
                                    justifyContent: 'center',
                                }}
                            >
                                <View
                                    style={{
                                        minHeight: 32,
                                        borderRadius: 9999,
                                        borderWidth: 1,
                                        borderColor: selected
                                            ? palette.border
                                            : DormlyColors.border.decorative,
                                        backgroundColor: selected
                                            ? palette.tint
                                            : DormlyColors.surface.default,
                                        paddingHorizontal: DormlySpacing[12],
                                        paddingVertical: DormlySpacing[4],
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <Text
                                        style={[
                                            DormlyTypography.caption,
                                            {
                                                color: selected
                                                    ? palette.ink
                                                    : DormlyColors.text
                                                          .secondary,
                                                fontWeight: selected
                                                    ? '700'
                                                    : '500',
                                                textAlign: 'center',
                                            },
                                        ]}
                                    >
                                        {option.label}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            ) : null}
        </View>
    );
}
