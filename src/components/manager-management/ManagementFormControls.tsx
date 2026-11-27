import AsyncState from '@/components/AsyncState';
import { KeyboardAwareScrollView as ScrollView } from '@/components/KeyboardAwareScrollView';
import type { PropsWithChildren } from 'react';
import {
    ActivityIndicator,
    Pressable,
    Modal,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import ActionButton, { type ButtonVariant } from '@/components/ActionButton';
import { DormlyColors, DormlySpacing, DormlyRadius, DormlyTypography } from '@/constants/theme';
import FormField, { FieldLabel, FieldMessages, type FormFieldProps, type FieldPresentation } from '@/components/FormField';
import FormSheet, { type FormSheetProps } from '@/components/FormSheet';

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
                className="rounded-xl border border-slate-200 p-3 text-slate-800"
            />
        </View>
    );
}

function EverydayChoice({ label, value, options, onChange, disabled, helperText, error, requirement, searchable, search, onSearch }: FieldPresentation & {
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    disabled: boolean;
    searchable: boolean;
    search: string;
    onSearch: (value: string) => void;
}) {
    const [focusedOption, setFocusedOption] = useState<string | null>(null);
    return (
        <View style={{ gap: DormlySpacing[8] }}>
            <FieldLabel label={label} requirement={requirement} />
            {searchable ? <FormField label={`Search ${label}`} value={search} editable={!disabled} onChangeText={onSearch} placeholder="Search options" /> : null}
            <ScrollView nestedScrollEnabled style={{ maxHeight: 190 }} keyboardShouldPersistTaps="handled">
                <View style={{ gap: DormlySpacing[8] }}>
                    {options.map((option) => <Pressable key={option.value} disabled={disabled} cssInterop={false}
                        onPress={() => onChange(option.value)} accessibilityRole="radio"
                        accessibilityLabel={option.label} accessibilityState={{ selected: value === option.value, disabled }}
                        onFocus={() => setFocusedOption(option.value)} onBlur={() => setFocusedOption(null)}
                        style={({ pressed }) => ({ minHeight: 52, minWidth: 48, justifyContent: 'center', padding: DormlySpacing[12], borderRadius: DormlyRadius.control,
                            borderWidth: 1, borderColor: error ? DormlyColors.action.destructive : DormlyColors.border.control,
                            backgroundColor: disabled ? DormlyColors.action.disabled : pressed ? DormlyColors.action.secondaryPressed : value === option.value ? DormlyColors.selection.background : DormlyColors.surface.default,
                            outlineWidth: focusedOption === option.value ? 2 : 0, outlineOffset: 2, outlineColor: DormlyColors.focus.ring, outlineStyle: 'solid' })}>
                        <Text style={[DormlyTypography.body, { color: disabled ? DormlyColors.action.onDisabled : value === option.value ? DormlyColors.selection.foreground : DormlyColors.text.primary }]}>{option.label}</Text>
                    </Pressable>)}
                    {options.length === 0 ? <Text style={[DormlyTypography.supporting, { color: DormlyColors.text.muted, padding: DormlySpacing[8] }]}>No options available.</Text> : null}
                </View>
            </ScrollView>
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
    helperText, error, requirement,
}: FieldPresentation & {
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    disabled?: boolean;
    variant?: 'legacy' | 'everyday';
}) {
    const [search, setSearch] = useState('');
    const visible = options.filter((option) =>
        option.label.toLowerCase().includes(search.trim().toLowerCase())
    );
    if (variant === 'everyday') return <EverydayChoice label={label} value={value} options={visible} onChange={onChange} disabled={disabled}
        helperText={helperText} error={error} requirement={requirement} searchable={options.length > 6} search={search} onSearch={setSearch} />;
    return (
        <View>
            <Text className="text-slate-700 font-semibold mb-2">{label}</Text>
            {options.length > 6 ? (
                <TextInput
                    value={search}
                    editable={!disabled}
                    onChangeText={setSearch}
                    placeholder="Search options"
                    className="border border-slate-200 rounded-xl p-3 mb-2 text-slate-800"
                />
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
}) {
    if (variant === 'everyday') {
        return <ActionButton label={label} onPress={onPress} disabled={busy ? true : disabled} busy={busy}
            variant={destructive ? 'destructive' : tone ?? 'primary'} className={className}
            style={style} accessibilityLabel={accessibilityLabel} />;
    }
    return (
        <TouchableOpacity
            disabled={busy ? true : disabled}
            onPress={onPress}
            style={busy ? [{ backgroundColor: DormlyColors.action.disabled }, style] : style}
            accessibilityLabel={accessibilityLabel}
            accessibilityState={busy === undefined ? undefined : { busy, disabled: Boolean(disabled || busy) }}
            className={`rounded-xl py-3 px-4 items-center ${disabled || busy ? 'bg-slate-300' : destructive ? 'bg-red-600' : 'bg-blue-600'}${className ? ` ${className}` : ''}`}
        >
            {busy ? <ActivityIndicator color={DormlyColors.action.onDisabled} accessible={false} /> : null}
            <Text className="text-white font-bold" style={busy ? { color: DormlyColors.action.onDisabled } : undefined}>{label}</Text>
        </TouchableOpacity>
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
}: {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy: boolean;
    destructive?: boolean;
    variant?: 'legacy' | 'everyday';
}) {
    if (variant === 'everyday') return (
        <ManagementSheet variant="everyday" title={title} onClose={onCancel} busy={busy}>
            <Text style={[DormlyTypography.body, { color: DormlyColors.text.secondary }]}>{message}</Text>
            <ActionButton label={busy ? 'Saving...' : 'Confirm'} onPress={onConfirm} disabled={busy} busy={busy} variant={destructive ? 'destructive' : 'primary'} />
            <ActionButton label="Cancel" onPress={onCancel} disabled={busy} variant="outline" />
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
            <TouchableOpacity
                disabled={busy}
                onPress={onCancel}
                className="items-center p-3"
            >
                <Text className="text-slate-600 font-semibold">Cancel</Text>
            </TouchableOpacity>
        </ManagementSheet>
    );
}

export function ManagementQueryState({
    loading,
    error,
    retry,
    variant = 'legacy',
}: {
    loading: boolean;
    error: boolean;
    retry: () => void;
    variant?: 'legacy' | 'everyday';
}) {
    if (variant === 'everyday') {
        if (loading) return <AsyncState kind="loading" title="Loading room management data…" />;
        if (error) return <AsyncState kind="error" title="Could not load room management data."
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
                    Could not load room management data. Tap to retry.
                </Text>
            </TouchableOpacity>
        );
    return null;
}
