import { LabeledButton } from '@/components/ui/ActionButton';
import type { MetricRecord, TicketMetric } from '@/features/tickets/ticket-insights.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function MetricRecordRow({
    record,
    metric,
}: {
    record: MetricRecord;
    metric: TicketMetric;
}) {
    const [expanded, setExpanded] = useState(false);
    const router = useRouter();
    const duration = [
        'FIRST_RESPONSE',
        'FIRST_RESOLUTION',
        'LATEST_RESOLUTION',
    ].includes(metric);
    return (
        <View className="border-b border-slate-200 py-2">
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Details for ${record.ticketCode}`}
                accessibilityState={{ expanded }}
                onPress={() => setExpanded(!expanded)}
                className="min-h-14 flex-row flex-wrap items-center gap-3 py-2"
            >
                <Ionicons
                    name={
                        record.breached
                            ? 'alert-circle-outline'
                            : 'ticket-outline'
                    }
                    size={22}
                    color={record.breached ? '#B91C1C' : '#64748B'}
                />
                <View className="flex-1 gap-1">
                    <Text className="text-sm font-semibold text-slate-900">
                        {record.ticketCode}
                    </Text>
                    <Text
                        className={`text-xs ${record.breached ? 'text-red-700' : 'text-slate-600'}`}
                    >
                        {!record.included
                            ? 'Excluded'
                            : record.breached
                              ? 'SLA breached'
                              : 'Included'}
                    </Text>
                </View>
                {duration && record.calculatedValue != null && (
                    <Text className="text-sm font-semibold text-slate-700">
                        {record.calculatedValue.toFixed(1)} min
                    </Text>
                )}
                <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#64748B"
                />
            </TouchableOpacity>
            {expanded && (
                <View className="pb-3 gap-3">
                    {record.closeReason ? (
                        <Text>
                            {ticketLabel(record.closeReason)}
                            {record.closeNote ? ': ' + record.closeNote : ''}
                        </Text>
                    ) : null}
                    {record.reopenStatus ? (
                        <Text>Reopen: {ticketLabel(record.reopenStatus)}</Text>
                    ) : null}
                    {record.obligationCount != null ? (
                        <Text>
                            Obligations breached:{' '}
                            {record.breachedObligationCount ?? '—'}/
                            {record.obligationCount}
                        </Text>
                    ) : null}
                    {record.ageBucket ? (
                        <Text>
                            Age: {record.ageBucket} ·{' '}
                            {ticketLabel(record.status ?? '')}
                        </Text>
                    ) : null}
                    {record.exclusionReason && (
                        <Text className="text-sm text-slate-600">
                            {ticketLabel(record.exclusionReason)}
                        </Text>
                    )}
                    {!duration && record.calculatedValue != null && (
                        <Text className="text-sm text-slate-700">
                            Recorded value: {record.calculatedValue}
                        </Text>
                    )}
                    {(
                        [
                            ['Baseline due', record.baselineDueAt],
                            ['Responded', record.respondedAt],
                            ['Resolved', record.resolvedAt],
                            ['Closed', record.closedAt],
                        ] as const
                    )
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                            <View
                                key={label}
                                className="flex-row flex-wrap justify-between gap-2"
                            >
                                <Text className="text-xs text-slate-600">
                                    {label}
                                </Text>
                                <Text className="text-xs text-slate-800">
                                    {ticketTime(value!)}
                                </Text>
                            </View>
                        ))}
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="blue"
                        size="compact"
                        accessibilityRole="button"
                        onPress={() =>
                            router.push({
                                pathname: '/operations/ticket/[id]',
                                params: { id: record.ticketId },
                            })
                        }
                        className="flex-row items-center justify-center gap-2"
                    >
                        {({ label: renderLabel, icon: renderIcon }) => (
                            <>
                                {renderLabel({ children: <>Open ticket</> })}
                                {renderIcon((color) => (
                                    <Ionicons name="arrow-forward" size={16} color={color} />
                                ))}
                            </>
                        )}
                    </LabeledButton>
                </View>
            )}
        </View>
    );
}
