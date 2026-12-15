import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncidentUpdates } from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { HistoryEventItem } from '@/features/tickets/components/TicketHistoryItems';
import { useInfiniteQuery } from '@tanstack/react-query';
import { IncidentState, nextIncidentPage } from '@/features/incidents/components/IncidentControls';

export function IncidentTimeline({ id, visible }: { id: string; visible: boolean }) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const query = useInfiniteQuery({
        queryKey: incidentKeys.updates(scope, id),
        queryFn: ({ pageParam }) => getIncidentUpdates(id, pageParam),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    if (!visible) return null;
    const items = query.data?.pages.flatMap((page) => page.content) ?? [];
    return (
        <>
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
                empty={
                    query.isSuccess && !items.length
                        ? 'No updates yet'
                        : undefined
                }
            />
            {items.length ? (
                <SectionCard variant="elevated">
                    {items.map((item, index) => (
                        <HistoryEventItem
                            key={item.id}
                            spacingAfter={index < items.length - 1 ? 16 : undefined}
                            entry={{
                                id: item.id,
                                sequence: item.sequence,
                                type: item.kind,
                                visibility: item.visibility,
                                actorName: item.actor?.fullName,
                                occurredAt: item.occurredAt,
                                toStatus: item.toStatus,
                                note: item.message,
                            }}
                            detail={item.visibility === 'PUBLIC'
                                ? `${item.recipientCount} ${item.recipientCount === 1 ? 'recipient' : 'recipients'}`
                                : undefined}
                        />
                    ))}
                </SectionCard>
            ) : null}
            {query.hasNextPage ? (
                <ActionButton
                    size="standard"
                    label="Load more updates"
                    busy={query.isFetchingNextPage}
                    variant="secondary"
                    disabled={query.isFetching}
                    onPress={() => void query.fetchNextPage()}
                />
            ) : null}
        </>
    );
}
