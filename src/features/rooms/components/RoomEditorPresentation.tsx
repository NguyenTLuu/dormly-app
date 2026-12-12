import ActionButton from '@/components/ui/ActionButton';
import FormSheet from '@/components/forms/FormSheet';
import { DormlyColors as colors, resolveButtonColors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';

type Icon = keyof typeof Ionicons.glyphMap;

export const editorBody = { fontSize: 13, lineHeight: 18 } as const;
export const editorCaption = { fontSize: 12, lineHeight: 16 } as const;
export const editorInput = {
    ...editorBody,
    minHeight: 48,
    paddingVertical: 10,
} as const;

export function RoomEditorSheet({
    title,
    icon,
    onClose,
    busy,
    useButtonPalette,
    action,
    children,
}: PropsWithChildren<{
    title: string;
    icon: Icon;
    onClose: () => void;
    busy: boolean;
    useButtonPalette?: boolean;
    action: { label: string; onPress: () => void; disabled?: boolean };
}>) {
    const accent = useButtonPalette ? resolveButtonColors('borderless', 'blue') : undefined;
    return (
        <FormSheet
            title={title}
            onClose={onClose}
            busy={busy}
            closeColorFamily={useButtonPalette ? 'slate' : undefined}
            titleStyle={{ fontSize: 16, lineHeight: 22, fontWeight: '700' }}
            headerStyle={{ marginBottom: 8 }}
            headerLeading={
                <View
                    className="h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: accent?.background ?? colors.action.secondary }}
                >
                    <Ionicons
                        name={icon}
                        size={20}
                        color={accent?.iconColor ?? colors.action.onSecondary}
                        accessible={false}
                    />
                </View>
            }
            contentContainerStyle={{ gap: 12 }}
            footer={
                <View
                    className="flex-row gap-dormly-8"
                    style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                        paddingTop: 8,
                    }}
                >
                    <ActionButton
                        size="form"
                        label="Cancel"
                        colorStyle="outline"
                        colorFamily="slate"
                        onPress={onClose}
                        disabled={busy}
                        style={{ flex: 1 }}
                        textStyle={editorBody}
                    />
                    <ActionButton
                        colorStyle="primary"
                        colorFamily="blue"
                        {...action}
                        size="form"
                        busy={busy}
                        style={{ flex: 1 }}
                        textStyle={editorBody}
                    />
                </View>
            }
        >
            {children}
        </FormSheet>
    );
}

export function RoomEditorSection({
    title,
    icon,
    children,
}: PropsWithChildren<{ title: string; icon: Icon }>) {
    return (
        <View
            className="gap-dormly-12 rounded-xl p-3"
            style={{ backgroundColor: colors.surface.subtle }}
        >
            <View className="flex-row items-center gap-dormly-8">
                <Ionicons
                    name={icon}
                    size={16}
                    color={colors.action.primary}
                    accessible={false}
                />
                <Text
                    accessibilityRole="header"
                    style={{
                        flex: 1,
                        fontSize: 14,
                        lineHeight: 20,
                        fontWeight: '700',
                        color: colors.text.primary,
                    }}
                >
                    {title}
                </Text>
            </View>
            {children}
        </View>
    );
}

export function RoomEditorNote({
    children,
    warning = false,
}: PropsWithChildren<{ warning?: boolean }>) {
    const foreground = warning
        ? colors.status.onWarning
        : colors.action.onSecondary;
    return (
        <View
            className="flex-row items-start gap-dormly-8 rounded-xl p-3"
            style={{
                backgroundColor: warning
                    ? colors.status.warning
                    : colors.status.info,
            }}
        >
            <Ionicons
                name={
                    warning
                        ? 'alert-circle-outline'
                        : 'information-circle-outline'
                }
                size={18}
                color={foreground}
                accessible={false}
            />
            <Text style={[editorBody, { flex: 1, color: foreground }]}>
                {children}
            </Text>
        </View>
    );
}
