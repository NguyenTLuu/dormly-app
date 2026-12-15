import type { TicketWorkflowState } from '@/features/tickets/ticket-workflow.types';
import { DormlyColors as colors, DormlyPrimitives } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type IconName = keyof typeof Ionicons.glyphMap;
const clock = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});
const calendar = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});

function deadlineText(value: string) {
    const date = new Date(value);
    return Number.isFinite(date.getTime())
        ? `${clock.format(date)} ${calendar.format(date)}`
        : 'Not recorded';
}

export default function StudentTicketActionOverview({
    ticket,
    hasActions,
}: {
    ticket: TicketWorkflowState & { status: string };
    hasActions: boolean;
}) {
    const resolved = ticket.status === 'RESOLVED';
    const deadlines: {
        label: string;
        value?: string | null;
        icon: IconName;
        emphasis?: boolean;
    }[] = [
        {
            label: 'Automatic close deadline',
            value: resolved ? ticket.confirmationDueAt : null,
            icon: 'time-outline',
            emphasis: true,
        },
        {
            label: 'First response due',
            value: ticket.responseDueAt,
            icon: 'time-outline',
        },
        {
            label: 'Resolution due',
            value: ticket.resolutionDueAt,
            icon: 'calendar-outline',
        },
        {
            label: 'Reopening eligibility ends',
            value: ticket.reopenEligibleUntil,
            icon: 'refresh-outline',
        },
    ];

    return (
        <>
            <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="absolute inset-0 items-end overflow-hidden rounded-dormly-card"
            >
                <Svg
                    width="36%"
                    height={60}
                    viewBox="0 0 140 60"
                    preserveAspectRatio="none"
                >
                    <Path
                        d="M0 0H140V60C80 60 57 20 0 0Z"
                        fill={DormlyPrimitives.color.blue[100]}
                        opacity={0.55}
                    />
                </Svg>
            </View>
            <View className="flex-row items-start gap-dormly-8">
                <View className="h-10 w-10 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                    <Ionicons
                        name="settings-outline"
                        size={23}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 items-start gap-dormly-4">
                    <Text
                        accessibilityRole="header"
                        className="font-bold text-dormly-text-primary"
                        style={{ fontSize: 16, lineHeight: 22 }}
                    >
                        Ticket actions
                    </Text>
                    {ticket.cycleNo != null ? (
                        <Text
                            className="rounded-full bg-dormly-status-info px-dormly-8 py-dormly-4 text-dormly-text-secondary"
                            style={{ fontSize: 12, lineHeight: 16 }}
                        >
                            Processing cycle: {ticket.cycleNo}
                        </Text>
                    ) : null}
                </View>
            </View>
            {!ticket.phase3EnabledAt ? (
                <Notice tone="warning">
                    Resolution tracking for this older ticket is not available
                    yet. Contact the dormitory office if you need help
                    confirming or reopening it.
                </Notice>
            ) : null}
            {resolved ? (
                <Notice tone="info">
                    Work is resolved and awaiting your confirmation. Confirm
                    after checking, or request rework.
                </Notice>
            ) : null}
            {deadlines.map(({ label, value, icon, emphasis }) =>
                value ? (
                    <View
                        key={label}
                        className="flex-row items-center gap-dormly-8 border-t border-dormly-border-decorative pt-dormly-8"
                    >
                        <View className="h-7 w-7 items-center justify-center rounded-lg bg-dormly-status-info">
                            <Ionicons
                                name={icon}
                                size={17}
                                color={colors.action.primary}
                                accessible={false}
                            />
                        </View>
                        <View className="min-w-0 flex-1 flex-row flex-wrap items-center justify-between gap-dormly-4">
                            <Text
                                className="shrink text-dormly-text-secondary"
                                style={{ fontSize: 13, lineHeight: 18 }}
                            >
                                {label}
                            </Text>
                            <Text
                                className="shrink font-semibold"
                                style={{
                                    fontSize: 13,
                                    lineHeight: 18,
                                    color: emphasis
                                        ? colors.status.onWarning
                                        : colors.text.primary,
                                }}
                            >
                                {deadlineText(value)}
                            </Text>
                        </View>
                    </View>
                ) : null
            )}
            {resolved && ticket.confirmationRemindedAt ? (
                <Notice tone="warning">
                    Please review the completed work before the confirmation
                    deadline.
                </Notice>
            ) : null}
            {ticket.closeReason ? (
                <Notice tone="neutral">
                    Closed: {ticket.closeReason.replaceAll('_', ' ')}
                </Notice>
            ) : null}
            {ticket.pendingReopenRequest ? (
                <Notice tone="warning">
                    Reopening requested — awaiting management review.
                </Notice>
            ) : null}
            {ticket.needsReassignment ? (
                <Notice tone="warning">
                    An active staff assignment is required.
                </Notice>
            ) : null}
            {!hasActions ? (
                <Notice tone="neutral">
                    No workflow actions are currently available to your account.
                </Notice>
            ) : null}
        </>
    );
}

const noticeColors = {
    info: {
        background: colors.status.info,
        ink: colors.status.onInfo,
        icon: 'information-circle-outline',
    },
    warning: { background: '#FFEDD5', ink: '#9A3412', icon: 'warning-outline' },
    neutral: {
        background: colors.status.neutral,
        ink: colors.status.onNeutral,
        icon: 'information-circle-outline',
    },
} as const;

function Notice({
    children,
    tone,
}: {
    children: ReactNode;
    tone: keyof typeof noticeColors;
}) {
    const { background, ink, icon } = noticeColors[tone];
    return (
        <View
            className="flex-row items-start gap-dormly-8 rounded-dormly-control p-dormly-8"
            style={{ backgroundColor: background }}
        >
            <Ionicons name={icon} size={18} color={ink} accessible={false} />
            <Text
                className="min-w-0 flex-1"
                style={{ fontSize: 13, lineHeight: 18, color: ink }}
            >
                {children}
            </Text>
        </View>
    );
}
