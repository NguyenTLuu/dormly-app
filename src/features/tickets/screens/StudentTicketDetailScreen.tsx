import { ticketKeys } from '@/features/tickets/tickets.keys';
import LinkedIncidentButton from '@/features/incidents/components/LinkedIncidentButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import TicketWorkflowPanel from '@/features/tickets/components/TicketWorkflowPanel';
import TicketHistory from '@/features/tickets/components/TicketHistory';

import { getMyTicket } from '@/features/tickets/ticket.api';
import { useAuth } from '@/providers/AuthProvider';
import TicketFiles from '@/features/tickets/components/TicketFiles';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';
import { useRefreshTicketQueries } from '@/features/tickets/hooks/useMyTickets';
import type { TicketDetail } from '@/features/tickets/ticket.types';
import {
    ownsTicketFile,
    ticketLabel,
    ticketTime,
} from '@/features/tickets/student-tickets.utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
    useFocusEffect,
    useIsFocused,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { useCallback } from 'react';
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import TicketBadge from '@/features/tickets/components/TicketBadge';
import TicketConversation from '@/features/tickets/components/TicketConversation';
import TicketFeedback from '@/features/tickets/components/TicketFeedback';

export default function StudentTicketDetailScreen() {
    const router = useRouter();
    const { id: param } = useLocalSearchParams<{ id: string | string[] }>();
    const id = Array.isArray(param) ? param[0] : param;
    const { session } = useAuth();
    const focused = useIsFocused();
    const client = useQueryClient();
    const refresh = useRefreshTicketQueries();
    const paddingBottom = 40;
    const query = useQuery({
        queryKey: ticketKeys.studentDetail(session?.userId, id),
        queryFn: () => getMyTicket(id),
        enabled: Boolean(id && session?.userId) && focused,
        refetchInterval: focused ? 30000 : false,
        retry: (count, error) =>
            !(
                isAxiosError(error) &&
                [403, 404].includes(error.response?.status ?? 0)
            ) && count < 2,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (id && session?.userId) void refetch();
        }, [id, session?.userId, refetch])
    );
    const ticket = query.data;
    const status = isAxiosError(query.error)
        ? query.error.response?.status
        : undefined;
    const inaccessible =
        status === 403 ||
        status === 404 ||
        Boolean(ticket && ticket.reporterId !== session?.userId);
    const removed = (deletedId?: string) => {
        if (deletedId)
            client.setQueryData<TicketDetail>(
                ticketKeys.studentDetail(session?.userId, id),
                (current) =>
                    current
                        ? {
                              ...current,
                              attachments: (current.attachments ?? []).filter(
                                  (file) => file.id !== deletedId
                              ),
                              comments: (current.comments ?? []).map(
                                  (comment) => ({
                                      ...comment,
                                      attachments: (
                                          comment.attachments ?? []
                                      ).filter((file) => file.id !== deletedId),
                                  })
                              ),
                          }
                        : current
            );
        refresh();
    };
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title="Ticket details"
                        subtitle={
                            ticket?.code || 'Your request and conversation'
                        }
                        color="#2563EB"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace(
                                      '/student/requests/tickets'
                                  )
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom,
                        gap: 20,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={query.isRefetching}
                            onRefresh={() => void refetch()}
                            tintColor="#2563EB"
                        />
                    }
                >
                    {query.isLoading ? (
                        <TicketFeedback loading title="Loading ticket..." />
                    ) : null}
                    {inaccessible || !id ? (
                        <TicketFeedback
                            title="Ticket unavailable"
                            message="This ticket was removed or is not available to your account. Go back to My tickets to choose another request."
                        />
                    ) : query.isError ? (
                        <TicketFeedback
                            title="Could not refresh ticket"
                            message="Check your connection and try again."
                            onRetry={() => void refetch()}
                        />
                    ) : null}
                    {ticket?.linkedIncident && !inaccessible ? <LinkedIncidentButton item={ticket.linkedIncident} /> : null}
                    {ticket && !inaccessible ? (
                        <>
                            <View className="bg-white rounded-2xl p-4 border border-slate-200 gap-3">
                                <Text className="text-slate-800 text-xl font-bold">
                                    {ticket.title}
                                </Text>
                                <View className="flex-row flex-wrap gap-2">
                                    <TicketBadge value={ticket.status} />
                                    <TicketBadge value={ticket.priority} />
                                </View>
                                <Text className="text-slate-600">
                                    {ticketLabel(ticket.category)} ·{' '}
                                    {ticket.buildingNodeName ||
                                        'Location not specified'}
                                </Text>
                                <Text className="text-slate-500 text-xs">
                                    Created: {ticketTime(ticket.createdAt)}
                                </Text>
                                <Text className="text-slate-600 text-sm">
                                    Resolution due:{' '}
                                    {ticket.resolutionDueAt
                                        ? ticketTime(ticket.resolutionDueAt)
                                        : ticket.dueDate
                                          ? ticket.dueDate + ' (legacy)'
                                          : 'Not set'}
                                </Text>
                                <Text className="text-slate-600 text-sm">
                                    Assigned to:{' '}
                                    {ticket.assignees
                                        ?.map((person) => person.fullName)
                                        .join(', ') || 'Awaiting assignment'}
                                </Text>
                                <Text className="text-slate-800 font-bold mt-1">
                                    Description
                                </Text>
                                <Text
                                    selectable
                                    className="text-slate-700 leading-6"
                                >
                                    {ticket.description}
                                </Text>
                                {ticket.resolutionNote ? (
                                    <FeatureInfo title="Management response">
                                        {ticket.resolutionNote}
                                    </FeatureInfo>
                                ) : null}
                                {ticket.resolvedAt ? (
                                    <Text className="text-slate-600 text-xs">
                                        Resolved:{' '}
                                        {ticketTime(ticket.resolvedAt)}
                                    </Text>
                                ) : null}
                                {ticket.closedAt ? (
                                    <Text className="text-slate-600 text-xs">
                                        Closed: {ticketTime(ticket.closedAt)}
                                    </Text>
                                ) : null}
                            </View>
                            <View className="gap-3">
                                <Text className="text-slate-800 text-lg font-bold">
                                    Ticket attachments (
                                    {ticket.attachments?.length ?? 0})
                                </Text>
                                <FeatureInfo>
                                    View or download ticket files. Only files
                                    you uploaded have a Delete action. PDFs open
                                    through your device’s file viewer or share
                                    menu.
                                </FeatureInfo>
                                <TicketFiles
                                    files={ticket.attachments ?? []}
                                    onChanged={removed}
                                    canDelete={(file) =>
                                        ownsTicketFile(file, session?.userId)
                                    }
                                />
                                {!ticket.attachments?.length ? (
                                    <Text className="text-slate-600">
                                        No attachments on this ticket.
                                    </Text>
                                ) : null}
                            </View>
                            <TicketWorkflowPanel
                                ticket={ticket}
                                reporter
                                onChanged={async () => {
                                    refresh();
                                    await refetch();
                                }}
                            />
                            <TicketHistory id={ticket.id} reporter />
                            <TicketConversation
                                key={ticket.id}
                                ticket={ticket}
                                onFileDeleted={removed}
                            />
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() => void refetch()}
                                className="py-3 items-center"
                            >
                                <Text className="text-blue-700 font-bold">
                                    Refresh conversation
                                </Text>
                            </TouchableOpacity>
                        </>
                    ) : null}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
