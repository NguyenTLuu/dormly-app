import { ticketKeys } from '@/features/tickets/tickets.keys';
import { DormlyColors as colors } from '@/theme/theme';
import { LabeledButton } from '@/components/ui/ActionButton';
import { allowsTicket } from '@/features/tickets/ticket-workflow.utils';
import { addMyTicketComment } from '@/features/tickets/ticket.api';
import { useAuth } from '@/providers/AuthProvider';
import TicketFiles from '@/features/tickets/components/TicketFiles';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import AttachmentPicker from '@/features/tickets/components/AttachmentPicker';
import { useRefreshTicketQueries } from '@/features/tickets/hooks/useMyTickets';
import type {
    TicketAttachment,
    TicketDetail,
} from '@/features/tickets/ticket.types';
import {
    ownsTicketFile,
    ticketTime,
    ticketUploadError,
} from '@/features/tickets/student-tickets.utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { toast } from 'sonner-native';

export function ticketRequestMessage(error: unknown) {
    if (isAxiosError<{ message?: string }>(error))
        return error.response?.data?.message || 'Please try again.';
    return error instanceof Error ? error.message : 'Please try again.';
}

export default function TicketConversation({
    ticket,
    onFileDeleted,
}: {
    ticket: TicketDetail;
    onFileDeleted: (id?: string) => void;
}) {
    const { session } = useAuth();
    const client = useQueryClient();
    const refresh = useRefreshTicketQueries();
    const [body, setBody] = useState('');
    const [files, setFiles] = useState<TicketAttachment[]>([]);
    const [pickingFiles, setPickingFiles] = useState(false);
    const comment = useMutation({
        mutationFn: () => addMyTicketComment(ticket.id, body, files),
        onSuccess: (saved) => {
            client.setQueryData<TicketDetail>(
                ticketKeys.studentDetail(session?.userId, ticket.id),
                (current) =>
                    current
                        ? {
                              ...current,
                              comments: [
                                  ...(current.comments ?? []).filter(
                                      (item) => item.id !== saved.id
                                  ),
                                  saved,
                              ],
                          }
                        : current
            );
            setBody('');
            setFiles([]);
            refresh();
            toast.success('Message sent');
        },
        onError: (error) => {
            toast.error('Could not send message', {
                description: ticketRequestMessage(error),
            });
            refresh();
        },
    });
    const send = () => {
        if (comment.isPending || pickingFiles) return;
        if (!allowsTicket(ticket, 'COMMENT')) {
            toast.error('This ticket no longer accepts messages.');
            return;
        }
        if (!body.trim()) {
            toast.error('Write a message before sending.');
            return;
        }
        const error = ticketUploadError(files);
        if (error) {
            toast.error(error);
            return;
        }
        comment.mutate();
    };
    const comments = [...(ticket.comments ?? [])]
        .filter((item) => !item.internal)
        .sort(
            (a, b) =>
                Date.parse(a.createdAt ?? '') - Date.parse(b.createdAt ?? '')
        );
    return (
        <View className="gap-3">
            {comments.length === 0 ? (
                <Text className="text-[13px] leading-[18px] text-dormly-text-secondary py-2">
                    No messages yet. Send a message below if you have more
                    details.
                </Text>
            ) : null}
            {comments.map((item) => (
                <View
                    key={item.id}
                    className={`rounded-dormly-control p-dormly-12 gap-dormly-8 ${item.authorId === session?.userId ? 'bg-blue-50' : 'bg-white border border-slate-200'}`}
                >
                    <View className="gap-1">
                        <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">
                            {item.authorId === session?.userId
                                ? 'You'
                                : item.authorName || 'Dormitory management'}
                        </Text>
                        <Text className="text-[12px] leading-[16px] text-dormly-text-muted">
                            {ticketTime(item.createdAt)}
                        </Text>
                    </View>
                    <Text selectable className="text-[13px] leading-[18px] text-dormly-text-secondary">
                        {item.body}
                    </Text>
                    <TicketFiles
                        files={item.attachments ?? []}
                        presentation="compact"
                        previewNonImages={false}
                        canDelete={(file) =>
                            ownsTicketFile(file, session?.userId)
                        }
                        onChanged={onFileDeleted}
                    />
                </View>
            ))}
            <View className="border border-dormly-border-decorative rounded-dormly-control p-dormly-12 gap-dormly-8">
                <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">
                    Message management
                </Text>
                {!allowsTicket(ticket, 'COMMENT') ? (
                    <FeatureInfo>
                        This ticket is {ticket.status.toLowerCase()}. New
                        messages are disabled. You can still read the
                        conversation and manage your own files.
                    </FeatureInfo>
                ) : (
                    <FeatureInfo>
                        Messages and attachments are visible to dormitory
                        management. A message is required when sending files.
                    </FeatureInfo>
                )}
                <TextInput
                    accessibilityLabel="Message to dormitory management"
                    value={body}
                    onChangeText={setBody}
                    editable={
                        !comment.isPending && allowsTicket(ticket, 'COMMENT')
                    }
                    multiline
                    textAlignVertical="top"
                    placeholder="Add details or ask about your ticket..."
                    placeholderTextColor="#64748B"
                    className="min-h-28 bg-slate-50 border border-slate-200 px-3 text-slate-800 dormly-input-text rounded-dormly-input"
                />
                {allowsTicket(ticket, 'COMMENT') || files.length > 0 ? (
                    <AttachmentPicker
                        attachments={files}
                        onChange={setFiles}
                        presentation="issue"
                        onPickingChange={setPickingFiles}
                        accentColor={colors.action.primary}
                        accentBg={colors.status.info}
                        disabled={
                            comment.isPending ||
                            !allowsTicket(ticket, 'COMMENT')
                        }
                    />
                ) : null}
                <LabeledButton
                    colorStyle="primary"
                    colorFamily="blue"
                    size="form"
                    accessibilityRole="button"
                    disabled={
                        comment.isPending ||
                        pickingFiles ||
                        !allowsTicket(ticket, 'COMMENT') ||
                        !body.trim()
                    }
                    onPress={send}
                    className="items-center"
                >
                    {({ label: renderLabel }) => (
                        <>
                            {renderLabel({
                                children: comment.isPending
                                    ? 'Sending...'
                                    : 'Send message',
                            })}
                        </>
                    )}
                </LabeledButton>
            </View>
        </View>
    );
}
