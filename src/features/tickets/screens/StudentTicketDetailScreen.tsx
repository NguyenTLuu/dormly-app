import ActionButton from '@/components/ui/ActionButton';
import {
    DetailAccordion,
    DetailTextBlock,
} from '@/features/tickets/components/TicketDetailSections';
import TicketDetailSummary from '@/features/tickets/components/TicketDetailSummary';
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
import { ownsTicketFile } from '@/features/tickets/student-tickets.utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
    useFocusEffect,
    useIsFocused,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { useCallback } from 'react';
import { RefreshControl, Text, View } from 'react-native';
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
                                : router.replace('/student/requests/tickets')
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom,
                        gap: 8,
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
                    {ticket && !inaccessible ? (
                        <>
                            <TicketDetailSummary ticket={ticket} student />
                            {ticket.linkedIncident ? (
                                <LinkedIncidentButton
                                    item={ticket.linkedIncident}
                                />
                            ) : null}
                            <DetailTextBlock
                                title="Description"
                                highlightIcon
                                icon="document-text-outline"
                                text={
                                    ticket.description ||
                                    'No description provided.'
                                }
                            />
                            {ticket.resolutionNote ? (
                                <DetailTextBlock
                                    title="Management response"
                                    highlightIcon
                                    icon="chatbubble-ellipses-outline"
                                    text={ticket.resolutionNote}
                                />
                            ) : null}
                            <TicketWorkflowPanel
                                ticket={ticket}
                                reporter
                                presentation="student"
                                onChanged={async () => {
                                    refresh();
                                    await refetch();
                                }}
                            />
                            <DetailAccordion
                                key={`attachments-${ticket.id}`}
                                title={`Ticket attachments (${ticket.attachments?.length ?? 0})`}
                                icon="attach-outline"
                            >
                                <FeatureInfo>
                                    View or download ticket files. Only files
                                    you uploaded have a Delete action. PDFs open
                                    through your device’s file viewer or share
                                    menu.
                                </FeatureInfo>
                                <TicketFiles
                                    files={ticket.attachments ?? []}
                                    presentation="compact"
                                    previewNonImages={false}
                                    onChanged={removed}
                                    canDelete={(file) =>
                                        ownsTicketFile(file, session?.userId)
                                    }
                                />
                                {!ticket.attachments?.length ? (
                                    <Text
                                        className="text-dormly-text-secondary"
                                        style={{ fontSize: 13, lineHeight: 18 }}
                                    >
                                        No attachments on this ticket.
                                    </Text>
                                ) : null}
                            </DetailAccordion>
                            <DetailAccordion
                                key={`conversation-${ticket.id}`}
                                title={`Conversation (${ticket.comments?.filter((comment) => !comment.internal).length ?? 0})`}
                                icon="chatbubble-ellipses-outline"
                            >
                                <TicketConversation
                                    ticket={ticket}
                                    onFileDeleted={removed}
                                />
                                <ActionButton
                                    label="Refresh conversation"
                                    colorStyle="ghost"
                                    colorFamily="blue"
                                    size="compact"
                                    onPress={() => void refetch()}
                                />
                            </DetailAccordion>
                            <TicketHistory
                                key={ticket.id}
                                id={ticket.id}
                                reporter
                                presentation="compact"
                            />
                        </>
                    ) : null}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
