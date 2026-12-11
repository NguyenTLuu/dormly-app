import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import {
    DormlyShadow,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { OperationalInsights } from '@/features/reports/operational-insights.types';
import { ticketInsights } from '@/features/reports/operational-insights.utils';
import {
    chartRatio,
    reportLabel,
    reportMonthlySeries,
    reportTicketStatuses,
} from '@/features/reports/report-summary.utils';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import StatisticsKpiBanner from '@/features/reports/components/StatisticsKpiBanner';
import { ComparisonBar } from '@/features/reports/components/ReportCharts';
import MonthlyTicketActivity from './MonthlyTicketActivity';

// Ticket orange matches the operational Dashboard and Requests category.
const ticketOrange = {
    foreground: '#9A3412',
    background: '#FFEDD5',
    bar: '#F97316',
};
const statusColors: Record<string, string> = {
    OPEN: colors.status.onWarning,
    IN_PROGRESS: colors.action.primary,
    RESOLVED: colors.status.onSuccess,
    CLOSED: colors.text.muted,
    REJECTED: colors.action.destructive,
};

function StatisticsSection({
    title,
    caption,
    icon,
    children,
}: {
    title: string;
    caption: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    children: ReactNode;
}) {
    return (
        <SectionCard
            style={{
                padding: 12,
                gap: 12,
                borderWidth: 1,
                borderColor: colors.status.info,
                boxShadow: DormlyShadow.listItem.boxShadow,
            }}
        >
            <View className="flex-row items-start gap-dormly-8">
                <View
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: ticketOrange.background,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name={icon}
                        size={18}
                        color={ticketOrange.foreground}
                        accessible={false}
                    />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                    <Text
                        accessibilityRole="header"
                        style={[
                            type.body,
                            { color: colors.text.primary, fontWeight: '600' },
                        ]}
                    >
                        {title}
                    </Text>
                    <Text style={[type.caption, { color: colors.text.muted }]}>
                        {caption}
                    </Text>
                </View>
            </View>
            {children}
        </SectionCard>
    );
}

export function TotalTicketsBanner({ total }: { total: number }) {
    return (
        <StatisticsKpiBanner
            value={total}
            label="Total tickets"
            icon="ticket-outline"
            gradientId="totalTicketsGradient"
        />
    );
}

export default function TicketStatisticsContent({
    data,
    onOpenSla,
    stale = false,
}: {
    data: OperationalInsights;
    onOpenSla: () => void;
    stale?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const statuses = reportTicketStatuses(data.tickets);
    const categories = ticketInsights(data.tickets).categories.sort(
        (a, b) => b.count - a.count
    );
    const total = data.tickets.length;
    const count = (status: string) =>
        statuses.find((item) => item.status === status)?.count ?? 0;
    const pending = data.transfers.filter(
        (item) => item.status === 'PENDING'
    ).length;
    return (
        <View className="gap-dormly-12">
            {stale ? (
                <Text
                    style={[type.caption, { color: colors.status.onWarning }]}
                >
                    Refresh failed. Showing previously loaded ticket figures.
                </Text>
            ) : null}
            <StatisticsSection
                title="Ticket overview"
                caption="Current records across all categories"
                icon="ticket-outline"
            >
                <TotalTicketsBanner total={total} />
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}
                >
                    {(
                        [
                            {
                                label: 'Open',
                                status: 'OPEN',
                                icon: 'alert-circle-outline',
                                background: colors.status.warning,
                                foreground: colors.status.onWarning,
                            },
                            {
                                label: 'In progress',
                                status: 'IN_PROGRESS',
                                icon: 'sync-outline',
                                background: colors.action.secondary,
                                foreground: colors.action.onSecondary,
                            },
                            {
                                label: 'Resolved',
                                status: 'RESOLVED',
                                icon: 'checkmark-circle-outline',
                                background: colors.status.success,
                                foreground: colors.status.onSuccess,
                            },
                        ] as const
                    ).map((item) => (
                        <View
                            key={item.status}
                            style={{
                                flex: stack ? undefined : 1,
                                minWidth: 0,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                paddingHorizontal: 8,
                                paddingVertical: 10,
                                borderWidth: 1,
                                borderColor: item.background,
                                borderRadius: 12,
                                backgroundColor: item.background,
                            }}
                        >
                            <Ionicons
                                name={item.icon}
                                size={16}
                                color={item.foreground}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    type.caption,
                                    {
                                        fontSize: 12,
                                        lineHeight: 16,
                                        fontWeight: '600',
                                        flex: 1,
                                        minWidth: 0,
                                        color: item.foreground,
                                    },
                                ]}
                            >
                                {item.label}
                            </Text>
                            <Text
                                style={[
                                    type.body,
                                    {
                                        color: item.foreground,
                                        fontWeight: '700',
                                        fontVariant: ['tabular-nums'],
                                    },
                                ]}
                            >
                                {count(item.status)}
                            </Text>
                        </View>
                    ))}
                </View>
                <View
                    style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                        paddingTop: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                    }}
                >
                    <View
                        style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            backgroundColor: colors.action.secondary,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="swap-horizontal-outline"
                            size={20}
                            color={colors.action.onSecondary}
                            accessible={false}
                        />
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                        <Text
                            style={[
                                type.supporting,
                                {
                                    color: colors.action.onSecondary,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            {pending} pending transfers
                        </Text>
                        <Text
                            style={[
                                type.caption,
                                {
                                    fontSize: 12,
                                    lineHeight: 16,
                                    color: colors.text.muted,
                                },
                            ]}
                        >
                            Room transfer requests are counted separately.
                        </Text>
                    </View>
                </View>
            </StatisticsSection>

            <StatisticsSection
                title="Status breakdown"
                caption="Share of all current tickets"
                icon="pie-chart-outline"
            >
                {!total ? (
                    <Text
                        style={[type.supporting, { color: colors.text.muted }]}
                    >
                        No tickets recorded.
                    </Text>
                ) : (
                    statuses.map((item) => (
                        <View key={item.status} style={{ gap: 8 }}>
                            <View className="flex-row flex-wrap justify-between gap-dormly-8">
                                <Text
                                    style={[
                                        type.supporting,
                                        { color: colors.text.secondary },
                                    ]}
                                >
                                    {reportLabel(item.status)}
                                </Text>
                                <Text
                                    style={[
                                        type.supporting,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '600',
                                        },
                                    ]}
                                >
                                    {item.count}{' '}
                                    <Text
                                        style={[
                                            type.caption,
                                            { color: colors.text.muted },
                                        ]}
                                    >
                                        ·{' '}
                                        {Math.round(
                                            chartRatio(item.count, total) * 100
                                        )}
                                        %
                                    </Text>
                                </Text>
                            </View>
                            <ComparisonBar
                                value={item.count}
                                total={total}
                                color={
                                    statusColors[item.status] ??
                                    colors.text.muted
                                }
                            />
                        </View>
                    ))
                )}
            </StatisticsSection>

            <StatisticsSection
                title="Tickets by category"
                caption="Largest groups first · Current ticket counts"
                icon="list-outline"
            >
                {!categories.length ? (
                    <Text
                        style={[type.supporting, { color: colors.text.muted }]}
                    >
                        No ticket categories recorded.
                    </Text>
                ) : (
                    categories.map((category) => (
                        <View key={category.label} style={{ gap: 8 }}>
                            <View className="flex-row flex-wrap justify-between gap-dormly-8">
                                <Text
                                    style={[
                                        type.supporting,
                                        {
                                            color: colors.text.secondary,
                                            flexShrink: 1,
                                        },
                                    ]}
                                >
                                    {reportLabel(category.label)}
                                </Text>
                                <Text
                                    style={[
                                        type.supporting,
                                        {
                                            color: ticketOrange.foreground,
                                            fontWeight: '600',
                                        },
                                    ]}
                                >
                                    {category.count}
                                </Text>
                            </View>
                            <ComparisonBar
                                value={category.count}
                                total={total}
                                color={ticketOrange.bar}
                            />
                        </View>
                    ))
                )}
            </StatisticsSection>

            <StatisticsSection
                title="Monthly ticket activity"
                caption="Created and resolved in the selected period"
                icon="bar-chart-outline"
            >
                <MonthlyTicketActivity series={reportMonthlySeries(data)} />
            </StatisticsSection>
            <ActionButton
                size="form"
                label="View ticket SLA report"
                variant="primary"
                onPress={onOpenSla}
                textStyle={type.supporting}
                icon={(color) => (
                    <Ionicons
                        name="time-outline"
                        size={18}
                        color={color}
                        accessible={false}
                    />
                )}
            />
        </View>
    );
}
