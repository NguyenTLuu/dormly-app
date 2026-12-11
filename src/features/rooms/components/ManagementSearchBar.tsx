import SearchField from '@/components/forms/SearchField';
import ActionButton from '@/components/ui/ActionButton';
import { DormlyInput, DormlySpacing } from '@/theme/theme';
import type { ComponentPropsWithRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

interface ManagementSearchBarProps {
    value: string;
    onChangeText: (value: string) => void;
    onFilterPress?: () => void;
    activeFilterCount?: number;
    variant?: 'legacy' | 'everyday';
    disabled?: boolean;
    inputProps?: Omit<ComponentPropsWithRef<typeof TextInput>, 'value' | 'onChangeText'>;
}

export default function ManagementSearchBar({
    value,
    onChangeText,
    onFilterPress,
    activeFilterCount = 0,
    variant = 'legacy',
    disabled,
    inputProps,
}: ManagementSearchBarProps) {
    if (variant === 'everyday') return <View style={{ flexDirection: 'row', gap: DormlySpacing[8], alignItems: 'center' }}>
        <SearchField {...inputProps} value={value} onChangeText={onChangeText} disabled={disabled}
            accessibilityLabel={inputProps?.accessibilityLabel ?? 'Search name or student ID'} placeholder={inputProps?.placeholder ?? 'Search name or student ID'}
            containerProps={{ style: { flex: 1, minWidth: 0 } }} />
        {onFilterPress ? <ActionButton
                             size="standard"
                             label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}`}
                             accessibilityLabel={`Open resident filters${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ''}`}
                             colorStyle="outline"
                             colorFamily="slate"
                             style={{ maxWidth: '40%' }}
                             disabled={disabled}
                             onPress={onFilterPress}
                             icon={(color) => (
                                 <Ionicons name="options-outline" size={21} color={color} />
                             )}
                         /> : null}
    </View>;

    return (
        <View className="flex-row gap-2">
            <View className="flex-1 bg-white border border-slate-200 flex-row items-center dormly-input-frame dormly-input-icon-row">
                <Ionicons name="search" size={DormlyInput.iconSize} color="#64748B" />
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder="Search name or student ID"
                    placeholderTextColor="#94A3B8"
                    className="flex-1 text-[#1E293B] font-semibold dormly-input-text"
                />
            </View>
            {onFilterPress && (
                <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={onFilterPress}
                    className="w-14 rounded-2xl bg-white border border-gray-100 items-center justify-center"
                >
                    <Ionicons name="options-outline" size={21} color="#2563EB" />
                    {activeFilterCount > 0 && (
                        <View className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#EF4444] items-center justify-center">
                            <Text className="text-white text-[10px] font-bold">
                                {activeFilterCount}
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>
            )}
        </View>
    );
}
