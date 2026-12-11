import { IconButton } from '@/components/ui/ActionButton';
import {
    DormlyColors as colors,
    DormlyInput,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentPropsWithRef } from 'react';
import { TextInput, View, type ViewProps } from 'react-native';

export interface SearchFieldProps extends Omit<
    ComponentPropsWithRef<typeof TextInput>,
    'value' | 'onChangeText'
> {
    value: string;
    onChangeText: (value: string) => void;
    accessibilityLabel: string;
    disabled?: boolean;
    onClear?: () => void;
    clearLabel?: string;
    containerProps?: ViewProps;
    focusAppearance?: 'outline' | 'border';
}

/** Controlled presentation: matching, debounce, clear policy and keyboard dismissal belong to the caller. */
export default function SearchField({
    value,
    onChangeText,
    disabled,
    onClear,
    clearLabel = 'Clear search',
    containerProps,
    focusAppearance = 'outline',
    style,
    onFocus,
    onBlur,
    editable,
    accessibilityState,
    placeholderTextColor = colors.text.muted,
    ...props
}: SearchFieldProps) {
    const [focused, setFocused] = useState(false);
    return (
        <View
            {...containerProps}
            className={`dormly-input-icon-row ${containerProps?.className ?? ''}`}
            style={[
                {
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor:
                        focused && focusAppearance === 'border'
                            ? colors.focus.ring
                            : colors.border.decorative,
                    backgroundColor: disabled
                        ? colors.action.disabled
                        : colors.surface.default,
                    outlineWidth:
                        focused && focusAppearance === 'outline' ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                },
                containerProps?.style,
                DormlyInput.frame,
            ]}
        >
            <Ionicons
                name="search-outline"
                size={DormlyInput.iconSize}
                color={colors.text.secondary}
                accessible={false}
            />
            <TextInput
                {...props}
                value={value}
                onChangeText={onChangeText}
                editable={disabled ? false : editable}
                placeholderTextColor={placeholderTextColor}
                accessibilityState={{
                    ...accessibilityState,
                    disabled: disabled ?? accessibilityState?.disabled,
                }}
                onFocus={(event) => {
                    setFocused(true);
                    onFocus?.(event);
                }}
                onBlur={(event) => {
                    setFocused(false);
                    onBlur?.(event);
                }}
                style={[
                    {
                        flex: 1,
                        minWidth: 0,
                        color: disabled
                            ? colors.action.onDisabled
                            : colors.text.primary,
                    },
                    style,
                    DormlyInput.text,
                    { minHeight: 0 },
                ]}
            />
            {onClear && value.length > 0 ? (
                <IconButton
                    accessibilityLabel={clearLabel}
                    disabled={disabled || editable === false || props.readOnly}
                    onPress={onClear}
                    icon={(color) => (
                        <Ionicons
                            name="close-circle-outline"
                            size={DormlyInput.iconSize}
                            color={color}
                        />
                    )}
                />
            ) : null}
        </View>
    );
}
