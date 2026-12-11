import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import {
    DormlyShadow,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { OperationalInsights } from '@/features/reports/operational-insights.types';
import type { roomInsights } from '@/features/reports/operational-insights.utils';
import {
    chartRatio,
    reportLabel,
    reportMonthlySeries,
    reportTicketStatuses,
} from '@/features/reports/report-summary.utils';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import MonthlyTicketActivity from '@/features/tickets/components/ticket-metrics/MonthlyTicketActivity';
import { ComparisonBar } from './ReportCharts';

type Rooms = ReturnType<typeof roomInsights>;
type Icon = ComponentProps<typeof Ionicons>['name'];
const statusColors: Record<string, string> = {
    OPEN: colors.status.onWarning,
    IN_PROGRESS: colors.action.primary,
    RESOLVED: colors.status.onSuccess,
    CLOSED: colors.text.muted,
    REJECTED: colors.action.destructive,
};

function ReportSection({
    title,
    caption,
    icon,
    children,
}: {
    title: string;
    caption: string;
    icon: Icon;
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
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: colors.status.info,
                    }}
                >
                    <Ionicons
                        name={icon}
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                    <Text
                        accessibilityRole="header"
                        style={[
                            type.body,
                            { fontWeight: '600', color: colors.text.primary },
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

export default function ReportSummaryContent({
    data,
    rooms,
    onOpenSla,
    stale = false,
}: {
    data: OperationalInsights;
    rooms: Rooms;
    onOpenSla: () => void;
    stale?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const pending = data.transfers.filter(
        (item) => item.status === 'PENDING'
    ).length;
    const statuses = reportTicketStatuses(data.tickets);
    return (
        <View className="gap-dormly-12">
            {stale ? (
                <Text
                    style={[type.caption, { color: colors.status.onWarning }]}
                >
                    Refresh failed. Showing previously loaded figures.
                </Text>
            ) : null}
            <ReportSection
                title="Room occupancy"
                caption="Current assignments across all rooms"
                icon="bed-outline"
            >
                <View
                    style={{
                        flexDirection: stack ? 'column' : 'row',
                        justifyContent: 'space-between',
                        gap: 12,
                    }}
                >
                    <View style={{ gap: 4 }}>
                        <Text
                            style={[
                                type.detailTitle,
                                {
                                    color: colors.action.primary,
                                    fontVariant: ['tabular-nums'],
                                },
                            ]}
                        >
                            {rooms.totalBeds > 0
                                ? `${rooms.occupancyPercent}%`
                                : '—'}
                        </Text>
                        <Text
                            style={[
                                type.caption,
                                { color: colors.text.secondary },
                            ]}
                        >
                            {rooms.totalBeds > 0
                                ? 'of bed capacity occupied'
                                : 'No bed capacity recorded'}
                        </Text>
                    </View>
                    <View style={{ gap: 4 }}>
                        <Text
                            style={[
                                type.supporting,
                                {
                                    fontWeight: '600',
                                    color: colors.text.primary,
                                },
                            ]}
                        >
                            {rooms.fullRooms} / {rooms.totalRooms} full rooms
                        </Text>
                        <Text
                            style={[type.caption, { color: colors.text.muted }]}
                        >
                            {rooms.totalBeds} beds in total
                        </Text>
                    </View>
                </View>
                <ComparisonBar
                    value={rooms.occupiedBeds}
                    total={rooms.totalBeds}
                />
                <View className="flex-row flex-wrap justify-between gap-dormly-8">
                    <Text
                        style={[
                            type.supporting,
                            { color: colors.action.onSecondary },
                        ]}
                    >
                        {rooms.occupiedBeds} occupied
                    </Text>
                    <Text
                        style={[
                            type.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {rooms.vacantBeds} vacant
                    </Text>
                </View>
            </ReportSection>

            <ReportSection
                title="Ticket status"
                caption={`${data.tickets.length} tickets · Current records`}
                icon="ticket-outline"
            >
                {!data.tickets.length ? (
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
                                            fontWeight: '600',
                                            color: colors.text.primary,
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
                                            chartRatio(
                                                item.count,
                                                data.tickets.length
                                            ) * 100
                                        )}
                                        %
                                    </Text>
                                </Text>
                            </View>
                            <ComparisonBar
                                value={item.count}
                                total={data.tickets.length}
                                color={
                                    statusColors[item.status] ??
                                    colors.text.muted
                                }
                            />
                        </View>
                    ))
                )}
                <View
                    style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                        paddingTop: 12,
                        gap: 4,
                    }}
                >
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
                    <Text style={[type.caption, { color: colors.text.muted }]}>
                        Room transfer requests are counted separately from
                        tickets.
                    </Text>
                </View>
            </ReportSection>

            <ReportSection
                title="Monthly ticket activity"
                caption="Created and resolved in the selected period"
                icon="bar-chart-outline"
            >
                <MonthlyTicketActivity series={reportMonthlySeries(data)} />
            </ReportSection>

            <ReportSection
                title="Occupancy by building"
                caption="Compare occupied beds as a share of each building’s capacity"
                icon="business-outline"
            >
                {!rooms.byBuilding.length ? (
                    <Text
                        style={[type.supporting, { color: colors.text.muted }]}
                    >
                        No buildings recorded.
                    </Text>
                ) : (
                    rooms.byBuilding.map((building) => (
                        <View key={building.id} style={{ gap: 8 }}>
                            <View className="flex-row flex-wrap justify-between gap-dormly-8">
                                <Text
                                    style={[
                                        type.supporting,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '600',
                                            flexShrink: 1,
                                        },
                                    ]}
                                >
                                    {building.name}
                                </Text>
                                <Text
                                    style={[
                                        type.supporting,
                                        { color: colors.action.primary },
                                    ]}
                                >
                                    {building.beds > 0
                                        ? `${Math.round((building.occupied / building.beds) * 100)}%`
                                        : '—'}
                                </Text>
                            </View>
                            <ComparisonBar
                                value={building.occupied}
                                total={building.beds}
                            />
                            <Text
                                style={[
                                    type.caption,
                                    { color: colors.text.muted },
                                ]}
                            >
                                {building.occupied} / {building.beds} beds ·{' '}
                                {building.rooms} rooms
                                {building.beds === 0
                                    ? ' · No capacity recorded'
                                    : building.occupied > building.beds
                                      ? ' · Above capacity'
                                      : ''}
                            </Text>
                        </View>
                    ))
                )}
            </ReportSection>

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
            <Text
                style={[
                    type.caption,
                    { color: colors.text.muted, paddingBottom: 8 },
                ]}
            >
                Room and ticket totals reflect current records. Monthly activity
                covers only the periods supplied by analytics.
            </Text>
        </View>
    );
}
