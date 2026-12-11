import ActionButton, { IconButton } from '@/components/ui/ActionButton';
import FormSheet from '@/components/forms/FormSheet';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import type { AdminTicketAttachment } from '@/features/tickets/operator-ticket.types';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function attachmentSize(bytes: number) {
    if (!Number.isFinite(bytes) || bytes < 0) return 'Size unavailable';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function isImage(file: AdminTicketAttachment) {
    return file.contentType?.startsWith('image/') === true;
}
function fileType(file: AdminTicketAttachment) {
    return file.contentType === 'application/pdf'
        ? 'PDF'
        : isImage(file)
          ? 'Image'
          : 'File';
}

export function AttachmentRow({
    file,
    busy,
    canDelete,
    onOpen,
    onDelete,
}: {
    file: AdminTicketAttachment;
    busy: boolean;
    canDelete: boolean;
    onOpen: () => void;
    onDelete: () => void;
}) {
    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                borderWidth: 1,
                borderColor: colors.border.decorative,
                borderRadius: 12,
                paddingLeft: 10,
                paddingVertical: 4,
            }}
        >
            <View
                style={{
                    width: 28,
                    height: 32,
                    backgroundColor: colors.status.info,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Ionicons
                    name={
                        isImage(file)
                            ? 'image-outline'
                            : 'document-text-outline'
                    }
                    size={18}
                    color={colors.action.primary}
                    accessible={false}
                />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.primary, fontWeight: '600' },
                    ]}
                >
                    {file.originalFilename}
                </Text>
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    {fileType(file)} · {attachmentSize(file.sizeBytes)}
                </Text>
            </View>
            <View className="flex-row">
                <IconButton
                    colorStyle="ghost"
                    colorFamily="blue"
                    disabled={busy}
                    onPress={onOpen}
                    accessibilityRole="button"
                    accessibilityLabel={`View or download ${file.originalFilename}`}
                    style={{
                        width: 48,
                        minHeight: 48,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 0,
                        paddingVertical: 0,
                    }}
                    icon={(color) => <Ionicons name="eye-outline" size={20} color={color} accessible={false} />}
                />
                {canDelete ? (
                    <IconButton
                        colorStyle="ghost"
                        colorFamily="red"
                        disabled={busy}
                        onPress={onDelete}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${file.originalFilename}`}
                        style={{
                            width: 48,
                            minHeight: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 0,
                            paddingVertical: 0,
                        }}
                        icon={(color) => <Ionicons name="trash-outline" size={18} color={color} accessible={false} />}
                    />
                ) : null}
            </View>
        </View>
    );
}

export function AttachmentViewer({
    file,
    uri,
    busy,
    onClose,
    onDownload,
    onImageError,
}: {
    file: AdminTicketAttachment;
    uri: string;
    busy: boolean;
    onClose: () => void;
    onDownload: () => void;
    onImageError: () => void;
}) {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const showImage = isImage(file) && !failed;
    return (
        <Modal
            visible
            animationType="fade"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >
            <StatusBar barStyle="light-content" />
            <View
                accessibilityViewIsModal
                style={{
                    flex: 1,
                    backgroundColor: '#0F172A',
                    paddingTop: insets.top,
                    paddingBottom: insets.bottom,
                    paddingLeft: insets.left,
                    paddingRight: insets.right,
                }}
            >
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 8,
                    }}
                >
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Close attachment preview"
                        onPress={onClose}
                        style={{
                            width: 48,
                            height: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="close-outline"
                            size={24}
                            color="#FFFFFF"
                            accessible={false}
                        />
                    </TouchableOpacity>
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                { color: '#FFFFFF', fontWeight: '600' },
                            ]}
                        >
                            {file.originalFilename}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: '#CBD5E1' },
                            ]}
                        >
                            {fileType(file)} · {attachmentSize(file.sizeBytes)}
                        </Text>
                    </View>
                    <TouchableOpacity
                        disabled={busy}
                        onPress={onDownload}
                        accessibilityRole="button"
                        accessibilityLabel={`Download or open ${file.originalFilename}`}
                        accessibilityState={{ busy, disabled: busy }}
                        style={{
                            width: 48,
                            height: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        {busy ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Ionicons
                                name="download-outline"
                                size={22}
                                color="#FFFFFF"
                                accessible={false}
                            />
                        )}
                    </TouchableOpacity>
                </View>
                {showImage ? (
                    <View style={{ flex: 1 }}>
                        <Image
                            source={{ uri }}
                            resizeMode="contain"
                            accessibilityLabel={file.originalFilename}
                            style={{ flex: 1, width: '100%' }}
                            onLoadStart={() => setLoading(true)}
                            onLoadEnd={() => setLoading(false)}
                            onError={() => {
                                setFailed(true);
                                setLoading(false);
                                onImageError();
                            }}
                        />
                        {loading ? (
                            <View
                                pointerEvents="none"
                                style={{
                                    position: 'absolute',
                                    top: '50%',
                                    left: 0,
                                    right: 0,
                                    alignItems: 'center',
                                }}
                            >
                                <ActivityIndicator color="#FFFFFF" />
                            </View>
                        ) : null}
                    </View>
                ) : (
                    <View
                        style={{
                            flex: 1,
                            justifyContent: 'center',
                            padding: 16,
                        }}
                    >
                        <View
                            style={{
                                borderRadius: 16,
                                backgroundColor: colors.surface.default,
                                padding: 16,
                                gap: 12,
                            }}
                        >
                            <View
                                style={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: 12,
                                    backgroundColor: colors.status.info,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Ionicons
                                    name={
                                        failed
                                            ? 'image-outline'
                                            : 'document-text-outline'
                                    }
                                    size={28}
                                    color={colors.action.primary}
                                    accessible={false}
                                />
                            </View>
                            <Text
                                style={[
                                    DormlyTypography.body,
                                    {
                                        color: colors.text.primary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {failed
                                    ? 'Image preview unavailable'
                                    : fileType(file) === 'PDF'
                                      ? 'PDF document'
                                      : 'Attachment'}
                            </Text>
                            <Text
                                style={[
                                    DormlyTypography.supporting,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                {file.originalFilename}
                            </Text>
                            <Text
                                style={[
                                    DormlyTypography.caption,
                                    { color: colors.text.muted },
                                ]}
                            >
                                {failed
                                    ? 'You can still open or download the original file.'
                                    : 'Open or download this file to view it in a compatible app.'}
                            </Text>
                            <ActionButton
                                colorStyle="primary"
                                colorFamily="blue"
                                size="compact"
                                label="Open / download"
                                onPress={onDownload}
                                busy={busy}
                                textStyle={DormlyTypography.supporting}
                                style={{ minHeight: 48, paddingVertical: 8 }}
                                icon={(color) => (
                                    <Ionicons
                                        name="download-outline"
                                        size={18}
                                        color={color}
                                        accessible={false}
                                    />
                                )}
                            />
                            {failed ? (
                                <ActionButton
                                    size="standard"
                                    label="Retry image preview"
                                    colorStyle="outline"
                                    colorFamily="blue"
                                    onPress={() => {
                                        setFailed(false);
                                        setLoading(true);
                                    }}
                                    textStyle={DormlyTypography.supporting}
                                />
                            ) : null}
                        </View>
                    </View>
                )}
                <Text
                    style={[
                        DormlyTypography.caption,
                        {
                            color: '#CBD5E1',
                            paddingHorizontal: 16,
                            paddingVertical: 12,
                            textAlign: 'center',
                        },
                    ]}
                >
                    {fileType(file)} · {attachmentSize(file.sizeBytes)}
                </Text>
            </View>
        </Modal>
    );
}

export function AttachmentDeleteDialog({
    file,
    busy,
    onCancel,
    onConfirm,
}: {
    file: AdminTicketAttachment;
    busy: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    return (
        <FormSheet
            title="Delete attachment?"
            onClose={onCancel}
            busy={busy}
            titleStyle={{ ...DormlyTypography.body, fontWeight: '600' }}
            headerLeading={
                <Ionicons
                    name="trash-outline"
                    size={22}
                    color={colors.action.destructive}
                    accessible={false}
                />
            }
            footer={
                <View className="flex-row gap-dormly-8">
                    <ActionButton
                        size="form"
                        label="Cancel"
                        colorStyle="outline"
                        colorFamily="slate"
                        onPress={onCancel}
                        disabled={busy}
                        style={{ flex: 1, minHeight: 48, paddingVertical: 8 }}
                        textStyle={DormlyTypography.supporting}
                    />
                    <ActionButton
                        size="compact"
                        label="Delete"
                        colorStyle="primary"
                        colorFamily="red"
                        onPress={onConfirm}
                        busy={busy}
                        style={{ flex: 1, minHeight: 48, paddingVertical: 8 }}
                        textStyle={DormlyTypography.supporting}
                    />
                </View>
            }
        >
            <Text
                style={[
                    DormlyTypography.supporting,
                    { color: colors.text.primary, fontWeight: '600' },
                ]}
            >
                {file.originalFilename}
            </Text>
            <Text
                style={[
                    DormlyTypography.supporting,
                    { color: colors.text.secondary },
                ]}
            >
                This removes the attachment from the ticket.
            </Text>
        </FormSheet>
    );
}
