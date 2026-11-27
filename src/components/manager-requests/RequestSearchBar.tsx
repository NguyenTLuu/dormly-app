import SearchField from '@/components/SearchField';
import type { ComponentPropsWithRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Keyboard, TextInput, TouchableOpacity, View } from 'react-native';

export default function RequestSearchBar({
    value,
    onChange,
    group,
    variant = 'legacy',
    disabled,
    inputProps,
}: {
    value: string;
    onChange: (value: string) => void;
    group: 'tickets' | 'transfers';
    variant?: 'legacy' | 'everyday';
    disabled?: boolean;
    inputProps?: Omit<ComponentPropsWithRef<typeof TextInput>, 'value' | 'onChangeText'>;
}) {
    if (variant === 'everyday') return <SearchField {...inputProps} value={value} onChangeText={onChange} disabled={disabled}
        accessibilityLabel={inputProps?.accessibilityLabel ?? (group === 'tickets' ? 'Search tickets by code, title or reporter' : 'Search transfers by request ID, reason or room ID')}
        placeholder={inputProps?.placeholder ?? (group === 'tickets' ? 'Code, title or reporter' : 'Request ID or reason')}
        autoCapitalize={inputProps?.autoCapitalize ?? 'none'} autoCorrect={inputProps?.autoCorrect ?? false}
        returnKeyType={inputProps?.returnKeyType ?? 'search'} onSubmitEditing={inputProps?.onSubmitEditing ?? Keyboard.dismiss}
        clearLabel={`Clear ${group} search`} onClear={() => onChange('')} />;
    const tint = group === 'tickets' ? '#2563EB' : '#7C3AED';
    return (
        <View className="mt-4 min-h-14 flex-row items-center rounded-2xl border border-slate-200 bg-white pl-4 pr-1">
            <Ionicons name="search-outline" size={21} color={tint} />
            <TextInput
                accessibilityLabel={
                    group === 'tickets'
                        ? 'Search tickets by code, title or reporter'
                        : 'Search transfers by request ID, reason or room ID'
                }
                value={value}
                onChangeText={onChange}
                placeholder={
                    group === 'tickets'
                        ? 'Code, title or reporter'
                        : 'Request ID or reason'
                }
                placeholderTextColor="#64748B"
                selectionColor={tint}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
                className="min-h-12 flex-1 px-3 py-3 text-sm text-slate-900"
            />
            {value.length > 0 && (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Clear ${group} search`}
                    onPress={() => onChange('')}
                    className="h-11 w-11 items-center justify-center"
                >
                    <Ionicons name="close-circle" size={21} color="#64748B" />
                </TouchableOpacity>
            )}
        </View>
    );
}
