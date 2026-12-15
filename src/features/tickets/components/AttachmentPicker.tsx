import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { DormlyColors as colors } from '@/theme/theme';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import {
    maxTicketFiles,
    ticketFileTypes,
    ticketUploadError,
} from '@/features/tickets/student-tickets.utils';

interface AttachmentPickerProps {
    attachments: TicketAttachment[];
    accentColor: string;
    accentBg: string;
    onChange: (attachments: TicketAttachment[]) => void;
    onPickingChange?: (picking: boolean) => void;
    disabled?: boolean;
    presentation?: 'issue';
}

const formatFileSize = (size?: number) => {
    if (!size) return 'File attached';
    if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

export default function AttachmentPicker({
    attachments,
    accentColor,
    accentBg,
    onChange,
    onPickingChange,
    disabled = false,
    presentation,
}: AttachmentPickerProps) {
    const opening = useRef(false);
    const [picking, setPicking] = useState(false);
    const atLimit = attachments.length >= maxTicketFiles;
    const addDisabled = disabled || picking || atLimit;
    const issue = presentation === 'issue';
    const addLabel = `Add attachments (${attachments.length}/${maxTicketFiles})`;
    const handlePickFiles = async () => {
        if (disabled || atLimit || opening.current) return;
        opening.current = true;
        setPicking(true);
        onPickingChange?.(true);
        try {
            const result = await DocumentPicker.getDocumentAsync({
                copyToCacheDirectory: true,
                multiple: true,
                type: ticketFileTypes,
                base64: false,
            });

            if (result.canceled || result.assets.length === 0) return;

            const pickedFiles = result.assets.map((asset, index) => ({
                id: `${asset.uri}-${index}`,
                name: asset.name,
                size: asset.size,
                mimeType: asset.mimeType,
                uri: asset.uri,
            }));

            const next = [...attachments, ...pickedFiles];
            const error = ticketUploadError(next);
            if (error) {
                toast.error(error);
                return;
            }
            onChange(next);
            toast.success(`${pickedFiles.length} file(s) attached`);
        } catch {
            toast.error('Could not read files. Please choose them again.');
        } finally {
            opening.current = false;
            setPicking(false);
            onPickingChange?.(false);
        }
    };

    return (
        <View className={issue ? 'gap-dormly-8' : undefined}>
            {issue ? (
                <>
                    <View className="flex-row items-center gap-dormly-8">
                        <View
                            className="h-7 w-7 items-center justify-center rounded-lg"
                            style={{ backgroundColor: accentBg }}
                        >
                            <Ionicons
                                name="attach-outline"
                                size={20}
                                color={accentColor}
                                accessible={false}
                            />
                        </View>
                        <Text
                            accessibilityRole="header"
                            className="shrink font-semibold text-dormly-text-primary"
                            style={{ fontSize: 14, lineHeight: 20 }}
                        >
                            Attachments
                        </Text>
                    </View>
                    <Text
                        className="text-dormly-text-secondary"
                        style={{ fontSize: 12, lineHeight: 16 }}
                    >
                        Up to 5 files, 10 MB each.
                    </Text>
                    <View className="flex-row flex-wrap gap-dormly-4">
                        {['PNG', 'JPEG', 'GIF', 'WebP', 'PDF'].map((type) => (
                            <View
                                key={type}
                                className="flex-row items-center gap-dormly-4 rounded-full px-dormly-8 py-dormly-4"
                                style={{ backgroundColor: accentBg }}
                            >
                                <Ionicons
                                    name="document-outline"
                                    size={13}
                                    color={accentColor}
                                    accessible={false}
                                />
                                <Text
                                    className="font-medium text-dormly-text-primary"
                                    style={{ fontSize: 12, lineHeight: 16 }}
                                >
                                    {type}
                                </Text>
                            </View>
                        ))}
                    </View>
                </>
            ) : (
                <>
                    <Text className="text-[#1E293B] text-sm font-bold">
                        Attachments
                    </Text>
                    <Text className="text-[#94A3B8] text-xs font-medium mt-1">
                        PNG, JPEG, GIF, WebP or PDF. Up to 5 files, 10 MB each.
                    </Text>
                </>
            )}

            {attachments.map((attachment) => (
                <View
                    key={attachment.id}
                    className={`flex-row items-center rounded-2xl border border-slate-100 p-3 ${issue ? '' : 'mt-3'}`}
                >
                    <View
                        className="w-10 h-10 rounded-xl items-center justify-center"
                        style={{ backgroundColor: accentBg }}
                    >
                        <Ionicons
                            name="document-attach-outline"
                            size={19}
                            color={accentColor}
                        />
                    </View>
                    <View className="ml-3 flex-1">
                        <Text
                            className="text-[#334155] text-sm font-bold"
                            numberOfLines={1}
                        >
                            {attachment.name}
                        </Text>
                        <Text className="text-[#94A3B8] text-xs font-medium mt-0.5">
                            {formatFileSize(attachment.size)}
                        </Text>
                    </View>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        disabled={disabled || picking}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${attachment.name}`}
                        onPress={() =>
                            onChange(
                                attachments.filter(
                                    (item) => item.id !== attachment.id
                                )
                            )
                        }
                        className="w-9 h-9 rounded-full bg-red-50 items-center justify-center"
                    >
                        <Ionicons
                            name="trash-outline"
                            size={17}
                            color="#DC2626"
                        />
                    </TouchableOpacity>
                </View>
            ))}

            {issue ? (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={addLabel}
                    accessibilityState={{
                        disabled: addDisabled,
                        busy: picking,
                    }}
                    activeOpacity={0.72}
                    disabled={addDisabled}
                    onPress={handlePickFiles}
                    className="min-h-[88px] items-center justify-center gap-dormly-8 rounded-dormly-control p-dormly-12"
                    style={{
                        borderWidth: 1,
                        borderStyle: 'dashed',
                        borderColor:
                            addDisabled && !picking
                                ? colors.border.neutral
                                : accentColor,
                        backgroundColor:
                            addDisabled && !picking
                                ? colors.surface.subtle
                                : accentBg,
                    }}
                >
                    {picking ? (
                        <ActivityIndicator
                            color={accentColor}
                            accessible={false}
                        />
                    ) : (
                        <Ionicons
                            name="cloud-upload-outline"
                            size={28}
                            color={
                                addDisabled ? colors.text.muted : accentColor
                            }
                            accessible={false}
                        />
                    )}
                    <Text
                        className="text-center font-semibold"
                        style={{
                            fontSize: 13,
                            lineHeight: 18,
                            color:
                                addDisabled && !picking
                                    ? colors.text.secondary
                                    : accentColor,
                        }}
                    >
                        {picking ? 'Opening files…' : addLabel}
                    </Text>
                </TouchableOpacity>
            ) : (
                <LabeledButton
                    size="compact"
                    layoutClassName="mt-3"
                    activeOpacity={0.75}
                    disabled={addDisabled}
                    accessibilityRole="button"
                    onPress={handlePickFiles}
                    className="border-dashed items-center justify-center"
                    style={{
                        borderColor: accentColor,
                        backgroundColor: accentBg,
                    }}
                >
                    <Ionicons
                        name="cloud-upload-outline"
                        size={23}
                        color={accentColor}
                    />
                    <ButtonLabel
                        className="mt-1.5"
                        style={{ color: accentColor }}
                    >
                        {addLabel}
                    </ButtonLabel>
                </LabeledButton>
            )}
        </View>
    );
}
