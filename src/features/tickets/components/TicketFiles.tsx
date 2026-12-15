import { LabeledButton } from '@/components/ui/ActionButton';
import { isAxiosError } from 'axios';
import {
    deleteTicketAttachment,
    getTicketAttachmentDataUrl,
    isTicketAttachmentUrl,
} from '@/features/tickets/ticket-attachment.api';
import type { AdminTicketAttachment } from '@/features/tickets/operator-ticket.types';
import { useState } from 'react';
import { Image, Modal, Platform, Text, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { toast } from 'sonner-native';
import {
    AttachmentRow,
    AttachmentViewer,
    AttachmentDeleteDialog,
} from './TicketAttachmentUi';

export default function TicketFiles({
    files,
    onChanged,
    canDelete = () => true,
    presentation = 'legacy',
    previewNonImages = presentation === 'compact',
}: {
    files: AdminTicketAttachment[];
    onChanged: (deletedId?: string) => void;
    canDelete?: (file: AdminTicketAttachment) => boolean;
    presentation?: 'legacy' | 'compact';
    previewNonImages?: boolean;
}) {
    const [preview, setPreview] = useState<string | null>(null);
    const [previewFile, setPreviewFile] =
        useState<AdminTicketAttachment | null>(null);
    const [deleting, setDeleting] = useState<AdminTicketAttachment | null>(
        null
    );
    const [busy, setBusy] = useState(false);
    const open = async (file: AdminTicketAttachment, download = false) => {
        if (!isTicketAttachmentUrl(file.url))
            return toast.error('File URL is unavailable');
        setBusy(true);
        try {
            const uri = await getTicketAttachmentDataUrl(file.url);
            if (
                !download &&
                (previewNonImages ||
                    file.contentType?.startsWith('image/'))
            ) {
                setPreviewFile(file);
                setPreview(uri);
            } else if (Platform.OS === 'web') {
                const link = document.createElement('a');
                link.href = uri;
                link.download = file.originalFilename;
                link.click();
            } else {
                if (
                    !FileSystem.cacheDirectory ||
                    !(await Sharing.isAvailableAsync())
                )
                    throw new Error();
                const path =
                    FileSystem.cacheDirectory +
                    'ticket-' +
                    file.id +
                    '-' +
                    file.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
                await FileSystem.writeAsStringAsync(
                    path,
                    uri.slice(uri.indexOf(',') + 1),
                    { encoding: FileSystem.EncodingType.Base64 }
                );
                await Sharing.shareAsync(path, {
                    mimeType: file.contentType || 'application/octet-stream',
                    UTI:
                        file.contentType === 'application/pdf'
                            ? 'com.adobe.pdf'
                            : undefined,
                });
            }
        } catch {
            toast.error('Could not open attachment');
        } finally {
            setBusy(false);
        }
    };
    const remove = async () => {
        if (!deleting || !canDelete(deleting)) return;
        setBusy(true);
        try {
            await deleteTicketAttachment(deleting.id);
            setDeleting(null);
            if (previewFile?.id === deleting.id) {
                setPreview(null);
                setPreviewFile(null);
            }
            onChanged(deleting.id);
            toast.success('Attachment deleted');
        } catch (error) {
            const conflict =
                isAxiosError(error) && error.response?.status === 409;
            toast.error(
                conflict
                    ? 'This file is locked as ticket evidence and cannot be deleted.'
                    : 'Could not delete attachment. Your access may have changed.'
            );
            setDeleting(null);
            onChanged();
        } finally {
            setBusy(false);
        }
    };
    if (presentation === 'compact')
        return (
            <View className="gap-2">
                {busy ? (
                    <Text className="text-slate-500 text-xs">
                        Processing attachment...
                    </Text>
                ) : null}
                {files.map((file) => (
                    <AttachmentRow
                        key={file.id}
                        file={file}
                        busy={busy}
                        canDelete={canDelete(file)}
                        onOpen={() => void open(file)}
                        onDelete={() => setDeleting(file)}
                    />
                ))}
                {files.length ? (
                    <Text className="text-slate-500 text-xs">
                        Resolution, rework and reopening evidence is protected
                        from deletion.
                    </Text>
                ) : null}
                {preview && previewFile ? (
                    <AttachmentViewer
                        file={previewFile}
                        uri={preview}
                        busy={busy}
                        onClose={() => {
                            setPreview(null);
                            setPreviewFile(null);
                        }}
                        onDownload={() => void open(previewFile, true)}
                        onImageError={() =>
                            toast.error('Could not display image')
                        }
                    />
                ) : null}
                {deleting ? (
                    <AttachmentDeleteDialog
                        file={deleting}
                        busy={busy}
                        onCancel={() => {
                            if (!busy) setDeleting(null);
                        }}
                        onConfirm={() => void remove()}
                    />
                ) : null}
            </View>
        );
    return (
        <View className="gap-2">
            {busy ? (
                <Text className="text-slate-500">Processing attachment...</Text>
            ) : null}
            {files.length > 0 && (
                <Text className="text-slate-500 text-xs">
                    Files used as resolution, rework or reopening evidence are
                    protected from deletion.
                </Text>
            )}
            {files.length > 0 && (
                <Text className="text-slate-500 text-xs">
                    Resolution, rework and reopening evidence is protected from
                    deletion.
                </Text>
            )}
            {files.map((file) => (
                <View
                    key={file.id}
                    className="border border-slate-200 rounded-xl p-3 gap-2"
                >
                    <Text className="text-slate-800 font-semibold">
                        {file.originalFilename}
                    </Text>
                    <Text className="text-slate-500 text-xs">
                        {(file.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                    </Text>
                    <View className="flex-row flex-wrap gap-x-6">
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="compact"
                            disabled={busy}
                            onPress={() => void open(file)}
                            accessibilityRole="button"
                            accessibilityLabel={`View or download ${file.originalFilename}`}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>View / download</> })}</>
                            )}
                        </LabeledButton>
                        {canDelete(file) ? (
                            <LabeledButton
                                colorStyle="saturated"
                                colorFamily="red"
                                size="compact"
                                disabled={busy}
                                onPress={() => setDeleting(file)}
                                accessibilityRole="button"
                                accessibilityLabel={`Delete ${file.originalFilename}`}
                            >
                                {({ label: renderLabel }) => (
                                    <>{renderLabel({ children: <>Delete</> })}</>
                                )}
                            </LabeledButton>
                        ) : null}
                    </View>
                </View>
            ))}
            <Modal
                visible={preview !== null}
                onRequestClose={() => setPreview(null)}
            >
                <View className="flex-1 bg-slate-950 p-5 pt-12">
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="slate"
                        size="form"
                        accessibilityRole="button"
                        onPress={() => setPreview(null)}
                    >
                        {({ label: renderLabel }) => (
                            <>
                                {renderLabel({
                                    className: 'mb-4',
                                    children: <>Close preview</>,
                                })}
                            </>
                        )}
                    </LabeledButton>
                    {previewFile ? (
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="compact"
                            disabled={busy}
                            onPress={() => void open(previewFile, true)}
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({
                                        className: 'mb-4',
                                        children: busy ? 'Opening...' : 'Download / open image',
                                    })}
                                </>
                            )}
                        </LabeledButton>
                    ) : null}
                    {preview ? (
                        <Image
                            source={{ uri: preview }}
                            resizeMode="contain"
                            className="flex-1 w-full"
                            onError={() => {
                                setPreview(null);
                                toast.error('Could not display image');
                            }}
                        />
                    ) : null}
                </View>
            </Modal>
            <Modal
                transparent
                visible={deleting !== null}
                onRequestClose={() => {
                    if (!busy) setDeleting(null);
                }}
            >
                <View className="flex-1 bg-black/40 justify-center p-6">
                    <View className="bg-white rounded-2xl p-5 gap-4">
                        <Text className="text-slate-800 font-bold">
                            Delete {deleting?.originalFilename}?
                        </Text>
                        <Text>
                            This removes the attachment from the ticket.
                        </Text>
                        <LabeledButton
                            colorStyle="primary"
                            colorFamily="red"
                            size="form"
                            disabled={busy}
                            onPress={() => void remove()}
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({
                                        children: busy ? 'Deleting...' : 'Confirm delete',
                                    })}
                                </>
                            )}
                        </LabeledButton>
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="slate"
                            size="form"
                            disabled={busy}
                            onPress={() => setDeleting(null)}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Cancel</> })}</>
                            )}
                        </LabeledButton>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
