import { incidentKeys } from '@/features/incidents/incidents.keys';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { queryScope } from '@/providers/queryScope';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import ActionButton, { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { getIncidentOwners } from '@/features/incidents/incident.api';
import { getStayLocations } from '@/features/room-assignments/student-stay.api';
import { getMetricRecords, getTicketMetrics } from '@/features/tickets/ticket-insights.api';
import { useAuth } from '@/providers/AuthProvider';
import AdminHeader from '@/components/layout/header/AdminHeader';
import MetricFilters from '@/features/tickets/components/ticket-metrics/MetricFilters';
import MetricOverview from '@/features/tickets/components/ticket-metrics/MetricOverview';
import MetricRecordRow from '@/features/tickets/components/ticket-metrics/MetricRecordRow';
import { DormlyTypography } from '@/theme/theme';

import {
    metricNames,
    type MetricsFilter,
    type MetricsResponse,
    type TicketMetric,
} from '@/features/tickets/ticket-insights.types';
import { metricSummary } from '@/features/tickets/ticket-insights.utils';
import { stayLocation } from '@/features/room-assignments/student-stay.utils';
import { ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const definitions: Record<TicketMetric, string> = {
    TICKET_SLA: 'Tickets that breached a response or resolution deadline.',
    RESPONSE_SLA: 'Eligible responses that missed their SLA deadline.',
    RESOLUTION_SLA:
        'Eligible processing cycles that missed their SLA deadline.',
    FIRST_RESPONSE:
        'Median time until the first public response from management.',
    FIRST_RESOLUTION: 'Median time until the first resolution.',
    LATEST_RESOLUTION:
        'Median time until the latest resolution, including further processing.',
    REWORK: 'Eligible tickets the student asked management to process again.',
    CLOSED_REOPEN:
        'Tickets with a reopen request among eligible closed tickets.',
    CLOSURE:
        'Closures confirmed by students, automatic closures and admin closures.',
    BACKLOG:
        'Open and in-progress tickets. Confirmation and review queues are listed separately.',
};

export default function TicketMetricsScreen() {
    const router = useRouter();
    const focused = useIsFocused();
    const { session } = useAuth();
    const scope = queryScope(session);
    const [filter, setFilter] = useState<MetricsFilter>({});
    const [metric, setMetric] = useState<TicketMetric>('TICKET_SLA');
    const [showRecords, setShowRecords] = useState(false);
    const [showExplanation, setShowExplanation] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const filterCount = Object.keys(filter).length;
    const summary = useQuery({
        queryKey: ticketKeys.metrics(scope, filter),
        queryFn: () => getTicketMetrics(filter),
        enabled: focused,
        refetchInterval: focused && !showRecords ? 60000 : false,
    });
    const records = useInfiniteQuery({
        queryKey: ticketKeys.metricRecords(scope, filter, metric, summary.data?.asOf),
        queryFn: ({ pageParam }) =>
            getMetricRecords(filter, metric, pageParam, summary.data!.asOf),
        initialPageParam: 0,
        getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
        enabled:
            focused &&
            showRecords &&
            Boolean(summary.data?.asOf) &&
            !summary.isError,
    });
    const selected =
        !summary.isError && summary.data
            ? metricSummary(summary.data, metric)
            : null;
    const rows = records.isError
        ? []
        : (records.data?.pages.flatMap((page) => page.content) ?? []);
    const refresh = () => {
        void summary.refetch();
    };
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        title="SLA report"
                        subtitle="Ticket performance"
                        onBack={() => router.back()}
                        rightAction={
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                                <Ionicons
                                    name="stats-chart-outline"
                                    size={23}
                                    color="white"
                                    accessible={false}
                                />
                            </View>
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    contentContainerStyle={{
                        padding: 16,
                        gap: 20,
                        paddingBottom: 40,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={
                                summary.isRefetching ||
                                (showRecords && records.isRefetching)
                            }
                            onRefresh={refresh}
                            tintColor="#2563EB"
                        />
                    }
                >
                    <View className="flex-row flex-wrap items-center justify-between gap-2">
                        <Text className="text-[13px] leading-[18px] text-slate-600">
                            {filterCount ? 'Filtered report' : 'All tickets'}
                        </Text>
                        <ActionButton
                            size="standard"
                            label={filterCount ? `Filters (${filterCount})` : 'Filters'}
                            accessibilityLabel={
                                filterCount
                                    ? `Open filters, ${filterCount} active`
                                    : 'Open filters'
                            }
                            accessibilityState={{ expanded: showFilters }}
                            colorStyle="outline"
                            colorFamily="slate"
                            onPress={() => setShowFilters(true)}
                            textStyle={DormlyTypography.status}
                            style={{ minHeight: 48, paddingVertical: 6, paddingHorizontal: 12 }}
                            icon={(color) => (
                                <Ionicons name="options-outline" size={18} color={color} />
                            )}
                        />
                    </View>
                    {summary.isPending && (
                        <View className="items-center gap-3 py-12">
                            <ActivityIndicator color="#2563EB" />
                            <Text className="text-sm text-slate-600">
                                Loading report…
                            </Text>
                        </View>
                    )}
                    {summary.isError && (
                        <View className="items-center gap-3 rounded-2xl bg-white p-6">
                            <Ionicons
                                name="cloud-offline-outline"
                                size={30}
                                color="#64748B"
                            />
                            <Text className="text-base font-semibold text-slate-900">
                                Report unavailable
                            </Text>
                            <Text className="text-sm text-slate-600">
                                Check your connection and try again.
                            </Text>
                            <LabeledButton
                                colorStyle="outline"
                                colorFamily="blue"
                                size="standard"
                                accessibilityRole="button"
                                onPress={refresh}
                                className="justify-center"
                            >
                                {({ label: renderLabel }) => (
                                    <>{renderLabel({ children: <>Retry report</> })}</>
                                )}
                            </LabeledButton>
                        </View>
                    )}
                    {selected && summary.data && (
                        <>
                            <MetricOverview
                                data={summary.data}
                                metric={metric}
                                onSelect={(value) => {
                                    setMetric(value);
                                    setShowRecords(false);
                                    setShowExplanation(false);
                                }}
                            />
                            {metric === 'BACKLOG' ? (
                                <BacklogBreakdown data={summary.data.backlog} />
                            ) : null}
                            {selected.value.startsWith('No ') && (
                                <View className="flex-row items-center gap-3 rounded-xl bg-slate-100 p-4">
                                    <Ionicons
                                        name="information-circle-outline"
                                        size={22}
                                        color="#64748B"
                                    />
                                    <Text className="flex-1 text-sm text-slate-600">
                                        No eligible data yet. Missing history is
                                        excluded.
                                    </Text>
                                </View>
                            )}
                            <View className="gap-3">
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    accessibilityState={{
                                        expanded: showRecords,
                                    }}
                                    onPress={() => setShowRecords(!showRecords)}
                                    className="min-h-12 flex-row items-center justify-between gap-3 rounded-xl bg-blue-600 px-4 py-3"
                                >
                                    <View className="flex-row items-center gap-2">
                                        <Ionicons
                                            name="list-outline"
                                            size={20}
                                            color="white"
                                        />
                                        <Text className="text-sm font-semibold text-white">
                                            {showRecords
                                                ? 'Hide tickets'
                                                : 'View tickets'}
                                        </Text>
                                    </View>
                                    <Ionicons
                                        name={
                                            showRecords
                                                ? 'chevron-up'
                                                : 'chevron-down'
                                        }
                                        size={18}
                                        color="white"
                                    />
                                </TouchableOpacity>
                                {showRecords && (
                                    <View className="gap-2">
                                        <Text className="text-sm font-semibold text-slate-900">
                                            {metricNames[metric]} · supporting
                                            tickets
                                        </Text>
                                        {records.isPending && (
                                            <ActivityIndicator color="#2563EB" />
                                        )}
                                        {records.isError && (
                                            <TouchableOpacity
                                                accessibilityRole="button"
                                                className="min-h-11 justify-center py-3"
                                                onPress={() =>
                                                    void records.refetch()
                                                }
                                            >
                                                <Text className="text-sm text-red-700">
                                                    Could not load tickets. Tap
                                                    to retry.
                                                </Text>
                                            </TouchableOpacity>
                                        )}
                                        {rows.map((record, index) => (
                                            <MetricRecordRow
                                                key={[
                                                    metric,
                                                    record.ticketId,
                                                    record.cycleId,
                                                    record.closureId,
                                                    index,
                                                ].join(':')}
                                                record={record}
                                                metric={metric}
                                            />
                                        ))}
                                        {!records.isPending &&
                                            !records.isError &&
                                            !rows.length && (
                                                <Text className="py-4 text-sm text-slate-600">
                                                    No matching tickets.
                                                </Text>
                                            )}
                                        {records.hasNextPage &&
                                            !records.isError && (
                                                <LabeledButton
                                                    size="standard"
                                                    accessibilityRole="button"
                                                    disabled={
                                                        records.isFetchingNextPage
                                                    }
                                                    onPress={() =>
                                                        void records.fetchNextPage()
                                                    }
                                                    className=" items-center justify-center bg-blue-50 "
                                                >
                                                    <ButtonLabel className="text-blue-700">
                                                        {records.isFetchingNextPage
                                                            ? 'Loading…'
                                                            : 'Load more tickets'}
                                                    </ButtonLabel>
                                                </LabeledButton>
                                            )}
                                    </View>
                                )}
                            </View>
                            <View className="gap-3 border-t border-slate-200 pt-3">
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    accessibilityState={{
                                        expanded: showExplanation,
                                    }}
                                    onPress={() =>
                                        setShowExplanation(!showExplanation)
                                    }
                                    className="min-h-11 flex-row items-center justify-between gap-3"
                                >
                                    <Text className="text-sm font-semibold text-slate-600">
                                        How it is measured
                                    </Text>
                                    <Ionicons
                                        name={
                                            showExplanation
                                                ? 'chevron-up'
                                                : 'chevron-down'
                                        }
                                        size={16}
                                        color="#64748B"
                                    />
                                </TouchableOpacity>
                                {showExplanation && (
                                    <View className="gap-2">
                                        <Text className="text-sm text-slate-600">
                                            {definitions[metric]}
                                        </Text>
                                        <Text className="text-sm text-slate-600">
                                            {filter.cohort === 'DEMO'
                                                ? 'Demo fixture records.'
                                                : 'Live records only.'}{' '}
                                            Missing legacy history is excluded.
                                            Rates use eligible records; time
                                            values show the median.
                                        </Text>
                                        <Text className="text-xs text-slate-600">
                                            Report timezone:{' '}
                                            {summary.data.timezone}
                                        </Text>
                                    </View>
                                )}
                                <Text className="text-xs text-slate-500">
                                    Updated {ticketTime(summary.data.asOf)} ·
                                    local time
                                </Text>
                            </View>
                        </>
                    )}
                </HeaderScrollView>
                {showFilters ? (
                    <MetricFilters
                        filter={filter}
                        onClose={() => setShowFilters(false)}
                        onApply={(value) => {
                            setFilter(value);
                            setShowRecords(false);
                            setShowFilters(false);
                        }}
                    />
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}

function BacklogBreakdown({ data }: { data: MetricsResponse['backlog'] }) {
    const [open, setOpen] = useState(false);
    const { session } = useAuth();
    const scope = queryScope(session);
    const areas = useQuery({
        queryKey: incidentKeys.areas(scope),
        queryFn: getStayLocations,
        enabled:
            open &&
            Boolean(session) &&
            Boolean(data.byArea?.some((group) => group.id)),
    });
    const owners = useQuery({
        queryKey: incidentKeys.owners(scope),
        queryFn: getIncidentOwners,
        enabled:
            open &&
            Boolean(session) &&
            Boolean(data.byAssignee?.some((group) => group.id)),
    });
    const groups = [
        { title: 'By priority', rows: Object.entries(data.byPriority ?? {}) },
        { title: 'By age', rows: Object.entries(data.byAge ?? {}) },
        {
            title: 'By area',
            rows: (data.byArea ?? []).map(({ id, count }) => {
                const area =
                    id && areas.data?.some((node) => node.id === id)
                        ? stayLocation(id, areas.data)
                        : undefined;
                const label = area
                    ? [area.location, area.room].filter(Boolean).join(' / ')
                    : id;
                return [label ?? 'No area recorded', count, id] as const;
            }),
        },
        {
            title: 'By assignee',
            rows: (data.byAssignee ?? []).map(({ id, count }) => {
                const label = owners.data?.find(
                    (owner) => owner.id === id
                )?.fullName;
                return [label ?? id ?? 'Unassigned', count, id] as const;
            }),
        },
    ];
    return (
        <View className="gap-2 rounded-xl bg-white p-3">
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                className="min-h-12 justify-center"
                onPress={() => setOpen(!open)}
            >
                <Text className="font-semibold text-blue-700">
                    {open ? 'Hide backlog breakdown' : 'Show backlog breakdown'}
                </Text>
            </TouchableOpacity>
            {open
                ? groups.map((group) => (
                      <View key={group.title} className="gap-1">
                          <Text className="font-semibold text-slate-800">
                              {group.title}
                          </Text>
                          {group.rows.length ? (
                              group.rows.map(([label, count, id]) => (
                                  <Text
                                      selectable
                                      key={id ?? label}
                                      className="text-sm text-slate-700"
                                  >
                                      {label}: {count}
                                  </Text>
                              ))
                          ) : (
                              <Text className="text-sm text-slate-600">
                                  No groups recorded
                              </Text>
                          )}
                      </View>
                  ))
                : null}
            {open ? (
                <Text className="text-xs text-slate-600">
                    A shared ticket counts once per assignee in the assignee
                    breakdown.
                </Text>
            ) : null}
        </View>
    );
}
