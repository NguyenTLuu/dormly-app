import type {
    AdminTicketDetail,
    AdminTicketStatus,
} from '@/features/tickets/operator-ticket.types';
import type { TicketDetail } from '@/features/tickets/ticket.types';
import { ticketLabel } from '@/features/tickets/student-tickets.utils';
import SectionCard from '@/components/ui/SectionCard';
import { FactDivider } from '@/components/data-display/DetailFacts';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import { DormlyColors as colors, DormlyPrimitives } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});

function formatDateTime(value: string) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Unknown';
    return `${dateFormat.format(date)} · ${timeFormat.format(date)}`;
}

const statusColors: Record<AdminTicketStatus, string> = {
    OPEN: 'bg-dormly-action-secondary text-dormly-action-on-secondary',
    IN_PROGRESS: 'bg-orange-50 text-orange-700',
    RESOLVED: 'bg-emerald-50 text-emerald-700',
    REJECTED: 'bg-red-50 text-red-700',
    CLOSED: 'bg-purple-50 text-purple-700',
};

export default function TicketDetailSummary(
    props:
        | { ticket: AdminTicketDetail; student?: false }
        | { ticket: TicketDetail; student: true }
) {
    const { ticket } = props;
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    const [fill, ink] = (
        statusColors[ticket.status] ?? 'bg-slate-100 text-slate-700'
    ).split(' ');
    const frame = {
        flexDirection: stacked ? 'column' : 'row',
        borderWidth: 1,
        borderColor: colors.border.decorative,
    } as const;

    return (
        <SectionCard
            variant="grouped"
            className="mb-dormly-16"
            style={{ padding: 0 }}
        >
            <View className="overflow-hidden rounded-dormly-card bg-dormly-status-info">
                <View
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    className="absolute inset-0 items-end justify-end"
                >
                    <Svg
                        width="52%"
                        height={36}
                        viewBox="0 0 200 40"
                        preserveAspectRatio="none"
                    >
                        <Path
                            d="M0 40C70 29 109 -12 200 24V40Z"
                            fill={DormlyPrimitives.color.blue[100]}
                        />
                        <Path
                            d="M87 40C126 13 167 4 200 0V40Z"
                            fill={DormlyPrimitives.color.blue[200]}
                            opacity={0.4}
                        />
                    </Svg>
                </View>
                <View className="flex-row items-start gap-dormly-8 p-dormly-16">
                    <View className="h-12 w-12 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                        <Ionicons
                            name="ticket-outline"
                            size={27}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <View className="min-w-0 flex-1 gap-dormly-4">
                        <Text
                            selectable
                            className="font-bold text-dormly-action-primary"
                            style={{ fontSize: 14, lineHeight: 20 }}
                        >
                            {ticket.code}
                            {props.student
                                ? ` · ${ticketLabel(props.ticket.category)}`
                                : null}
                        </Text>
                        <Text
                            accessibilityRole="header"
                            className="font-bold text-dormly-text-primary"
                            style={{ fontSize: 16, lineHeight: 22 }}
                        >
                            {ticket.title}
                        </Text>
                    </View>
                    <View className="max-w-[38%] items-end gap-dormly-8">
                        <View
                            className={`rounded-full px-dormly-8 py-dormly-4 ${fill}`}
                        >
                            <Text
                                className={`font-semibold ${ink}`}
                                style={{ fontSize: 12, lineHeight: 16 }}
                            >
                                {ticket.status.replaceAll('_', ' ')}
                            </Text>
                        </View>
                        <DomainStatusBadge
                            domain="ticketPriority"
                            value={ticket.priority}
                        />
                    </View>
                </View>
            </View>
            <View className="gap-dormly-8 p-dormly-12">
                <View
                    className="gap-dormly-8 rounded-dormly-control p-dormly-8"
                    style={frame}
                >
                    <SummaryFact
                        stacked={stacked}
                        icon="person-outline"
                        label="Reported by"
                        value={ticket.reporterName || 'Unknown'}
                    />
                    <FactDivider stacked={stacked} />
                    <SummaryFact
                        stacked={stacked}
                        icon="business-outline"
                        label="Location"
                        value={ticket.buildingNodeName || 'Not assigned'}
                    />
                </View>
                <View
                    className="gap-dormly-8 rounded-dormly-control p-dormly-8"
                    style={frame}
                >
                    <SummaryFact
                        stacked={stacked}
                        icon="calendar-outline"
                        label="Created"
                        value={
                            ticket.createdAt
                                ? formatDateTime(ticket.createdAt)
                                : 'Unknown'
                        }
                    />
                    <FactDivider stacked={stacked} />
                    <SummaryFact
                        stacked={stacked}
                        icon="alarm-outline"
                        label="Resolution due"
                        value={
                            ticket.resolutionDueAt
                                ? formatDateTime(ticket.resolutionDueAt)
                                : ticket.dueDate
                                  ? ticket.dueDate + ' (legacy)'
                                  : 'Not set'
                        }
                    />
                </View>
                {props.student ? (
                    <>
                        {props.ticket.resolvedAt || props.ticket.closedAt ? (
                            <View className="flex-row flex-wrap gap-dormly-8 px-dormly-4">
                                {props.ticket.resolvedAt ? (
                                    <Text
                                        className="text-dormly-text-secondary"
                                        style={{ fontSize: 12, lineHeight: 16 }}
                                    >
                                        Resolved:{' '}
                                        {formatDateTime(
                                            props.ticket.resolvedAt
                                        )}
                                    </Text>
                                ) : null}
                                {props.ticket.closedAt ? (
                                    <Text
                                        className="text-dormly-text-secondary"
                                        style={{ fontSize: 12, lineHeight: 16 }}
                                    >
                                        Closed:{' '}
                                        {formatDateTime(props.ticket.closedAt)}
                                    </Text>
                                ) : null}
                            </View>
                        ) : null}
                        <View
                            className="flex-row items-start gap-dormly-8 px-dormly-4 pt-dormly-8"
                            style={{
                                borderTopWidth: 1,
                                borderTopColor: colors.border.decorative,
                            }}
                        >
                            <Ionicons
                                name="people-outline"
                                size={18}
                                color={colors.text.secondary}
                                accessible={false}
                            />
                            <Text
                                className="min-w-0 flex-1 text-dormly-text-secondary"
                                style={{ fontSize: 13, lineHeight: 18 }}
                            >
                                Assigned to:{' '}
                                <Text className="font-semibold text-dormly-text-primary">
                                    {props.ticket.assignees
                                        ?.map((person) => person.fullName)
                                        .join(', ') || 'Awaiting assignment'}
                                </Text>
                            </Text>
                        </View>
                    </>
                ) : null}
            </View>
        </SectionCard>
    );
}

function SummaryFact({
    icon,
    label,
    value,
    stacked,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    stacked: boolean;
}) {
    return (
        <View
            className="min-w-0 flex-row items-center gap-dormly-8"
            style={stacked ? undefined : { flex: 1 }}
        >
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-dormly-status-info">
                <Ionicons
                    name={icon}
                    size={18}
                    color={colors.action.primary}
                    accessible={false}
                />
            </View>
            <View className="min-w-0 flex-1 gap-dormly-4">
                <Text
                    className="text-dormly-text-secondary"
                    style={{ fontSize: 12, lineHeight: 16 }}
                >
                    {label}
                </Text>
                <Text
                    className="font-semibold text-dormly-text-primary"
                    style={{ fontSize: 13, lineHeight: 18 }}
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}
