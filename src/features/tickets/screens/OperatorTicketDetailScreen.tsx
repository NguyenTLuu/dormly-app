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

import { addAdminTicketComment, getAdminTicketDetail } from '@/features/tickets/operator-ticket.api';
import TicketFiles from '@/features/tickets/components/TicketFiles';
import * as DocumentPicker from 'expo-document-picker';
import AdminHeader from '@/components/layout/header/AdminHeader';
import TicketWorkEditor from '@/features/tickets/components/TicketWorkEditor';
import type { AdminTicketDetail, AdminTicketStatus } from '@/features/tickets/operator-ticket.types';
import { Ionicons } from '@expo/vector-icons';
import { DormlyShadow, DormlyColors, DormlyTypography } from '@/theme/theme';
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
            queryClient.invalidateQueries({ queryKey: ticketKeys.adminDetailResource(id) }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.adminLists }),
            queryClient.invalidateQueries({ queryKey: dashboardKeys.adminRoot }),
            queryClient.invalidateQueries({ queryKey: ticketKeys.managerLists }),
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
                    <TicketSummary ticket={item} />
                    {item.linkedIncident ? <LinkedIncidentButton item={item.linkedIncident} operator /> : null}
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

function TicketSummary({ ticket }: { ticket: AdminTicketDetail }) {
    return (
        <View
            className="bg-white rounded-2xl p-3 mb-4 shadow-dormly-card"
            style={{
                borderWidth: 1,
                borderColor: DormlyColors.status.info,
                boxShadow: DormlyShadow.listItem.boxShadow,
            }}
        >
            <View className="flex-row items-start gap-2">
                <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">
                    <Ionicons
                        name="ticket-outline"
                        size={24}
                        accessible={false}
                        color="#2563EB"
                    />
                </View>
                <View className="flex-1 min-w-0">
                    <Text className="text-blue-600 font-bold text-sm">
                        {ticket.code}
                    </Text>
                    <Text className="text-[#1E293B] text-base font-bold mt-1">
                        {ticket.title}
                    </Text>
                </View>
                <StatusChip status={ticket.status} />
            </View>
            <View className="flex-row flex-wrap mt-3">
                <Meta
                    icon="person-outline"
                    position={0}
                    label="Reported by"
                    value={ticket.reporterName || 'Unknown'}
                />
                <Meta
                    icon="business-outline"
                    position={1}
                    label="Location"
                    value={ticket.buildingNodeName || 'Not assigned'}
                />
                <Meta
                    icon="calendar-outline"
                    position={2}
                    label="Created"
                    value={
                        ticket.createdAt
                            ? formatDateTime(ticket.createdAt)
                            : 'Unknown'
                    }
                />
                <Meta
                    icon="alarm-outline"
                    position={3}
                    label="Resolution due"
                    value={
                        ticket.resolutionDueAt
                            ? formatDateTime(ticket.resolutionDueAt)
                            : ticket.dueDate
                              ? ticket.dueDate + ' (legacy)'
                              : 'Not set'
                    }
                />
            </View>
        </View>
    );
}

function Meta({
    icon,
    label,
    value,
    position,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    position: number;
}) {
    return (
        <View
            style={{
                width: '50%',
                paddingVertical: 10,
                paddingHorizontal: 8,
                borderRightWidth: position % 2 === 0 ? 1 : 0,
                borderBottomWidth: position < 2 ? 1 : 0,
                borderColor: DormlyColors.border.decorative,
            }}
        >
            <View className="flex-row items-center gap-dormly-4">
                <Ionicons
                    name={icon}
                    size={18}
                    color={DormlyColors.action.primary}
                    accessible={false}
                />
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: DormlyColors.text.secondary, flexShrink: 1 },
                    ]}
                >
                    {label}
                </Text>
            </View>
            <Text
                style={[
                    DormlyTypography.supporting,
                    {
                        color: DormlyColors.text.primary,
                        fontWeight: '600',
                        marginTop: 4,
                    },
                ]}
            >
                {value}
            </Text>
        </View>
    );
}

function StatusChip({ status }: { status: AdminTicketStatus }) {
    const color =
        status === 'OPEN'
            ? 'text-blue-600 bg-blue-100'
            : status === 'IN_PROGRESS'
              ? 'text-orange-600 bg-orange-50'
              : status === 'RESOLVED'
                ? 'text-emerald-600 bg-emerald-50'
                : status === 'REJECTED'
                  ? 'text-red-600 bg-red-50'
                  : 'text-purple-600 bg-purple-50';
    const pieces = color.split(' ');
    return (
        <View className={`px-2.5 py-1.5 rounded-full ${pieces[1]}`}>
            <Text className={`text-[10px] font-bold ${pieces[0]}`}>
                {status.replace('_', ' ')}
            </Text>
        </View>
    );
}

function formatDateTime(value: string) {
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(value));
}
