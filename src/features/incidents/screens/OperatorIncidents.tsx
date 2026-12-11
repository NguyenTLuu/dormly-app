import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncidents } from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton, { IconButton } from '@/components/ui/ActionButton';
import HeaderActionButton from '@/components/layout/header/HeaderActionButton';
import SearchField from '@/components/forms/SearchField';
import { type IncidentFilters } from '@/features/incidents/incident.types';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IncidentPage, IncidentState, nextIncidentPage } from '@/features/incidents/components/IncidentControls';
import IncidentListCard from '@/features/incidents/components/IncidentListCard';
import IncidentMetricsScreen from '@/features/incidents/screens/IncidentMetricsScreen';
import IncidentListFilters, {
    IncidentQuickFilters,
} from '@/features/incidents/components/IncidentListFilters';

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

export function OperatorIncidentsScreen() {
    const router = useRouter();
    const { session } = useAuth();
    const scope = queryScope(session);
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
        queryKey: incidentKeys.operatorList(scope, filters),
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
                    router.push('/operations/dashboard/incidents/create')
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
                                '/operations/dashboard/incidents/[id]',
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
