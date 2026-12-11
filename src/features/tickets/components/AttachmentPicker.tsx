import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import { ticketFileTypes, ticketUploadError } from '@/features/tickets/student-tickets.utils';

interface AttachmentPickerProps {
    attachments: TicketAttachment[];
    accentColor: string;
    accentBg: string;
    onChange: (attachments: TicketAttachment[]) => void;
    disabled?: boolean;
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
    disabled = false,
}: AttachmentPickerProps) {
    const handlePickFiles = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                copyToCacheDirectory: true,
                multiple: true,
                type: ticketFileTypes,
            });

            if (result.canceled) return;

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
        }
    };

    return (
        <View>
            <Text className="text-[#1E293B] text-sm font-bold">
                Attachments
            </Text>
            <Text className="text-[#94A3B8] text-xs font-medium mt-1">
                PNG, JPEG, GIF, WebP or PDF. Up to 5 files, 10 MB each.
            </Text>

            {attachments.map((attachment) => (
                <View
                    key={attachment.id}
                    className="flex-row items-center rounded-2xl border border-slate-100 p-3 mt-3"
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
                        disabled={disabled}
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

            <LabeledButton size="compact" layoutClassName="mt-3"
                activeOpacity={0.75}
                disabled={disabled}
                accessibilityRole="button"
                onPress={handlePickFiles}
                className="border-dashed items-center justify-center"
                style={{ borderColor: accentColor, backgroundColor: accentBg }}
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
                    Add attachments ({attachments.length}/5)
                </ButtonLabel>
            </LabeledButton>
        </View>
    );
}
