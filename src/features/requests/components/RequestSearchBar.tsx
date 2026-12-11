import OperationalSearchField from '@/components/OperationalSearchField';
import SearchField from '@/components/forms/SearchField';
import type { ComponentPropsWithRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Keyboard, TextInput, TouchableOpacity } from 'react-native';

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
    inputProps?: Omit<
        ComponentPropsWithRef<typeof TextInput>,
        'value' | 'onChangeText'
    >;
}) {
    if (variant === 'everyday')
        return (
            <SearchField
                {...inputProps}
                value={value}
                onChangeText={onChange}
                disabled={disabled}
                accessibilityLabel={
                    inputProps?.accessibilityLabel ??
                    (group === 'tickets'
                        ? 'Search tickets by code, title or reporter'
                        : 'Search transfers by request ID, reason or room ID')
                }
                placeholder={
                    inputProps?.placeholder ??
                    (group === 'tickets'
                        ? 'Code, title or reporter'
                        : 'Request ID or reason')
                }
                autoCapitalize={inputProps?.autoCapitalize ?? 'none'}
                autoCorrect={inputProps?.autoCorrect ?? false}
                returnKeyType={inputProps?.returnKeyType ?? 'search'}
                onSubmitEditing={
                    inputProps?.onSubmitEditing ?? Keyboard.dismiss
                }
                clearLabel={`Clear ${group} search`}
                onClear={() => onChange('')}
            />
        );
    const tint = group === 'tickets' ? '#2563EB' : '#7C3AED';
    return (
        <OperationalSearchField
            accent={tint}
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
            selectionColor={tint}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            trailing={
                value.length > 0 && (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`Clear ${group} search`}
                        onPress={() => onChange('')}
                        hitSlop={{ top: 5, bottom: 5, left: 2, right: 2 }}
                        className="h-[38px] w-11 items-center justify-center"
                    >
                        <Ionicons
                            name="close-circle"
                            size={21}
                            color="#64748B"
                        />
                    </TouchableOpacity>
                )
            }
        />
    );
}
