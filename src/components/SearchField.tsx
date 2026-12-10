import { IconButton } from '@/components/ActionButton';
import {
    DormlyColors as colors,
    DormlyInput,
    DormlySpacing,
} from '@/constants/theme';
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
            style={[
                {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: DormlySpacing[8],
                    paddingLeft: DormlySpacing[12],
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
                size={21}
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
                        paddingRight: DormlySpacing[8],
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
                            size={21}
                            color={color}
                        />
                    )}
                />
            ) : null}
        </View>
    );
}
