import type { MetricsResponse, TicketMetric } from '@/features/tickets/ticket-insights.types';
import { metricNames } from '@/features/tickets/ticket-insights.types';
import { metricSummary } from '@/features/tickets/ticket-insights.utils';
import { metricPlot } from '@/features/tickets/ticket-metric-plot.utils';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

type Icon = ComponentProps<typeof Ionicons>['name'];
const groups = [
    {
        label: 'SLA',
        title: 'Deadline performance',
        icon: 'shield-checkmark-outline',
        hint: 'Breach rate · 0–100%',
        metrics: ['TICKET_SLA', 'RESPONSE_SLA', 'RESOLUTION_SLA'],
    },
    {
        label: 'Speed',
        title: 'Time to respond & resolve',
        icon: 'timer-outline',
        hint: 'Median · relative comparison',
        metrics: ['FIRST_RESPONSE', 'FIRST_RESOLUTION', 'LATEST_RESOLUTION'],
    },
    {
        label: 'Quality',
        title: 'Outcomes & workload',
        icon: 'layers-outline',
        hint: 'Rates & ticket distribution',
        metrics: ['REWORK', 'CLOSED_REOPEN', 'CLOSURE', 'BACKLOG'],
    },
] as const;
const icons: Record<TicketMetric, Icon> = {
    TICKET_SLA: 'ticket-outline',
    RESPONSE_SLA: 'chatbubble-ellipses-outline',
    RESOLUTION_SLA: 'construct-outline',
    FIRST_RESPONSE: 'chatbubble-ellipses-outline',
    FIRST_RESOLUTION: 'build-outline',
    LATEST_RESOLUTION: 'checkmark-done-outline',
    REWORK: 'refresh-outline',
    CLOSED_REOPEN: 'lock-open-outline',
    CLOSURE: 'checkmark-circle-outline',
    BACKLOG: 'layers-outline',
};
export default function MetricOverview({
    data,
    metric,
    onSelect,
}: {
    data: MetricsResponse;
    metric: TicketMetric;
    onSelect: (metric: TicketMetric) => void;
}) {
    const group = groups.find((item) =>
        (item.metrics as readonly string[]).includes(metric)
    )!;
    return (
        <View className="gap-5">
            <View
                className="flex-row border-b border-slate-200"
                accessibilityRole="tablist"
            >
                {groups.map((item) => (
                    <TouchableOpacity
                        key={item.label}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: item === group }}
                        onPress={() => onSelect(item.metrics[0])}
                        className={`flex-1 min-h-14 items-center justify-center gap-1 border-b-2 px-1 pb-3 pt-2 ${item === group ? 'border-blue-600' : 'border-transparent'}`}
                    >
                        <Ionicons
                            name={item.icon}
                            size={20}
                            color={item === group ? '#2563EB' : '#64748B'}
                        />
                        <Text
                            className={`text-sm font-semibold ${item === group ? 'text-blue-700' : 'text-slate-600'}`}
                        >
                            {item.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View className="gap-1">
                <Text className="text-xl font-bold text-slate-900">
                    {group.title}
                </Text>
                <Text className="text-xs text-slate-600">{group.hint}</Text>
            </View>
            <View className="overflow-hidden rounded-2xl bg-white">
                {group.metrics.map((value, index) => {
                    const summary = metricSummary(data, value);
                    const missing = summary.value.startsWith('No ');
                    const plot = metricPlot(data, value);
                    const total =
                        plot.segments?.reduce(
                            (sum, item) => sum + item.count,
                            0
                        ) ?? 0;
                    const active = value === metric;
                    return (
                        <TouchableOpacity
                            key={value}
                            accessibilityRole="radio"
                            accessibilityLabel={`${metricNames[value]}, ${summary.value}. ${plot.note}`}
                            accessibilityState={{ selected: active }}
                            onPress={() => onSelect(value)}
                            className={`gap-3 px-4 py-4 ${index ? 'border-t border-slate-100' : ''} ${active ? 'bg-blue-50' : ''}`}
                        >
                            <View className="flex-row items-center gap-3">
                                <View
                                    className={`h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-blue-600' : 'bg-slate-100'}`}
                                >
                                    <Ionicons
                                        name={icons[value]}
                                        size={20}
                                        color={active ? 'white' : '#64748B'}
                                    />
                                </View>
                                <View className="flex-1 gap-1">
                                    <Text className="text-sm font-semibold text-slate-800">
                                        {metricNames[value]}
                                    </Text>
                                    <Text className="text-xs text-slate-600">
                                        {plot.segments
                                            ? `${total} tickets`
                                            : plot.note}
                                    </Text>
                                </View>
                                <Text
                                    className="text-2xl font-bold"
                                    style={{
                                        color: missing ? '#94A3B8' : plot.color,
                                        fontVariant: ['tabular-nums'],
                                        flexShrink: 1,
                                    }}
                                >
                                    {missing ? '—' : summary.value}
                                </Text>
                            </View>
                            <View
                                accessible={false}
                                className="h-2 flex-row overflow-hidden rounded-full bg-slate-200"
                            >
                                {plot.segments ? (
                                    plot.segments
                                        .filter((part) => part.count > 0)
                                        .map((part) => (
                                            <View
                                                key={part.label}
                                                style={{
                                                    width: `${total ? (part.count / total) * 100 : 0}%`,
                                                    backgroundColor: part.color,
                                                }}
                                            />
                                        ))
                                ) : plot.fraction != null ? (
                                    <View
                                        style={{
                                            width: `${plot.fraction * 100}%`,
                                            backgroundColor: plot.color,
                                        }}
                                    />
                                ) : null}
                            </View>
                            {plot.segments && (
                                <View className="flex-row flex-wrap gap-x-4 gap-y-2">
                                    {plot.segments.map((part) => (
                                        <View
                                            key={part.label}
                                            className="flex-row items-center gap-1.5"
                                        >
                                            <View
                                                className="h-1.5 w-1.5 rounded-full"
                                                style={{
                                                    backgroundColor: part.color,
                                                }}
                                            />
                                            <Text className="text-xs text-slate-600">
                                                {part.label} {part.count}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>
            <View className="flex-row items-start gap-2">
                <Ionicons
                    name="information-circle-outline"
                    size={17}
                    color="#64748B"
                />
                <Text className="flex-1 text-xs text-slate-600">
                    {metricSummary(data, metric).detail}
                </Text>
            </View>
        </View>
    );
}
