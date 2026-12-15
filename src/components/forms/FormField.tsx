import { IconButton } from '@/components/ui/ActionButton';
import {
    DormlyColors as colors,
    DormlyInput,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import {
    ActivityIndicator,
    Text,
    TextInput,
    View,
    type ViewProps,
    type TextProps,
} from 'react-native';

export interface FieldPresentation {
    label: string;
    helperText?: string;
    error?: string;
    requirement?: 'required' | 'optional';
}

export function FieldLabel({
    label,
    requirement,
    ...props
}: FieldPresentation & TextProps) {
    return (
        <Text
            {...props}
            style={[
                DormlyTypography.fieldLabel,
                { color: colors.text.primary },
                props.style,
            ]}
        >
            {label}
            {requirement ? ` (${requirement})` : ''}
        </Text>
    );
}

export function FieldMessages({
    helperText,
    error,
    helperTextStyle,
}: Pick<FieldPresentation, 'helperText' | 'error'> & {
    helperTextStyle?: TextProps['style'];
}) {
    return (
        <>
            {helperText ? (
                <Text
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.secondary },
                        helperTextStyle,
                    ]}
                >
                    {helperText}
                </Text>
            ) : null}
            {error ? (
                <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.action.destructive },
                    ]}
                >
                    {error}
                </Text>
            ) : null}
        </>
    );
}

export interface FormFieldProps
    extends ComponentPropsWithRef<typeof TextInput>, FieldPresentation {
    disabled?: boolean;
    /** Presentation only: pending does not change editable or invoke any callback. */
    pending?: boolean;
    /** Contained focus treatment for fields inside clipped scrolling sheets. */
    focusAppearance?: 'outline' | 'border';
    leadingIcon?: ReactNode;
    restingBorderColor?: string;
    labelStyle?: TextProps['style'];
    renderLabel?: (labelId: string) => ReactNode;
    helperTextStyle?: TextProps['style'];
    containerProps?: ViewProps;
    passwordVisibility?: { visible: boolean; onToggle: () => void };
}

export default function FormField({
    label,
    helperText,
    error,
    requirement,
    disabled,
    pending,
    focusAppearance = 'outline',
    leadingIcon,
    restingBorderColor = colors.border.decorative,
    labelStyle,
    renderLabel,
    helperTextStyle,
    passwordVisibility,
    containerProps,
    style,
    onFocus,
    onBlur,
    editable,
    accessibilityState,
    accessibilityHint,
    accessibilityLabel,
    accessibilityLabelledBy,
    placeholderTextColor = colors.text.muted,
    ...props
}: FormFieldProps) {
    const labelId = useId();
    const [focused, setFocused] = useState(false);
    const readonly = props.readOnly || editable === false;
    return (
        <View
            {...containerProps}
            style={[{ gap: DormlySpacing[8] }, containerProps?.style]}
        >
            {renderLabel ? renderLabel(labelId) : (
                <FieldLabel
                    label={label}
                    requirement={requirement}
                    nativeID={labelId}
                    style={labelStyle}
                />
            )}
            <View
                className={leadingIcon || passwordVisibility ? 'dormly-input-icon-row' : undefined}
                style={{
                    flexDirection: 'row',
                    alignItems: props.multiline ? 'flex-start' : 'center',
                    ...DormlyInput.frame,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: error
                        ? colors.action.destructive
                        : focused && focusAppearance === 'border'
                          ? colors.focus.ring
                          : restingBorderColor,
                    backgroundColor: disabled
                        ? colors.action.disabled
                        : readonly
                          ? colors.surface.subtle
                          : colors.surface.default,
                    outlineWidth:
                        focused && focusAppearance === 'outline' ? 2 : 0,
                    outlineOffset: 2,
                    outlineColor: colors.focus.ring,
                    outlineStyle: 'solid',
                }}
            >
                {leadingIcon ? (
                    <View accessible={false}>
                        {leadingIcon}
                    </View>
                ) : null}
                <TextInput
                    {...props}
                    placeholderTextColor={placeholderTextColor}
                    accessibilityLabel={
                        accessibilityLabel ??
                        `${label}${requirement ? ` (${requirement})` : ''}`
                    }
                    accessibilityLabelledBy={
                        accessibilityLabelledBy ??
                        (accessibilityLabel ? undefined : labelId)
                    }
                    accessibilityHint={
                        [
                            accessibilityHint,
                            error,
                            readonly ? 'Read only' : undefined,
                        ]
                            .filter(Boolean)
                            .join('. ') || undefined
                    }
                    accessibilityState={{
                        ...accessibilityState,
                        disabled: disabled ?? accessibilityState?.disabled,
                        busy: pending ?? accessibilityState?.busy,
                    }}
                    editable={disabled ? false : editable}
                    secureTextEntry={
                        passwordVisibility
                            ? !passwordVisibility.visible
                            : props.secureTextEntry
                    }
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
                            paddingHorizontal: leadingIcon || passwordVisibility
                                ? 0
                                : DormlySpacing[12],
                            color: disabled
                                ? colors.action.onDisabled
                                : colors.text.primary,
                            textAlignVertical: props.multiline
                                ? 'top'
                                : 'center',
                        },
                        style,
                        DormlyInput.text,
                        !props.multiline && { minHeight: 0 },
                    ]}
                />
                {pending ? (
                    <ActivityIndicator
                        accessible={false}
                        color={colors.loading.indicator}
                        style={{ margin: DormlySpacing[12] }}
                    />
                ) : null}
                {passwordVisibility ? (
                    <IconButton
                        accessibilityLabel={`${passwordVisibility.visible ? 'Hide' : 'Show'} ${label}`}
                        accessibilityState={{
                            selected: passwordVisibility.visible,
                        }}
                        disabled={disabled}
                        onPress={passwordVisibility.onToggle}
                        icon={(color) => (
                            <Ionicons
                                name={
                                    passwordVisibility.visible
                                        ? 'eye-off-outline'
                                        : 'eye-outline'
                                }
                                size={DormlyInput.iconSize}
                                color={color}
                            />
                        )}
                    />
                ) : null}
            </View>
            {helperText || error ? (
                <View style={{ gap: DormlySpacing[4] }}>
                    <FieldMessages
                        helperText={helperText}
                        error={error}
                        helperTextStyle={helperTextStyle}
                    />
                </View>
            ) : null}
        </View>
    );
}

/** Caller supplies submit/server errors; this summary never validates or moves focus. */
export function FormErrorSummary({
    title = 'Please review the form',
    errors,
}: {
    title?: string;
    errors: readonly string[];
}) {
    if (!errors.length) return null;
    return (
        <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{
                padding: DormlySpacing[16],
                gap: DormlySpacing[8],
                borderRadius: DormlyRadius.card,
                backgroundColor: colors.status.danger,
            }}
        >
            <Text
                style={[
                    DormlyTypography.fieldLabel,
                    { color: colors.status.onDanger },
                ]}
            >
                {title}
            </Text>
            {errors.map((error, index) => (
                <Text
                    key={index}
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.status.onDanger },
                    ]}
                >
                    {error}
                </Text>
            ))}
        </View>
    );
}
