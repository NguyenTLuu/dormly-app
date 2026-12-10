import {
    getIncident,
    getIncidentDeliveries,
    getIncidentLinks,
    getIncidents,
    getIncidentUpdates,
} from '@/api/incidentApi';
import { getAdminTickets } from '@/api/adminApi';
import { useAuth } from '@/auth/AuthContext';
import ActionButton, { IconButton } from '@/components/ActionButton';
import HeaderActionButton from '@/components/HeaderActionButton';
import SearchField from '@/components/SearchField';
import SectionCard from '@/components/SectionCard';
import {
    ManagementChoice,
    ManagementInput,
} from '@/components/manager-management/ManagementFormControls';
import { useIncidentCommand } from '@/hooks/useIncidentCommand';
import {
    deliveryChannels,
    deliveryStatuses,
    type IncidentAction,
    type IncidentDelivery,
    type IncidentDetail,
    type IncidentFilters,
} from '@/types/incident';
import { incidentActionLabels, incidentText } from '@/utils/incidents';
import { ticketLabel, ticketTime } from '@/utils/student-tickets';
import { Ionicons } from '@expo/vector-icons';
import {
    useInfiniteQuery,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
    IncidentMultiChoice,
    IncidentPage,
    IncidentState,
    IncidentSummaryCard,
    IncidentTimelineRow,
    incidentOptions,
    nextIncidentPage,
} from './IncidentControls';
import IncidentForm from './IncidentForm';
import IncidentListCard from './IncidentListCard';
import IncidentMetricsScreen from './IncidentMetricsScreen';
import IncidentListFilters, {
    IncidentQuickFilters,
} from './IncidentListFilters';

const listControlText = { fontSize: 13, lineHeight: 18 };
const listButtonStyle = {
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 12,
};
const listSearchInputStyle = {
    ...listControlText,
    minHeight: 48,
    paddingVertical: 6,
};

const all = { value: '', label: 'All' };
const withAll = (values: readonly string[]) => [
    all,
    ...incidentOptions(values),
];

export function OperatorIncidentsScreen() {
    const router = useRouter();
    const { session } = useAuth();
    const focused = useIsFocused();
    const [filters, setFilters] = useState<IncidentFilters>({});
    const [search, setSearch] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [showMetrics, setShowMetrics] = useState(false);
    const filterCount = Object.values(filters).filter(Boolean).length;
    const advancedCount = [filters.areaNodeId, filters.ownerId].filter(
        Boolean
    ).length;
    const searchTerm = search.trim().toLowerCase();
    const query = useInfiniteQuery({
        queryKey: ['incidents', session?.userId, 'operator-list', filters],
        queryFn: ({ pageParam }) => getIncidents(filters, pageParam),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: focused && Boolean(session),
        refetchInterval: focused ? 60_000 : false,
    });
    const allItems = query.data?.pages.flatMap((page) => page.content) ?? [];
    const items = allItems.filter((item) =>
        [item.title, item.code, item.owner.fullName].some((text) =>
            text.toLowerCase().includes(searchTerm)
        )
    );
    return (
        <IncidentPage
            title="Incidents"
            subtitle="Manage electricity, water and Wi-Fi incidents"
            rightAction={
                <HeaderActionButton
                    label="Metrics"
                    icon="stats-chart-outline"
                    accessibilityLabel="Incident metrics"
                    onPress={() => setShowMetrics(true)}
                />
            }
            refreshing={query.isRefetching}
            refresh={() => void query.refetch()}
        >
            <ActionButton
                size="form"
                variant="primary"
                label="New incident"
                icon={(color) => (
                    <Ionicons name="add" color={color} size={18} />
                )}
                onPress={() =>
                    router.push('/manager-dashboard-details/incidents/create')
                }
            />
            <View className="flex-row items-center gap-[8px]">
                <SearchField
                    focusAppearance="border"
                    accessibilityLabel="Search loaded incidents"
                    placeholder="Title, code or contact"
                    value={search}
                    onChangeText={setSearch}
                    onClear={() => setSearch('')}
                    returnKeyType="search"
                    containerProps={{
                        style: {
                            flex: 1,
                            minHeight: 48,
                            paddingLeft: 10,
                            gap: 6,
                        },
                    }}
                    style={listSearchInputStyle}
                />
                <IconButton
                    accessibilityLabel={
                        advancedCount
                            ? `Area and contact filters, ${advancedCount} active`
                            : 'Area and contact filters'
                    }
                    variant={
                        showFilters || advancedCount ? 'secondary' : 'outline'
                    }
                    accessibilityState={{ expanded: showFilters }}
                    style={{
                        width: 48,
                        borderWidth: 1,
                        borderColor: advancedCount ? '#93C5FD' : '#CBD5E1',
                    }}
                    icon={(color) => (
                        <Ionicons
                            name="options-outline"
                            color={color}
                            size={18}
                        />
                    )}
                    onPress={() => setShowFilters(!showFilters)}
                />
            </View>
            <IncidentQuickFilters filters={filters} onChange={setFilters} />
            {showMetrics ? (
                <IncidentMetricsScreen onClose={() => setShowMetrics(false)} />
            ) : null}
            {showFilters ? (
                <IncidentListFilters
                    filters={filters}
                    onChange={setFilters}
                    onClose={() => setShowFilters(false)}
                />
            ) : null}
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
                empty={
                    query.isSuccess && !items.length
                        ? searchTerm && query.hasNextPage
                            ? 'No matches in the incidents loaded so far'
                            : searchTerm || filterCount
                              ? 'No matching incidents'
                              : 'No incidents yet'
                        : undefined
                }
            />
            {items.length > 0 ? (
                <Text className="text-[12px] leading-[16px] font-medium text-slate-600">
                    {items.length}{' '}
                    {items.length === 1 ? 'incident shown' : 'incidents shown'}
                </Text>
            ) : null}
            {items.map((item) => (
                <IncidentListCard
                    key={item.id}
                    item={item}
                    onOpen={() =>
                        router.push({
                            pathname:
                                '/manager-dashboard-details/incidents/[id]',
                            params: { id: item.id },
                        })
                    }
                />
            ))}
            {query.hasNextPage ? (
                <ActionButton
                    size="standard"
                    label="Load more incidents"
                    variant="secondary"
                    style={listButtonStyle}
                    textStyle={listControlText}
                    busy={query.isFetchingNextPage}
                    disabled={query.isFetching}
                    onPress={() => void query.fetchNextPage()}
                />
            ) : null}
        </IncidentPage>
    );
}

export function CreateIncidentScreen() {
    const router = useRouter();
    return (
        <IncidentPage title="New incident">
            <IncidentForm
                onSaved={(id) =>
                    router.replace({
                        pathname: '/manager-dashboard-details/incidents/[id]',
                        params: { id },
                    })
                }
            />
        </IncidentPage>
    );
}

export function OperatorIncidentScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const client = useQueryClient();
    const [editor, setEditor] = useState<Exclude<
        IncidentAction,
        'LINK_TICKETS'
    > | null>(null);
    const [tab, setTab] = useState<'updates' | 'tickets' | 'deliveries'>(
        'updates'
    );
    const query = useQuery({
        queryKey: ['incidents', session?.userId, 'detail', id],
        queryFn: () => getIncident(id),
        enabled: Boolean(session && id),
    });
    const item = query.data;
    const status = isAxiosError(query.error)
        ? query.error.response?.status
        : undefined;
    const unavailable = status === 403 || status === 404;
    const refresh = () => {
        void query.refetch();
        void client.invalidateQueries({
            queryKey: ['incidents', session?.userId, id],
        });
    };
    return (
        <IncidentPage
            title="Incident details"
            refreshing={query.isRefetching}
            refresh={refresh}
        >
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={refresh}
                empty={!id ? 'Incident unavailable' : undefined}
            />
            {item && !unavailable ? (
                <>
                    <IncidentSummaryCard item={item} />
                    <SectionCard variant="grouped">
                        <View className="gap-2">
                            <Text className="font-semibold text-slate-900">
                                Contact: {item.owner.fullName}
                            </Text>
                            {item.needsReassignment ? (
                                <Text className="text-amber-800">
                                    Choose an active contact.
                                </Text>
                            ) : null}
                            <Text className="text-slate-700">
                                {ticketLabel(item.severity)} severity ·{' '}
                                {item.linkedTicketCount} linked tickets
                            </Text>
                            <Text className="text-sm text-slate-600">
                                Detected: {ticketTime(item.detectedAt)} · Latest
                                notice: {item.lastRecipientCount} recipients
                            </Text>
                            {item.restoredAt ? (
                                <Text>
                                    Restored: {ticketTime(item.restoredAt)}
                                </Text>
                            ) : null}
                            {item.cancelledAt ? (
                                <Text>
                                    Cancelled: {ticketTime(item.cancelledAt)}
                                </Text>
                            ) : null}
                            {item.workaround ? (
                                <Text
                                    selectable
                                    className="text-sm text-slate-700"
                                >
                                    Workaround: {item.workaround}
                                </Text>
                            ) : null}
                        </View>
                    </SectionCard>
                    {!editor && !query.isError ? (
                        <View className="flex-row flex-wrap gap-2">
                            {item.allowedActions
                                .filter(
                                    (
                                        action
                                    ): action is Exclude<
                                        IncidentAction,
                                        'LINK_TICKETS'
                                    > => action !== 'LINK_TICKETS'
                                )
                                .filter(
                                    (action) => incidentActionLabels[action]
                                )
                                .map((action) => (
                                    <ActionButton
                                        size="standard"
                                        key={action}
                                        variant="secondary"
                                        label={incidentActionLabels[action]}
                                        onPress={() => setEditor(action)}
                                    />
                                ))}
                        </View>
                    ) : null}
                    {editor ? (
                        <IncidentForm
                            key={editor}
                            detail={item}
                            action={editor}
                            onClose={() => setEditor(null)}
                            onSaved={() => {
                                setEditor(null);
                                setTab('updates');
                            }}
                        />
                    ) : null}
                    <View className="flex-row flex-wrap gap-2">
                        {(['updates', 'tickets', 'deliveries'] as const).map(
                            (value) => (
                                <ActionButton
                                    size="standard"
                                    key={value}
                                    label={
                                        value === 'tickets'
                                            ? 'Linked tickets'
                                            : ticketLabel(value)
                                    }
                                    variant={
                                        value === tab ? 'primary' : 'outline'
                                    }
                                    onPress={() => setTab(value)}
                                />
                            )
                        )}
                    </View>
                    <IncidentTimeline
                        id={item.id}
                        visible={tab === 'updates'}
                    />
                    <IncidentTickets item={item} visible={tab === 'tickets'} />
                    <IncidentDeliveries
                        id={item.id}
                        visible={tab === 'deliveries'}
                    />
                </>
            ) : null}
        </IncidentPage>
    );
}

function IncidentTimeline({ id, visible }: { id: string; visible: boolean }) {
    const { session } = useAuth();
    const query = useInfiniteQuery({
        queryKey: ['incidents', session?.userId, id, 'updates'],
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

function IncidentTickets({
    item,
    visible,
}: {
    item: IncidentDetail;
    visible: boolean;
}) {
    const { session } = useAuth();
    const router = useRouter();
    const [ids, setIds] = useState<string[]>([]);
    const [unlinkId, setUnlink] = useState('');
    const [reason, setReason] = useState('');
    const [invalid, setInvalid] = useState('');
    const canLink = item.allowedActions.includes('LINK_TICKETS');
    const links = useQuery({
        queryKey: ['incidents', session?.userId, item.id, 'links'],
        queryFn: () => getIncidentLinks(item.id),
        enabled: visible,
    });
    const tickets = useQuery({
        queryKey: ['incident-ticket-candidates', session?.userId],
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
                            variant="secondary"
                            onPress={() =>
                                router.push({
                                    pathname: '/admin-details/ticket/[id]',
                                    params: { id: link.ticketId },
                                })
                            }
                        />
                        {canLink ? (
                            <ActionButton
                                size="compact"
                                label="Unlink ticket"
                                variant="outline"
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
                            variant="destructive"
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
                                            reason: incidentText(
                                                reason,
                                                'Reason'
                                            ),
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
                            variant="outline"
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
                    size="standard"
                    label="Retry same action"
                    disabled={write.pending}
                    onPress={write.retry}
                />
            ) : null}
        </>
    );
}

function IncidentDeliveries({ id, visible }: { id: string; visible: boolean }) {
    const { session } = useAuth();
    const [filters, setFilters] = useState<{
        channel?: IncidentDelivery['channel'];
        status?: IncidentDelivery['status'];
        updateId?: string;
    }>({});
    const updates = useInfiniteQuery({
        queryKey: ['incidents', session?.userId, id, 'updates'],
        queryFn: ({ pageParam }) => getIncidentUpdates(id, pageParam),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    const query = useInfiniteQuery({
        queryKey: ['incidents', session?.userId, id, 'deliveries', filters],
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
