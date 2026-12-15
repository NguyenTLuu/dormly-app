import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { notificationKeys } from '@/features/notifications/notifications.keys';
import { reportKeys } from '@/features/reports/reports.keys';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import LinkedIncidentButton from '@/features/incidents/components/LinkedIncidentButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { allowsTicket } from '@/features/tickets/ticket-workflow.utils';
import TicketHistory from '@/features/tickets/components/TicketHistory';
import {
    DetailAccordion,
    DetailTextBlock,
} from '@/features/tickets/components/TicketDetailSections';
import TicketCommentThread from '@/features/tickets/components/TicketCommentThread';

import {
    addAdminTicketComment,
    getAdminTicketDetail,
} from '@/features/tickets/operator-ticket.api';
import TicketFiles from '@/features/tickets/components/TicketFiles';
import * as DocumentPicker from 'expo-document-picker';
import AdminHeader from '@/components/layout/header/AdminHeader';
import TicketWorkEditor from '@/features/tickets/components/TicketWorkEditor';
import TicketDetailSummary from '@/features/tickets/components/TicketDetailSummary';
import { DormlyColors, DormlyTypography } from '@/theme/theme';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';
import { toast } from 'sonner-native';

export default function AdminTicketDetailScreen() {
    const scope = queryScope(useAuth().session);
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const paddingBottom = 32;
    const queryClient = useQueryClient();
    const [comment, setComment] = useState('');
    const [internal, setInternal] = useState(true);
    const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>(
        []
    );
    const pickFiles = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                multiple: true,
                copyToCacheDirectory: true,
                type: [
                    'image/png',
                    'image/jpeg',
                    'image/gif',
                    'image/webp',
                    'application/pdf',
                ],
            });
            if (result.canceled) return;
            if (
                files.length + result.assets.length > 5 ||
                result.assets.some(
                    (file) => !file.size || file.size > 10 * 1024 * 1024
                )
            )
                return toast.error('Maximum 5 files, 10 MB per file');
            setFiles((current) => [...current, ...result.assets]);
        } catch {
            toast.error('Could not select files');
        }
    };
    const ticket = useQuery({
        queryKey: ticketKeys.adminDetail(id, scope),
        queryFn: () => getAdminTicketDetail(id),
        enabled: Boolean(id),
    });
    const refresh = () => {
        return Promise.all([
            queryClient.invalidateQueries({
                queryKey: ticketKeys.adminDetailResource(id),
            }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.adminLists }),
            queryClient.invalidateQueries({
                queryKey: dashboardKeys.adminRoot,
            }),
            queryClient.invalidateQueries({
                queryKey: ticketKeys.managerLists,
            }),
            queryClient.invalidateQueries({
                queryKey: reportKeys.operationalRoot,
            }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.historyRoot }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.metricsRoot }),
            queryClient.invalidateQueries({
                queryKey: ticketKeys.metricRecordsRoot,
            }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.reopensRoot }),
            queryClient.invalidateQueries({
                queryKey: notificationKeys.personalHistoryRoot,
            }),
        ]);
    };
    const commentMutation = useMutation({
        mutationFn: () => {
            if (!ticket.data || !allowsTicket(ticket.data, 'COMMENT'))
                throw new Error('Comments are unavailable.');
            return addAdminTicketComment(id, comment.trim(), internal, files);
        },
        onSuccess: () => {
            setComment('');
            setFiles([]);
            toast.success('Comment added');
            refresh();
        },
        onError: () => {
            toast.error('Could not add comment. Refreshing ticket.');
            void refresh();
        },
    });

    if (ticket.isLoading) {
        return (
            <View className="flex-1 bg-[#F4FAFD] items-center justify-center">
                <ActivityIndicator color="#2563EB" />
            </View>
        );
    }
    if (ticket.isError || !ticket.data) {
        return (
            <ScrollHeaderScope>
                <View className="flex-1 bg-[#F4FAFD]">
                    <HeaderChrome>
                        <AdminHeader
                            title="Ticket Detail"
                            subtitle="Unable to load ticket"
                            onBack={() => router.back()}
                        />
                    </HeaderChrome>
                    <View className="m-4 bg-red-50 border border-red-200 rounded-2xl p-5">
                        <Text className="text-red-700 font-bold">
                            Could not load this ticket.
                        </Text>
                    </View>
                </View>
            </ScrollHeaderScope>
        );
    }
    const item = ticket.data;
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        title="Ticket Detail"
                        subtitle={`${item.category} · ${item.code}`}
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={ticket.isRefetching}
                            onRefresh={() => void ticket.refetch()}
                            tintColor="#2563EB"
                            colors={['#2563EB']}
                        />
                    }
                >
                    <TicketDetailSummary ticket={item} />
                    {item.linkedIncident ? (
                        <LinkedIncidentButton
                            item={item.linkedIncident}
                            operator
                        />
                    ) : null}
                    <DetailTextBlock
                        title="Description"
                        highlightIcon
                        icon="document-text-outline"
                        text={item.description || 'No description provided.'}
                    />
                    <TicketWorkEditor ticket={item} onSaved={refresh} />
                    <DetailAccordion
                        title={`Attachments (${item.attachments?.length ?? 0})`}
                        icon="attach-outline"
                    >
                        {item.attachments?.length ? (
                            <TicketFiles
                                files={item.attachments}
                                presentation="compact"
                                onChanged={refresh}
                            />
                        ) : (
                            <Text
                                style={[
                                    DormlyTypography.supporting,
                                    { color: DormlyColors.text.muted },
                                ]}
                            >
                                No attachments.
                            </Text>
                        )}
                    </DetailAccordion>
                    <DetailAccordion
                        title={`Comments (${item.comments?.length ?? 0})`}
                        icon="chatbubble-ellipses-outline"
                    >
                        <TicketCommentThread
                            comments={item.comments ?? []}
                            onChanged={refresh}
                            value={comment}
                            onChange={setComment}
                            internal={internal}
                            onInternalChange={setInternal}
                            files={files}
                            onPickFiles={() => void pickFiles()}
                            onRemoveFile={(index) =>
                                setFiles((current) =>
                                    current.filter(
                                        (_, position) => position !== index
                                    )
                                )
                            }
                            onSubmit={() => commentMutation.mutate()}
                            canComment={allowsTicket(item, 'COMMENT')}
                            pending={commentMutation.isPending}
                        />
                    </DetailAccordion>
                    <TicketHistory id={item.id} presentation="compact" />
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
