import SemanticBadge from '@/components/ui/SemanticBadge';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import type {
    TicketHistoryEntry,
    TicketReopenRequest,
} from '@/features/tickets/ticket-workflow.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

function eventIcon(type: string): keyof typeof Ionicons.glyphMap {
    const value = type.toUpperCase();
    if (value.includes('ASSIGN')) return 'people-outline';
    if (value.includes('PRIORITY')) return 'flag-outline';
    if (value.includes('DEADLINE') || value.includes('SLA'))
        return 'calendar-outline';
    if (value.includes('COMMENT')) return 'chatbubble-outline';
    if (value.includes('REOPEN')) return 'refresh-outline';
    if (value.includes('REJECT')) return 'close-outline';
    if (value.includes('RESOLV') || value.includes('CLOSE'))
        return 'checkmark-done-outline';
    return 'time-outline';
}

export function HistoryEventItem({
    entry, detail, spacingAfter = 12, showActor = true,
}: {
    entry: TicketHistoryEntry;
    detail?: string;
    spacingAfter?: number;
    showActor?: boolean;
}) {
    return (
        <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ alignItems: 'center', width: 28 }}>
                <View
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: colors.status.info,
                    }}
                >
                    <Ionicons
                        name={eventIcon(entry.type)}
                        size={16}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View
                    style={{
                        width: 1,
                        flex: 1,
                        minHeight: 12,
                        backgroundColor: colors.border.decorative,
                        marginTop: 4,
                    }}
                />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4, paddingBottom: spacingAfter }}>
                <View className="flex-row flex-wrap items-center gap-dormly-8">
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            {
                                flexShrink: 1,
                                color: colors.text.primary,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        {ticketLabel(entry.type)}
                    </Text>
                    {entry.visibility === 'INTERNAL' ? (
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: colors.text.muted },
                            ]}
                        >
                            Internal
                        </Text>
                    ) : null}
                </View>
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.text.secondary },
                    ]}
                >
                    {showActor ? `${entry.actorName || 'System'} · ` : null}
                    {ticketTime(entry.occurredAt)}
                    {detail ? ` · ${detail}` : ''}
                </Text>
                {entry.toStatus ? (
                    <View className="flex-row flex-wrap items-center gap-dormly-4">
                        {entry.fromStatus ? (
                            <>
                                <Text
                                    style={[
                                        DormlyTypography.caption,
                                        { color: colors.text.muted },
                                    ]}
                                >
                                    {ticketLabel(entry.fromStatus)}
                                </Text>
                                <Ionicons
                                    name="arrow-forward-outline"
                                    size={14}
                                    color={colors.text.muted}
                                    accessible={false}
                                />
                            </>
                        ) : null}
                        <Text
                            style={[
                                DormlyTypography.caption,
                                {
                                    color: colors.selection.foreground,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            {ticketLabel(entry.toStatus)}
                        </Text>
                    </View>
                ) : null}
                {entry.note ? (
                    <Text
                        selectable
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {entry.note}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}

export function ReopenReviewItem({
    request,
}: {
    request: TicketReopenRequest;
}) {
    const tone =
        request.status === 'PENDING'
            ? 'warning'
            : request.status === 'APPROVED'
              ? 'success'
              : request.status === 'REJECTED'
                ? 'danger'
                : 'neutral';
    return (
        <View
            style={{
                padding: 12,
                gap: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border.decorative,
            }}
        >
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <View className="flex-row items-center gap-dormly-8">
                    <Ionicons
                        name="refresh-outline"
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.primary, fontWeight: '600' },
                        ]}
                    >
                        Reopening review
                    </Text>
                </View>
                <SemanticBadge
                    label={ticketLabel(request.status)}
                    tone={tone}
                />
            </View>
            <Text
                style={[DormlyTypography.caption, { color: colors.text.muted }]}
            >
                {request.requesterName || 'Resident'} ·{' '}
                {ticketTime(request.requestedAt)}
            </Text>
            <Text
                selectable
                style={[
                    DormlyTypography.supporting,
                    { color: colors.text.secondary },
                ]}
            >
                {request.reason}
            </Text>
            {request.decisionReason ? (
                <View
                    style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                        paddingTop: 8,
                        gap: 4,
                    }}
                >
                    <Text
                        style={[
                            DormlyTypography.caption,
                            { color: colors.text.muted },
                        ]}
                    >
                        Review note
                    </Text>
                    <Text
                        selectable
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {request.decisionReason}
                    </Text>
                </View>
            ) : null}
            {request.reviewedAt ? (
                <Text
                    style={[
                        DormlyTypography.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    {request.reviewerName || 'Management'} ·{' '}
                    {ticketTime(request.reviewedAt)}
                </Text>
            ) : null}
        </View>
    );
}
