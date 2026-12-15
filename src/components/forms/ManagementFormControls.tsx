import AsyncState from '@/components/feedback/AsyncState';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import type { PropsWithChildren, ReactNode } from 'react';
import {
    ActivityIndicator,
    Pressable,
    Modal,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import ActionButton, { ButtonLabel, LabeledButton, type ButtonVariant } from '@/components/ui/ActionButton';
import { DormlyInput, DormlyColors, DormlySpacing, DormlyRadius, DormlyTypography, type ButtonColorFamily } from '@/theme/theme';
import FormField, { FieldLabel, FieldMessages, type FormFieldProps, type FieldPresentation } from '@/components/forms/FormField';
import FormSheet, { type FormSheetProps } from '@/components/forms/FormSheet';

export function ManagementSheet({
    title,
    onClose,
    busy,
    children,
    variant = 'legacy',
    modalProps,
    contentContainerStyle,
}: PropsWithChildren<FormSheetProps & { variant?: 'legacy' | 'everyday' }>) {
    if (variant === 'everyday') return <FormSheet title={title} onClose={onClose} busy={busy} modalProps={modalProps} contentContainerStyle={contentContainerStyle}>{children}</FormSheet>;
    return (
        <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (!busy) onClose();
            }}
        >
            <View
                className="flex-1 justify-end bg-slate-900/40"
            >
                <View className="max-h-[90%] shrink rounded-t-3xl bg-white px-5 pt-5 pb-8">
                    <View className="flex-row items-center justify-between mb-4">
                        <Text className="text-xl font-bold text-slate-800 flex-1">
                            {title}
                        </Text>
                        <TouchableOpacity
                            disabled={busy}
                            onPress={onClose}
                            accessibilityLabel="Close"
                            className="p-2"
                        >
                            <Ionicons name="close" size={24} color="#64748B" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ gap: 14, paddingBottom: 32 }}
                    >
                        {children}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

export function ManagementInput({
    label,
    variant = 'legacy',
    helperText, error, requirement, disabled, pending, passwordVisibility, containerProps,
    ...props
}: FormFieldProps & { variant?: 'legacy' | 'everyday' }) {
    if (variant === 'everyday') return <FormField {...props} label={label} helperText={helperText} error={error} requirement={requirement} disabled={disabled} pending={pending} passwordVisibility={passwordVisibility} containerProps={containerProps} />;
    return (
        <View>
            <Text className="text-slate-700 font-semibold mb-2">{label}</Text>
            <TextInput
                placeholderTextColor="#94A3B8"
                {...props}
                className="border border-slate-200 px-3 text-slate-800 dormly-input-text dormly-input-frame"
            />
        </View>
    );
}

type ChoiceTone = 'success' | 'info' | 'danger';
type ChoiceOption = { value: string; label: string; tone?: ChoiceTone; icon?: keyof typeof Ionicons.glyphMap };
type RenderChoiceOptions = (options: ChoiceOption[], onSelect: (value: string) => void) => ReactNode;

const choiceToneColors = {
    success: { background: DormlyColors.status.success, foreground: DormlyColors.status.onSuccess },
    info: { background: DormlyColors.status.info, foreground: DormlyColors.status.onInfo },
    danger: { background: DormlyColors.status.danger, foreground: DormlyColors.status.onDanger },
};

function EverydayChoice({
    label, value, options, onChange, disabled, helperText, error, requirement,
    searchable, search, onSearch, textStyle, columns, compact, focusAppearance, selectedBorder, renderOptions, renderLabel,
}: FieldPresentation & {
    value: string;
    options: ChoiceOption[];
    onChange: (value: string) => void;
    disabled: boolean;
    searchable: boolean;
    search: string;
    onSearch: (value: string) => void;
    textStyle?: StyleProp<TextStyle>;
    columns?: 2 | 3;
    compact?: boolean;
    focusAppearance?: FormFieldProps['focusAppearance'];
    selectedBorder?: boolean;
    renderOptions?: RenderChoiceOptions;
    renderLabel?: () => ReactNode;
}) {
    const [focusedOption, setFocusedOption] = useState<string | null>(null);
    const { width, fontScale } = useWindowDimensions();
    const wrap = columns !== undefined && width >= 320 && fontScale <= 1.5;
    const threeAcross = columns === 3 && width >= 360 && fontScale <= 1.3;
    const choices = options.length && renderOptions ? renderOptions(options, onChange) : (
        <View style={{
            gap: DormlySpacing[8],
            flexDirection: wrap ? 'row' : 'column',
            flexWrap: wrap ? 'wrap' : undefined,
        }}>
            {options.map((option) => {
                const selected = value === option.value;
                const tone = option.tone ? choiceToneColors[option.tone] : undefined;
                const selectedColor = tone?.foreground ?? DormlyColors.selection.foreground;
                const foreground = disabled ? DormlyColors.action.onDisabled
                    : tone?.foreground ?? (selected ? DormlyColors.selection.foreground : DormlyColors.text.primary);
                return (
                    <Pressable
                        key={option.value}
                        disabled={disabled}
                        cssInterop={false}
                        onPress={() => onChange(option.value)}
                        accessibilityRole="radio"
                        accessibilityLabel={option.label}
                        accessibilityState={{ selected, disabled }}
                        onFocus={() => setFocusedOption(option.value)}
                        onBlur={() => setFocusedOption(null)}
                        style={({ pressed }) => ({
                            flexBasis: wrap ? (threeAcross ? '30%' : '45%') : undefined,
                            flexGrow: wrap ? 1 : undefined,
                            minHeight: columns || compact ? 48 : 52,
                            minWidth: 48,
                            justifyContent: 'center',
                            flexDirection: option.icon ? 'row' : undefined,
                            alignItems: option.icon ? 'center' : undefined,
                            gap: option.icon ? DormlySpacing[4] : undefined,
                            paddingHorizontal: columns ? DormlySpacing[8] : DormlySpacing[12],
                            paddingVertical: columns || compact ? 6 : DormlySpacing[12],
                            borderRadius: DormlyRadius.control,
                            borderWidth: 1,
                            borderColor: error ? DormlyColors.action.destructive
                                : selected && !disabled && (tone || selectedBorder) ? selectedColor
                                : DormlyColors.border.control,
                            backgroundColor: disabled ? DormlyColors.action.disabled
                                : pressed && !tone ? DormlyColors.action.secondaryPressed
                                : tone?.background ?? (selected ? DormlyColors.selection.background : DormlyColors.surface.default),
                            opacity: tone && pressed && !disabled ? 0.8 : 1,
                            outlineWidth: focusedOption === option.value ? 2 : 0,
                            outlineOffset: 2,
                            outlineColor: DormlyColors.focus.ring,
                            outlineStyle: 'solid',
                        })}
                    >
                        {option.icon ? <Ionicons name={option.icon} size={16} color={foreground} accessible={false} /> : null}
                        <Text style={[
                            DormlyTypography.body,
                            textStyle,
                            { color: foreground, flexShrink: option.icon ? 1 : undefined },
                            columns ? { textAlign: 'center', fontWeight: selected ? '600' : '500' } : undefined,
                        ]}>
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
            {!options.length ? (
                <Text style={[DormlyTypography.supporting, textStyle, { color: DormlyColors.text.muted, padding: DormlySpacing[8] }]}>
                    No options available.
                </Text>
            ) : null}
        </View>
    );
    return (
        <View style={{ gap: DormlySpacing[8] }}>
            {renderLabel ? renderLabel() : <FieldLabel label={label} requirement={requirement} style={textStyle} />}
            {searchable ? (
                <FormField label={`Search ${label}`} value={search} editable={!disabled} onChangeText={onSearch}
                    placeholder="Search options" labelStyle={textStyle} focusAppearance={focusAppearance}
                    leadingIcon={<Ionicons name="search-outline" size={DormlyInput.iconSize} color={DormlyColors.text.secondary} accessible={false} />}
                    style={textStyle} />
            ) : null}
            {columns ? choices : (
                <ScrollView nestedScrollEnabled style={{ maxHeight: 190 }} keyboardShouldPersistTaps="handled">
                    {choices}
                </ScrollView>
            )}
            <FieldMessages helperText={helperText} error={error} />
        </View>
    );
}

export function ManagementChoice({
    label,
    value,
    options,
    onChange,
    disabled = false,
    variant = 'legacy',
    helperText, error, requirement, textStyle, columns, compact, focusAppearance, selectedBorder, renderOptions, renderLabel,
}: FieldPresentation & {
    value: string;
    options: ChoiceOption[];
    onChange: (value: string) => void;
    disabled?: boolean;
    variant?: 'legacy' | 'everyday';
    textStyle?: StyleProp<TextStyle>;
    columns?: 2 | 3;
    compact?: boolean;
    focusAppearance?: FormFieldProps['focusAppearance'];
    selectedBorder?: boolean;
    renderOptions?: RenderChoiceOptions;
    renderLabel?: () => ReactNode;
}) {
    const [search, setSearch] = useState('');
    const visible = options.filter((option) =>
        option.label.toLowerCase().includes(search.trim().toLowerCase())
    );
    if (variant === 'everyday') return <EverydayChoice label={label} value={value} options={visible} onChange={onChange} disabled={disabled}
        helperText={helperText} error={error} requirement={requirement} searchable={options.length > 6} search={search} onSearch={setSearch} textStyle={textStyle} columns={columns} compact={compact} focusAppearance={focusAppearance} selectedBorder={selectedBorder} renderOptions={renderOptions} renderLabel={renderLabel} />;
    return (
        <View>
            <Text className="text-slate-700 font-semibold mb-2">{label}</Text>
            {options.length > 6 ? (
                <View className="dormly-input-frame mb-2 flex-row items-center border border-slate-200 dormly-input-icon-row">
                    <Ionicons name="search-outline" size={DormlyInput.iconSize} color={DormlyColors.text.secondary} accessible={false} />
                    <TextInput
                        value={search}
                        editable={!disabled}
                        onChangeText={setSearch}
                        accessibilityLabel={`Search ${label}`}
                        placeholder="Search options"
                        className="dormly-input-text min-w-0 flex-1 text-slate-800"
                    />
                </View>
            ) : null}
            <ScrollView
                nestedScrollEnabled
                style={{ maxHeight: 190 }}
                keyboardShouldPersistTaps="handled"
            >
                <View className="gap-2">
                    {visible.map((option) => (
                        <TouchableOpacity
                            key={option.value}
                            disabled={disabled}
                            onPress={() => onChange(option.value)}
                            accessibilityRole="radio"
                            accessibilityState={{
                                selected: value === option.value,
                            }}
                            className={`rounded-xl border p-3 ${value === option.value ? 'border-blue-600 bg-blue-50' : 'border-slate-200'}`}
                        >
                            <Text
                                className={
                                    value === option.value
                                        ? 'text-blue-700 font-bold'
                                        : 'text-slate-700'
                                }
                            >
                                {option.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                    {visible.length === 0 ? (
                        <Text className="text-slate-500 p-2">
                            No options available.
                        </Text>
                    ) : null}
                </View>
            </ScrollView>
        </View>
    );
}

export function ManagementButton({
    label,
    onPress,
    disabled,
    destructive,
    variant = 'legacy',
    tone,
    busy,
    className,
    style,
    accessibilityLabel,
    colorFamily,
}: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    destructive?: boolean;
    variant?: 'legacy' | 'everyday';
    tone?: ButtonVariant;
    busy?: boolean;
    className?: string;
    style?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
    colorFamily?: ButtonColorFamily;
}) {
    if (colorFamily) {
        return <ActionButton size="form" label={label} onPress={onPress}
            disabled={disabled} busy={busy} colorStyle="primary" colorFamily={colorFamily}
            className={className} style={style} accessibilityLabel={accessibilityLabel} />;
    }
    if (variant === 'everyday') {
        return <ActionButton size="form" label={label} onPress={onPress} disabled={busy ? true : disabled} busy={busy}
            variant={destructive ? 'destructive' : tone ?? 'primary'} className={className}
            style={style} accessibilityLabel={accessibilityLabel} />;
    }
    return (
        <LabeledButton
            size="form"
            disabled={busy ? true : disabled}
            onPress={onPress}
            style={busy ? [{ backgroundColor: DormlyColors.action.disabled }, style] : style}
            accessibilityLabel={accessibilityLabel}
            accessibilityState={busy === undefined ? undefined : { busy, disabled: Boolean(disabled || busy) }}
            className={disabled || busy ? 'bg-slate-300' : destructive ? 'bg-red-600' : 'bg-blue-600'}
            layoutClassName={className}
        >
            {busy ? <ActivityIndicator color={DormlyColors.action.onDisabled} accessible={false} /> : null}
            <ButtonLabel className="text-white" style={busy ? { color: DormlyColors.action.onDisabled } : undefined}>{label}</ButtonLabel>
        </LabeledButton>
    );
}

export function ManagementConfirm({
    title,
    message,
    onConfirm,
    onCancel,
    busy,
    destructive,
    variant = 'legacy',
    colorFamily,
}: {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy: boolean;
    destructive?: boolean;
    variant?: 'legacy' | 'everyday';
    colorFamily?: ButtonColorFamily;
}) {
    if (colorFamily) {
        return (
            <ManagementSheet variant={variant} title={title} onClose={onCancel} busy={variant === 'everyday' ? busy : undefined}>
                <Text
                    className={variant === 'legacy' ? 'text-slate-600 leading-6' : undefined}
                    style={variant === 'everyday' ? [DormlyTypography.body, { color: DormlyColors.text.secondary }] : undefined}
                >
                    {message}
                </Text>
                <ActionButton size="form" label={busy ? 'Saving...' : 'Confirm'} onPress={onConfirm}
                    disabled={busy} busy={variant === 'everyday' && busy}
                    colorStyle="primary" colorFamily={colorFamily} />
                <ActionButton size="form" label="Cancel" onPress={onCancel} disabled={busy}
                    colorStyle="outline" colorFamily="slate" />
            </ManagementSheet>
        );
    }
    if (variant === 'everyday') return (
        <ManagementSheet variant="everyday" title={title} onClose={onCancel} busy={busy}>
            <Text style={[DormlyTypography.body, { color: DormlyColors.text.secondary }]}>{message}</Text>
            <ActionButton size="form" label={busy ? 'Saving...' : 'Confirm'} onPress={onConfirm} disabled={busy} busy={busy} variant={destructive ? 'destructive' : 'primary'} />
            <ActionButton size="form" label="Cancel" onPress={onCancel} disabled={busy} variant="outline" />
        </ManagementSheet>
    );
    return (
        <ManagementSheet title={title} onClose={onCancel} busy={busy}>
            <Text className="text-slate-600 leading-6">{message}</Text>
            <ManagementButton
                label={busy ? 'Saving...' : 'Confirm'}
                onPress={onConfirm}
                disabled={busy}
                destructive={destructive}
            />
            <LabeledButton

                size="form"
                disabled={busy}
                onPress={onCancel}
                className="items-center"
            >
                <ButtonLabel className="text-slate-600">Cancel</ButtonLabel>
            </LabeledButton>
        </ManagementSheet>
    );
}

export function ManagementQueryState({
    loading,
    error,
    errorMessage = 'Could not load room management data.',
    retry,
    variant = 'legacy',
}: {
    loading: boolean;
    error: boolean;
    errorMessage?: string;
    retry: () => void;
    variant?: 'legacy' | 'everyday';
}) {
    if (variant === 'everyday') {
        if (loading) return <AsyncState kind="loading" title="Loading room management data…" />;
        if (error) return <AsyncState kind="error" title={errorMessage}
            action={{ label: 'Try again', accessibilityLabel: 'Retry room management data', onPress: retry }} />;
        return null;
    }
    if (loading) return <ActivityIndicator color="#2563EB" className="my-6" />;
    if (error)
        return (
            <TouchableOpacity
                onPress={retry}
                className="bg-red-50 rounded-2xl p-4 my-3"
            >
                <Text className="text-red-700 font-semibold">
                    {errorMessage} Tap to retry.
                </Text>
            </TouchableOpacity>
        );
    return null;
}
