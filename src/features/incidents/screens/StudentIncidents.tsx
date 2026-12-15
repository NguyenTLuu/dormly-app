import { incidentKeys } from '@/features/incidents/incidents.keys';
import {
    getMyIncident,
    getMyIncidents,
} from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton, { LabeledButton } from '@/components/ui/ActionButton';
import { ManagementListTabs } from '@/components/forms/ManagementListControls';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import StudentIncidentDetailContent from '@/features/incidents/components/StudentIncidentDetailContent';
import StudentIncidentListCard from '@/features/incidents/components/StudentIncidentListCard';
import ServicePage from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import type { StudentIncidentState } from '@/features/incidents/incident.types';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import {
    IncidentState,
    IncidentSummaryCard,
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
            <ScrollHeaderFilters label="Incident status">
                <ManagementListTabs<StudentIncidentState>
                    accessibilityLabel="Incident status"
                    options={[
                        { value: 'ACTIVE', label: 'Active', icon: 'pulse-outline' },
                        { value: 'ENDED', label: 'Ended', icon: 'checkmark-circle-outline' },
                    ]}
                    value={state}
                    onChange={setState}
                />
            </ScrollHeaderFilters>
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={() => void query.refetch()}
                empty={
                    query.isSuccess && !items.length
                        ? state === 'ACTIVE' ? 'No active incidents' : 'No ended incidents'
                        : undefined
                }
            />
            {items.map((item) => (
                <StudentIncidentListCard
                    key={item.id}
                    item={item}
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
                    colorStyle="saturated"
                    colorFamily="blue"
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
                <StudentIncidentDetailContent
                    item={item}
                    onOpenTicket={(ticketId) => router.push({
                        pathname: '/student/requests/tickets/[id]',
                        params: { id: ticketId },
                    })}
                />
            ) : null}
        </ServicePage>
    );
}
