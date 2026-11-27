import HeaderChrome from '@/components/HeaderChrome';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { getMetricRecords, getTicketMetrics } from '@/api/ticketInsightsApi';
import { useAuth } from '@/auth/AuthContext';
import { AdminHeader } from '@/components/admin';
import MetricFilters from '@/components/admin/ticket-metrics/MetricFilters';
import MetricOverview from '@/components/admin/ticket-metrics/MetricOverview';
import MetricRecordRow from '@/components/admin/ticket-metrics/MetricRecordRow';

import {
    metricNames,
    type MetricsFilter,
    type TicketMetric,
} from '@/types/ticketInsights';
import { metricSummary } from '@/utils/ticket-insights';
import { ticketTime } from '@/utils/student-tickets';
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
    CLOSED_REOPEN: 'Reopening requests relative to eligible closures.',
    CLOSURE:
        'Closures confirmed by students, automatic closures and admin closures.',
    BACKLOG:
        'Open and in-progress tickets. Confirmation and review queues are listed separately.',
};

export default function TicketMetricsScreen() {
    const router = useRouter();
    const focused = useIsFocused();
    const { session } = useAuth();
    const [filter, setFilter] = useState<MetricsFilter>({});
    const [metric, setMetric] = useState<TicketMetric>('TICKET_SLA');
    const [showRecords, setShowRecords] = useState(false);
    const [showExplanation, setShowExplanation] = useState(false);
    const summary = useQuery({
        queryKey: ['ticket-metrics', session?.userId, filter],
        queryFn: () => getTicketMetrics(filter),
        enabled: focused,
        refetchInterval: focused ? 60000 : false,
    });
    const records = useInfiniteQuery({
        queryKey: ['ticket-metric-records', session?.userId, filter, metric],
        queryFn: ({ pageParam }) => getMetricRecords(filter, metric, pageParam),
        initialPageParam: 0,
        getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
        enabled: focused && showRecords && !summary.isError,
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
        if (showRecords) void records.refetch();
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
                                />
                            </View>
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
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
                    <ScrollHeaderFilters>
                        <MetricFilters
                            filter={filter}
                            onApply={(value) => {
                                setFilter(value);
                                setShowRecords(false);
                            }}
                        />
                    </ScrollHeaderFilters>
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
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={refresh}
                                className="min-h-11 justify-center px-4"
                            >
                                <Text className="text-sm font-semibold text-blue-700">
                                    Retry report
                                </Text>
                            </TouchableOpacity>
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
                                                <TouchableOpacity
                                                    accessibilityRole="button"
                                                    disabled={
                                                        records.isFetchingNextPage
                                                    }
                                                    onPress={() =>
                                                        void records.fetchNextPage()
                                                    }
                                                    className="min-h-11 items-center justify-center rounded-xl bg-blue-50 px-4 py-3"
                                                >
                                                    <Text className="text-sm font-semibold text-blue-700">
                                                        {records.isFetchingNextPage
                                                            ? 'Loading…'
                                                            : 'Load more tickets'}
                                                    </Text>
                                                </TouchableOpacity>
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
                                            Live records only. Missing legacy
                                            history is excluded. Rates use
                                            eligible records; time values show
                                            the median.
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
            </View>
        </ScrollHeaderScope>
    );
}
