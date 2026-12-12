import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge from '@/components/ui/SemanticBadge';
import {
    incidentMetrics,
    type IncidentMetricRecord,
    type IncidentMetricsSummary,
} from '@/features/incidents/incident.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { useState, type PropsWithChildren } from 'react';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { incidentControlText } from './IncidentControls';
import { incidentOutlineStyle } from './IncidentScopeControls';

const caption = 'text-[12px] leading-[16px] text-slate-600';
const body = 'text-[13px] leading-[18px] text-slate-700';
const heading = 'text-[14px] leading-[20px] font-semibold text-slate-900';
const number = 'text-[16px] leading-[22px] font-bold text-slate-900';
const surface = { padding: 12, borderWidth: 1, borderColor: '#E2E8F0' };
const minutes = (seconds: number) => `${(seconds / 60).toFixed(1)} min`;

export function IncidentMetricSection({
    title,
    children,
}: PropsWithChildren<{ title: string }>) {
    return (
        <SectionCard variant="grouped" style={surface}>
            <View className="gap-[12px]">
                <Text accessibilityRole="header" className={heading}>
                    {title}
                </Text>
                {children}
            </View>
        </SectionCard>
    );
}

function MetricLine({
    label,
    value,
    detail,
}: {
    label: string;
    value: string | number;
    detail?: string;
}) {
    return (
        <View className="flex-row flex-wrap items-start justify-between gap-x-[8px] gap-y-[4px]">
            <View className="min-w-[115px] flex-1 gap-[2px]">
                <Text className={body}>{label}</Text>
                {detail ? <Text className={caption}>{detail}</Text> : null}
            </View>
            <Text className="shrink text-[13px] leading-[18px] font-semibold text-slate-900">
                {value}
            </Text>
        </View>
    );
}

export function IncidentMetricSummary({
    data,
}: {
    data: IncidentMetricsSummary;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    const residentStats = [
        {
            title: 'Affected',
            value: data.affectedResidentCount ?? '—',
            detail: `${data.affectedResidentSampleCount} incident snapshots`,
        },
        {
            title: 'Notified',
            value: data.notifiedResidentCount,
            detail: 'Unique inbox recipients',
        },
        {
            title: 'Marked as read',
            value: data.readResidentCount,
            detail: 'Unique readers',
        },
    ];
    const durations = [
        [incidentMetrics.FIRST_NOTICE, data.firstNotice],
        [incidentMetrics.CREATED_TO_FIRST_NOTICE, data.createdToFirstNotice],
        [incidentMetrics.FIRST_TICKET_TO_NOTICE, data.firstTicketToNotice],
        [incidentMetrics.RESTORE, data.restore],
    ] as const;
    const promises = data.updatePromises;
    return (
        <>
            <IncidentMetricSection title="Resident impact">
                <Text className={caption}>
                    {data.incidentCount} incidents · {data.cancelledCount}{' '}
                    cancelled
                </Text>
                <View className={stacked ? 'gap-[8px]' : 'flex-row gap-[8px]'}>
                    {residentStats.map(({ title, value, detail }) => (
                        <View
                            key={title}
                            className="min-w-0 flex-1 gap-[4px] rounded-[12px] bg-blue-50 p-[12px]"
                        >
                            <Text className="text-[13px] leading-[18px] font-semibold text-blue-900">
                                {title}
                            </Text>
                            <Text
                                accessibilityLabel={
                                    value === '—'
                                        ? 'Not enough data'
                                        : undefined
                                }
                                className={number}
                            >
                                {value}
                            </Text>
                            <Text className="text-[12px] leading-[16px] text-blue-900">
                                {detail}
                            </Text>
                        </View>
                    ))}
                </View>
                <Text className={caption}>
                    Affected counts each resident once per incident. Notified
                    and read count unique residents.
                </Text>
            </IncidentMetricSection>
            <IncidentMetricSection title="Timing and delivery">
                <Text className="text-[13px] leading-[18px] font-semibold text-slate-900">
                    Median durations
                </Text>
                <View className="gap-[8px]">
                    {durations.map(([label, stats]) => (
                        <MetricLine
                            key={label}
                            label={label}
                            value={
                                stats.medianSeconds == null
                                    ? '—'
                                    : minutes(stats.medianSeconds)
                            }
                            detail={`${stats.sampleCount} ${stats.sampleCount === 1 ? 'sample' : 'samples'}`}
                        />
                    ))}
                </View>
                <View className="gap-[8px] border-t border-slate-200 pt-[12px]">
                    <MetricLine
                        label="Update promises met"
                        value={
                            promises.rate == null
                                ? '—'
                                : `${(promises.rate * 100).toFixed(1)}%`
                        }
                        detail={`${promises.met} of ${promises.eligibleCount} eligible · ${promises.missed} missed`}
                    />
                </View>
                <View className="gap-[8px] border-t border-slate-200 pt-[12px]">
                    <Text className="text-[13px] leading-[18px] font-semibold text-slate-900">
                        Notice delivery
                    </Text>
                    {data.notices.length ? (
                        data.notices.map((notice) => (
                            <MetricLine
                                key={`${notice.channel}:${notice.status}`}
                                label={`${ticketLabel(notice.channel)} · ${ticketLabel(notice.status)}`}
                                value={notice.count}
                            />
                        ))
                    ) : (
                        <Text className={caption}>
                            No deliveries recorded for this period.
                        </Text>
                    )}
                </View>
                <Text className={caption}>As of {ticketTime(data.asOf)}</Text>
            </IncidentMetricSection>
        </>
    );
}

export function IncidentMetricRecordRow({
    record,
    onOpen,
}: {
    record: IncidentMetricRecord;
    onOpen: () => void;
}) {
    const [expanded, setExpanded] = useState(false);
    return (
        <View className="border-t border-slate-200">
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityLabel={`${record.code}, ${record.included ? 'included' : 'excluded'}`}
                activeOpacity={0.7}
                onPress={() => setExpanded(!expanded)}
                className="min-h-[48px] flex-row items-center gap-[8px] py-[8px]"
            >
                <View className="min-w-0 flex-1 gap-[4px]">
                    <View className="flex-row flex-wrap items-center gap-[6px]">
                        <Text className={number}>{record.code}</Text>
                        <SemanticBadge
                            label={record.included ? 'Included' : 'Excluded'}
                            tone={record.included ? 'success' : 'neutral'}
                            style={{ borderRadius: 8 }}
                        />
                    </View>
                    <Text className={caption}>
                        {ticketLabel(record.status)}
                        {record.reason
                            ? ` · ${ticketLabel(record.reason)}`
                            : ''}
                    </Text>
                </View>
                {record.seconds != null ? (
                    <Text className="text-[13px] leading-[18px] font-semibold text-slate-900">
                        {minutes(record.seconds)}
                    </Text>
                ) : null}
                <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#475569"
                    accessible={false}
                />
            </TouchableOpacity>
            {expanded ? (
                <View className="gap-[8px] rounded-[12px] bg-slate-50 p-[12px]">
                    {(
                        [
                            ['Started', record.startAt],
                            ['Ended', record.endAt],
                            ['Due', record.dueAt],
                        ] as const
                    ).map(([label, date]) =>
                        date ? (
                            <MetricLine
                                key={label}
                                label={label}
                                value={ticketTime(date)}
                            />
                        ) : null
                    )}
                    {record.affectedResidentCount != null ? (
                        <MetricLine
                            label="Affected residents"
                            value={record.affectedResidentCount}
                        />
                    ) : null}
                    <ActionButton
                        size="compact"
                        label="Open incident"
                        colorStyle="outline"
                        colorFamily="blue"
                        style={incidentOutlineStyle}
                        textStyle={incidentControlText}
                        onPress={onOpen}
                    />
                </View>
            ) : null}
        </View>
    );
}
