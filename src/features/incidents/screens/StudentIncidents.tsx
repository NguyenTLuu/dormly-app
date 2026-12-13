import { incidentKeys } from '@/features/incidents/incidents.keys';
import {
    getMyIncident,
    getMyIncidents,
} from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton, { LabeledButton } from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import ServicePage, {
    ServiceFilters,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import type { StudentIncidentState } from '@/features/incidents/incident.types';
import {
    ticketLabel,
    ticketTime,
} from '@/features/tickets/student-tickets.utils';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
    IncidentState,
    IncidentSummaryCard,
    IncidentTimelineRow,
    nextIncidentPage,
} from '@/features/incidents/components/IncidentControls';

export function ActiveStudentIncidents({
    beforeTicket = false,
    homeAction = false,
}: {
    beforeTicket?: boolean;
    homeAction?: boolean;
}) {
    const router = useRouter();
    const query = useStudentServiceQuery(incidentKeys.studentActive, () =>
        getMyIncidents('ACTIVE', 0)
    );
    const incidents = query.data?.content ?? [];
    if (beforeTicket && !incidents.length && !query.isError) return null;
    const openIncidents = () => router.push('/student/requests/incidents');
    return (
        <View className="gap-2">
            {query.isError ? (
                <IncidentState error retry={() => void query.refetch()} />
            ) : null}
            {incidents.slice(0, 2).map((item) => (
                <IncidentSummaryCard
                    key={item.id}
                    item={item}
                    affectsMyRoom={item.affectsMyRoom}
                    onOpen={() =>
                        router.push({
                            pathname: '/student/requests/incidents/[id]',
                            params: { id: item.id },
                        })
                    }
                />
            ))}
            {homeAction ? (
                <LabeledButton
                    size="standard"
                    colorStyle="primary"
                    colorFamily="blue"
                    className="flex-row gap-dormly-8"
                    style={{ alignSelf: 'flex-start', maxWidth: '100%' }}
                    accessibilityLabel="View dormitory incidents"
                    onPress={openIncidents}
                >
                    {({ label, icon }) => (
                        <>
                            {label({ children: 'View dormitory incidents' })}
                            {icon((color) => (
                                <Ionicons
                                    name="arrow-forward"
                                    size={18}
                                    color={color}
                                />
                            ))}
                        </>
                    )}
                </LabeledButton>
            ) : (
                <ActionButton
                    size="compact"
                    label="View dormitory incidents"
                    colorStyle="outline"
                    colorFamily="blue"
                    onPress={openIncidents}
                />
            )}
        </View>
    );
}

export function StudentIncidentsScreen() {
    const { session } = useAuth();
    const router = useRouter();
    const focused = useIsFocused();
    const [state, setState] = useState<StudentIncidentState>('ACTIVE');
    const query = useInfiniteQuery({
        queryKey: incidentKeys.studentList(session?.userId, state),
        queryFn: ({ pageParam }) => getMyIncidents(state, pageParam),
        enabled: focused && Boolean(session),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        refetchInterval: focused ? 60_000 : false,
    });
    const items = query.data?.pages.flatMap((page) => page.content) ?? [];
    return (
        <ServicePage
            title="Dormitory incidents"
            subtitle="Updates about electricity, water and Wi-Fi"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            <ServiceFilters
                values={[
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'ENDED', label: 'Ended' },
                ]}
                selected={state}
                onChange={(value) => setState(value as StudentIncidentState)}
            />
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
                empty={
                    query.isSuccess && !items.length
                        ? 'No incidents to show'
                        : undefined
                }
            />
            {items.map((item) => (
                <IncidentSummaryCard
                    key={item.id}
                    item={item}
                    affectsMyRoom={item.affectsMyRoom}
                    onOpen={() =>
                        router.push({
                            pathname: '/student/requests/incidents/[id]',
                            params: { id: item.id },
                        })
                    }
                />
            ))}
            {query.hasNextPage ? (
                <ActionButton
                    size="standard"
                    label="Load more incidents"
                    busy={query.isFetchingNextPage}
                    disabled={query.isFetching}
                    variant="secondary"
                    onPress={() => void query.fetchNextPage()}
                />
            ) : null}
        </ServicePage>
    );
}

export function StudentIncidentScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const query = useStudentServiceQuery(incidentKeys.studentDetail(id), () =>
        getMyIncident(id)
    );
    const item = query.data;
    return (
        <ServicePage
            title="Incident details"
            subtitle="Public updates"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
            />
            {item && !query.isError ? (
                <>
                    <IncidentSummaryCard item={item} />
                    <SectionCard variant="grouped">
                        <View className="gap-2">
                            {item.affectsMyRoom ? (
                                <Text className="font-semibold text-blue-800">
                                    Affects your room
                                </Text>
                            ) : null}
                            <Text className="text-slate-700">
                                Contact: {item.contactName}
                            </Text>
                            {item.workaround ? (
                                <Text selectable className="text-slate-700">
                                    Workaround: {item.workaround}
                                </Text>
                            ) : null}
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
                        </View>
                    </SectionCard>
                    {item.myLinkedTickets.length ? (
                        <SectionCard variant="grouped">
                            <View className="gap-2">
                                <Text className="font-semibold text-slate-800">
                                    Your linked tickets
                                </Text>
                                {item.myLinkedTickets.map((ticket) => (
                                    <ActionButton
                                        size="standard"
                                        key={ticket.id}
                                        colorStyle="outline"
                                        colorFamily="blue"
                                        label={`${ticket.code} · ${ticketLabel(ticket.status)}`}
                                        onPress={() =>
                                            router.push({
                                                pathname:
                                                    '/student/requests/tickets/[id]',
                                                params: { id: ticket.id },
                                            })
                                        }
                                    />
                                ))}
                            </View>
                        </SectionCard>
                    ) : null}
                    <Text
                        accessibilityRole="header"
                        className="font-bold text-slate-900"
                    >
                        Public timeline
                    </Text>
                    {item.updates.map((update) => (
                        <IncidentTimelineRow key={update.id} item={update} />
                    ))}
                </>
            ) : null}
        </ServicePage>
    );
}
