import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncidentDeliveries, getIncidentLinks, getIncidentUpdates } from '@/features/incidents/incident.api';
import { getAdminTickets } from '@/features/tickets/operator-ticket.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import {
    ManagementChoice,
    ManagementInput,
} from '@/components/forms/ManagementFormControls';
import { useIncidentCommand } from '@/features/incidents/hooks/useIncidentCommand';
import { deliveryChannels, deliveryStatuses, type IncidentDelivery, type IncidentDetail } from '@/features/incidents/incident.types';
import { incidentText } from '@/features/incidents/incidents.utils';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IncidentMultiChoice, IncidentState, IncidentTimelineRow, incidentOptions, nextIncidentPage } from '@/features/incidents/components/IncidentControls';

const all = { value: '', label: 'All' };

const withAll = (values: readonly string[]) => [
    all,
    ...incidentOptions(values),
];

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
            {items.map((item) => (
                <IncidentTimelineRow
                    key={item.id}
                    item={item}
                    note={
                        item.visibility === 'INTERNAL'
                            ? 'Internal note'
                            : `${item.recipientCount} recipients`
                    }
                />
            ))}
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

export function IncidentTickets({
    item,
    visible,
}: {
    item: IncidentDetail;
    visible: boolean;
}) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const router = useRouter();
    const [ids, setIds] = useState<string[]>([]);
    const [unlinkId, setUnlink] = useState('');
    const [reason, setReason] = useState('');
    const [invalid, setInvalid] = useState('');
    const canLink = item.allowedActions.includes('LINK_TICKETS');
    const links = useQuery({
        queryKey: incidentKeys.links(scope, item.id),
        queryFn: () => getIncidentLinks(item.id),
        enabled: visible,
    });
    const tickets = useQuery({
        queryKey: incidentKeys.ticketCandidates(scope),
        queryFn: getAdminTickets,
        enabled: visible && canLink,
    });
    const write = useIncidentCommand(() => {
        setIds([]);
        setUnlink('');
        setReason('');
        setInvalid('');
    });
    if (!visible) return null;
    const locked = write.pending || write.uncertain;
    return (
        <>
            <IncidentState
                loading={links.isLoading}
                error={links.isError}
                retry={() => void links.refetch()}
                empty={
                    links.isSuccess && !links.data.length
                        ? 'No linked tickets'
                        : undefined
                }
            />
            {links.data?.map((link) => (
                <SectionCard key={link.ticketId} variant="grouped">
                    <View className="gap-2">
                        <Text className="font-semibold text-slate-900">
                            {link.code} · {link.title}
                        </Text>
                        <Text className="text-slate-600">
                            {ticketLabel(link.status)}
                        </Text>
                        <ActionButton
                            size="compact"
                            label="Open ticket"
                            colorStyle="outline"
                            colorFamily="blue"
                            onPress={() =>
                                router.push({
                                    pathname: '/operations/ticket/[id]',
                                    params: { id: link.ticketId },
                                })
                            }
                        />
                        {canLink ? (
                            <ActionButton
                                size="compact"
                                label="Unlink ticket"
                                colorStyle="saturated"
                                colorFamily="red"
                                disabled={locked}
                                onPress={() => {
                                    setUnlink(link.ticketId);
                                    setReason('');
                                    setInvalid('');
                                }}
                            />
                        ) : null}
                    </View>
                </SectionCard>
            ))}
            {canLink && !unlinkId ? (
                <SectionCard variant="grouped">
                    <View className="gap-2">
                        <IncidentState
                            loading={tickets.isLoading}
                            error={tickets.isError}
                            retry={() => void tickets.refetch()}
                        />
                        <IncidentMultiChoice
                            label="Add ticket"
                            values={ids}
                            onChange={setIds}
                            disabled={locked}
                            options={(tickets.data ?? [])
                                .filter(
                                    (ticket) =>
                                        ticket.status !== 'REJECTED' &&
                                        !links.data?.some(
                                            (link) =>
                                                link.ticketId === ticket.id
                                        )
                                )
                                .map((ticket) => ({
                                    value: ticket.id,
                                    label: `${ticket.code} · ${ticket.title}`,
                                }))}
                        />
                        <ActionButton
                            colorStyle="primary"
                            colorFamily="blue"
                            size="form"
                            label="Link selected tickets"
                            disabled={locked || !ids.length}
                            busy={write.pending}
                            onPress={() =>
                                write.submit({
                                    action: 'link',
                                    id: item.id,
                                    body: { ticketIds: ids },
                                })
                            }
                        />
                    </View>
                </SectionCard>
            ) : null}
            {canLink && unlinkId ? (
                <SectionCard variant="grouped">
                    <View className="gap-2">
                        <ManagementInput
                            focusAppearance="border"
                            variant="everyday"
                            label="Unlink reason"
                            multiline
                            value={reason}
                            onChangeText={setReason}
                            disabled={locked}
                        />
                        <ActionButton
                            size="form"
                            label="Confirm unlink"
                            colorStyle="primary"
                            colorFamily="red"
                            disabled={locked}
                            busy={write.pending}
                            onPress={() => {
                                try {
                                    setInvalid('');
                                    write.submit({
                                        action: 'unlink',
                                        id: item.id,
                                        ticketId: unlinkId,
                                        body: {
                                            reason: incidentText(reason, 'Reason'),
                                        },
                                    });
                                } catch (error) {
                                    setInvalid(
                                        error instanceof Error
                                            ? error.message
                                            : 'Enter a reason.'
                                    );
                                }
                            }}
                        />
                        <ActionButton
                            size="form"
                            label="Cancel unlink"
                            colorStyle="outline"
                            colorFamily="slate"
                            disabled={locked}
                            onPress={() => {
                                setUnlink('');
                                setInvalid('');
                            }}
                        />
                    </View>
                </SectionCard>
            ) : null}
            {invalid || write.failure ? (
                <Text className="text-red-700">{invalid || write.failure}</Text>
            ) : null}
            {write.uncertain ? (
                <ActionButton
                    colorStyle="primary"
                    colorFamily="blue"
                    size="standard"
                    label="Retry same action"
                    disabled={write.pending}
                    onPress={write.retry}
                />
            ) : null}
        </>
    );
}

export function IncidentDeliveries({ id, visible }: { id: string; visible: boolean }) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const [filters, setFilters] = useState<{
        channel?: IncidentDelivery['channel'];
        status?: IncidentDelivery['status'];
        updateId?: string;
    }>({});
    const updates = useInfiniteQuery({
        queryKey: incidentKeys.updates(scope, id),
        queryFn: ({ pageParam }) => getIncidentUpdates(id, pageParam),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    const query = useInfiniteQuery({
        queryKey: incidentKeys.deliveries(scope, id, filters),
        queryFn: ({ pageParam }) =>
            getIncidentDeliveries(id, pageParam, filters),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    if (!visible) return null;
    const items = query.data?.pages.flatMap((page) => page.content) ?? [];
    return (
        <>
            <SectionCard variant="grouped">
                <View className="gap-2">
                    <ManagementChoice
                        focusAppearance="border"
                        variant="everyday"
                        label="Channel"
                        value={filters.channel ?? ''}
                        options={withAll(deliveryChannels)}
                        onChange={(value) =>
                            setFilters({
                                ...filters,
                                channel: (value || undefined) as
                                    IncidentDelivery['channel'] | undefined,
                            })
                        }
                    />
                    <ManagementChoice
                        focusAppearance="border"
                        variant="everyday"
                        label="Delivery status"
                        value={filters.status ?? ''}
                        options={withAll(deliveryStatuses)}
                        onChange={(value) =>
                            setFilters({
                                ...filters,
                                status: (value || undefined) as
                                    IncidentDelivery['status'] | undefined,
                            })
                        }
                    />
                    <ManagementChoice
                        focusAppearance="border"
                        variant="everyday"
                        label="Update"
                        value={filters.updateId ?? ''}
                        options={[
                            all,
                            ...(
                                updates.data?.pages.flatMap(
                                    (page) => page.content
                                ) ?? []
                            )
                                .filter(
                                    (update) => update.visibility === 'PUBLIC'
                                )
                                .map((update) => ({
                                    value: update.id,
                                    label: `#${update.sequence} · ${ticketLabel(update.kind)}`,
                                })),
                        ]}
                        onChange={(value) =>
                            setFilters({
                                ...filters,
                                updateId: value || undefined,
                            })
                        }
                    />
                    {updates.hasNextPage ? (
                        <ActionButton
                            size="standard"
                            label="Load more update options"
                            variant="outline"
                            disabled={updates.isFetching}
                            onPress={() => void updates.fetchNextPage()}
                        />
                    ) : null}
                </View>
            </SectionCard>
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
                empty={
                    query.isSuccess && !items.length
                        ? 'No delivery records'
                        : undefined
                }
            />
            {items.map((item) => (
                <SectionCard
                    key={`${item.userId}:${item.updateSequence}:${item.channel}`}
                    variant="grouped"
                >
                    <Text className="font-semibold text-slate-900">
                        {item.fullName}
                        {item.roomName ? ' · ' + item.roomName : ''}
                    </Text>
                    <Text className="text-sm text-slate-600">
                        Update #{item.updateSequence} ·{' '}
                        {ticketLabel(item.channel)} · {ticketLabel(item.status)}
                    </Text>
                    <Text className="text-xs text-slate-600">
                        {item.attempts} attempts
                        {item.sentAt ? ' · ' + ticketTime(item.sentAt) : ''}
                    </Text>
                    {item.lastError ? (
                        <Text selectable className="text-sm text-red-700">
                            {item.lastError}
                        </Text>
                    ) : null}
                </SectionCard>
            ))}
            {query.hasNextPage ? (
                <ActionButton
                    size="standard"
                    label="Load more deliveries"
                    variant="secondary"
                    busy={query.isFetchingNextPage}
                    disabled={query.isFetching}
                    onPress={() => void query.fetchNextPage()}
                />
            ) : null}
        </>
    );
}
