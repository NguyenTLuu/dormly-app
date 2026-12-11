import ActionButton from '@/components/ui/ActionButton';
import FormField from '@/components/forms/FormField';
import TicketFiles from '@/features/tickets/components/TicketFiles';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import type { AdminTicketComment } from '@/features/tickets/operator-ticket.types';
import { ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return parts.length
        ? (
              Array.from(parts[0])[0] +
              (parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : '')
          ).toUpperCase()
        : '?';
}

/** The route retains draft, upload constraints, permission checks and mutation ownership. */
export default function TicketCommentThread({
    comments,
    onChanged,
    value,
    onChange,
    internal,
    onInternalChange,
    files,
    onPickFiles,
    onRemoveFile,
    onSubmit,
    canComment,
    pending,
}: {
    comments: AdminTicketComment[];
    onChanged: () => void;
    value: string;
    onChange: (value: string) => void;
    internal: boolean;
    onInternalChange: (value: boolean) => void;
    files: DocumentPickerAsset[];
    onPickFiles: () => void;
    onRemoveFile: (index: number) => void;
    onSubmit: () => void;
    canComment: boolean;
    pending: boolean;
}) {
    return (
        <View className="gap-dormly-12">
            {comments.length ? (
                comments.map((entry) => (
                    <View
                        key={entry.id}
                        style={{
                            gap: 8,
                            paddingBottom: 12,
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border.decorative,
                        }}
                    >
                        <View className="flex-row items-start gap-dormly-8">
                            <View
                                style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 14,
                                    backgroundColor:
                                        colors.selection.background,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Text
                                    style={[
                                        DormlyTypography.caption,
                                        {
                                            color: colors.selection.foreground,
                                            fontWeight: '600',
                                        },
                                    ]}
                                >
                                    {initials(entry.authorName || '')}
                                </Text>
                            </View>
                            <View className="min-w-0 flex-1 gap-dormly-4">
                                <View className="flex-row flex-wrap items-center gap-dormly-8">
                                    <Text
                                        style={[
                                            DormlyTypography.supporting,
                                            {
                                                color: colors.text.primary,
                                                fontWeight: '600',
                                                flexShrink: 1,
                                            },
                                        ]}
                                    >
                                        {entry.authorName || 'Unknown author'}
                                    </Text>
                                    <View
                                        style={{
                                            borderRadius: 8,
                                            paddingHorizontal: 6,
                                            paddingVertical: 2,
                                            backgroundColor: entry.internal
                                                ? colors.status.info
                                                : '#FAF5FF',
                                        }}
                                    >
                                        <Text
                                            style={[
                                                DormlyTypography.caption,
                                                {
                                                    color: entry.internal
                                                        ? colors.selection
                                                              .foreground
                                                        : '#6B21A8',
                                                },
                                            ]}
                                        >
                                            {entry.internal
                                                ? 'Internal'
                                                : 'Student-visible'}
                                        </Text>
                                    </View>
                                </View>
                                <Text
                                    style={[
                                        DormlyTypography.caption,
                                        { color: colors.text.muted },
                                    ]}
                                >
                                    {entry.createdAt
                                        ? ticketTime(entry.createdAt)
                                        : 'Just now'}
                                </Text>
                            </View>
                        </View>
                        <View
                            style={{
                                paddingLeft: 36,
                            }}
                        >
                            <Text
                                selectable
                                style={[
                                    DormlyTypography.supporting,
                                    { color: colors.text.primary },
                                ]}
                            >
                                {entry.body}
                            </Text>
                        </View>
                        {entry.attachments?.length ? (
                            <TicketFiles
                                files={entry.attachments}
                                presentation="compact"
                                onChanged={onChanged}
                            />
                        ) : null}
                    </View>
                ))
            ) : (
                <Text
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.muted },
                    ]}
                >
                    No comments yet.
                </Text>
            )}
            {canComment ? (
                <View className="gap-dormly-8">
                    <FormField
                        label="Add a comment"
                        placeholder="Write your comment..."
                        value={value}
                        onChangeText={onChange}
                        editable={!pending}
                        multiline
                        focusAppearance="border"
                        style={{
                            ...DormlyTypography.supporting,
                            minHeight: 72,
                        }}
                    />
                    {files.map((file, index) => (
                        <View
                            key={file.uri + index}
                            className="flex-row items-center gap-dormly-8"
                            style={{
                                backgroundColor: colors.status.info,
                                borderRadius: 12,
                                paddingLeft: 10,
                            }}
                        >
                            <Ionicons
                                name="document-attach-outline"
                                size={18}
                                color={colors.action.primary}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    DormlyTypography.caption,
                                    {
                                        flex: 1,
                                        minWidth: 0,
                                        color: colors.text.secondary,
                                    },
                                ]}
                            >
                                {file.name}
                            </Text>
                            <TouchableOpacity
                                disabled={pending}
                                accessibilityRole="button"
                                accessibilityLabel={`Remove ${file.name}`}
                                onPress={() => onRemoveFile(index)}
                                style={{
                                    minWidth: 48,
                                    minHeight: 48,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Ionicons
                                    name="close-outline"
                                    size={20}
                                    color={colors.text.secondary}
                                    accessible={false}
                                />
                            </TouchableOpacity>
                        </View>
                    ))}
                    <View
                        style={{
                            minHeight: 48,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                        }}
                    >
                        <Ionicons
                            name={
                                internal
                                    ? 'lock-closed-outline'
                                    : 'person-outline'
                            }
                            size={18}
                            color={
                                internal
                                    ? colors.selection.foreground
                                    : '#6B21A8'
                            }
                            accessible={false}
                        />
                        <View className="min-w-0 flex-1">
                            <Text
                                style={[
                                    DormlyTypography.supporting,
                                    {
                                        color: colors.text.primary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {internal
                                    ? 'Internal comment'
                                    : 'Student-visible'}
                            </Text>
                            <Text
                                style={[
                                    DormlyTypography.caption,
                                    { color: colors.text.muted },
                                ]}
                            >
                                {internal
                                    ? 'Only staff and managers can read this.'
                                    : 'The resident can read this comment.'}
                            </Text>
                        </View>
                        <Switch
                            value={internal}
                            onValueChange={onInternalChange}
                            disabled={pending}
                            accessibilityRole="switch"
                            accessibilityLabel="Internal comment"
                            accessibilityState={{
                                checked: internal,
                                disabled: pending,
                            }}
                            trackColor={{
                                false: '#E9D5FF',
                                true: colors.selection.background,
                            }}
                            thumbColor={
                                internal ? colors.action.primary : '#7E22CE'
                            }
                            ios_backgroundColor="#E9D5FF"
                        />
                    </View>
                    <View className="flex-row items-center gap-dormly-8">
                        <TouchableOpacity
                            disabled={pending}
                            accessibilityRole="button"
                            accessibilityLabel="Attach images or PDF (maximum 5)"
                            onPress={onPickFiles}
                            style={{
                                minHeight: 48,
                                minWidth: 48,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Ionicons
                                name="attach-outline"
                                size={22}
                                color={colors.action.primary}
                                accessible={false}
                            />
                        </TouchableOpacity>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { flex: 1, color: colors.text.muted },
                            ]}
                        >
                            Images / PDF · max 5
                        </Text>
                        <ActionButton
                            size="standard"
                            label="Send"
                            onPress={onSubmit}
                            disabled={!value.trim() || pending}
                            busy={pending}
                            style={{
                                minHeight: 48,
                                paddingVertical: 8,
                                paddingHorizontal: 12,
                            }}
                            textStyle={{
                                ...DormlyTypography.supporting,
                                fontWeight: '600',
                            }}
                            icon={(color) => (
                                <Ionicons
                                    name="send-outline"
                                    size={18}
                                    color={color}
                                    accessible={false}
                                />
                            )}
                        />
                    </View>
                </View>
            ) : null}
        </View>
    );
}
