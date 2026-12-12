import type { NotificationLog } from '@/features/notifications/notification.api';
import ActionButton from '@/components/ui/ActionButton';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import SemanticBadge from '@/components/ui/SemanticBadge';
import {
    DormlyShadow,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import {
    notificationPalette,
    type InboxPriority,
} from '@/features/notifications/app-notifications.utils';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

// Local density override requested for Send history; shared app typography stays unchanged.
export const historyTypography = {
    body: { ...type.supporting, fontSize: 13, lineHeight: 18 },
    label: { ...type.fieldLabel, fontSize: 13, lineHeight: 18 },
    caption: { ...type.caption, fontSize: 12, lineHeight: 16 },
} as const;

export default function NotificationHistoryCard({
    entry,
    item,
    priority,
    expanded,
    fetching,
    error,
    onToggle,
    onRetry,
}: {
    entry: NotificationLog;
    item: NotificationLog;
    priority?: InboxPriority;
    expanded: boolean;
    fetching: boolean;
    error: boolean;
    onToggle: () => void;
    onRetry: () => void;
}) {
    const palette = notificationPalette(priority);
    const tone =
        item.status === 'SUCCESS'
            ? 'success'
            : ['FAILED', 'DEAD'].includes(item.status)
              ? 'danger'
              : item.status === 'QUEUED'
                ? 'warning'
                : 'neutral';
    return (
        <View
            style={{
                padding: 12,
                gap: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: palette.border,
                backgroundColor: colors.surface.default,
                boxShadow: DormlyShadow.listItem.boxShadow,
            }}
        >
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${expanded ? 'Hide' : 'View'} details for ${entry.subject || 'Notification'}`}
                accessibilityState={{ expanded }}
                onPress={onToggle}
                activeOpacity={0.7}
                style={{ minHeight: 48, gap: 8 }}
            >
                <View className="flex-row items-start gap-dormly-8">
                    <View
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            backgroundColor: palette.badge,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={
                                entry.channel === 'EMAIL'
                                    ? 'mail-outline'
                                    : 'notifications-outline'
                            }
                            size={18}
                            color={palette.color}
                            accessible={false}
                        />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text
                            style={[
                                historyTypography.label,
                                {
                                    color: colors.text.primary,
                                },
                            ]}
                        >
                            {entry.subject || 'Notification'}
                        </Text>
                        <Text
                            style={[
                                historyTypography.body,
                                { color: colors.text.secondary },
                            ]}
                        >
                            {entry.recipient}
                        </Text>
                    </View>
                    <Ionicons
                        name={
                            expanded
                                ? 'chevron-up-outline'
                                : 'chevron-down-outline'
                        }
                        size={18}
                        color={colors.text.muted}
                        accessible={false}
                    />
                </View>
                <View className="flex-row flex-wrap items-center gap-dormly-8">
                    <SemanticBadge label={item.status} tone={tone} />
                    <Text
                        style={[
                            historyTypography.caption,
                            { color: colors.text.secondary },
                        ]}
                    >
                        {entry.channel === 'WEBSOCKET'
                            ? 'In-app'
                            : entry.channel}
                    </Text>
                    <NotificationPriorityBadge priority={priority} />
                </View>
                <Text
                    style={[
                        historyTypography.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    {new Date(entry.createdAt).toLocaleString()}
                </Text>
            </TouchableOpacity>
            {expanded ? (
                <View
                    style={{
                        gap: 12,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                    }}
                >
                    {fetching ? (
                        <ActivityIndicator color={colors.action.primary} />
                    ) : null}
                    {error ? (
                        <ActionButton
                            size="standard"
                            label="Could not refresh details. Retry"
                            colorStyle="outline"
                            colorFamily="blue"
                            onPress={onRetry}
                            textStyle={historyTypography.caption}
                        />
                    ) : null}
                    <View
                        style={{
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.surface.subtle,
                        }}
                    >
                        <Text
                            selectable
                            style={[
                                historyTypography.body,
                                { color: colors.text.primary },
                            ]}
                        >
                            {item.message || 'No message'}
                        </Text>
                    </View>
                    <Text
                        selectable
                        style={[
                            historyTypography.caption,
                            { color: colors.text.muted },
                        ]}
                    >
                        Event: {item.eventId}
                    </Text>
                    <Text
                        style={[
                            historyTypography.caption,
                            { color: colors.text.muted },
                        ]}
                    >
                        Source: {item.sourceService} · Retries:{' '}
                        {item.retryCount}
                    </Text>
                    {item.processedAt ? (
                        <Text
                            style={[
                                historyTypography.caption,
                                { color: colors.text.muted },
                            ]}
                        >
                            Processed:{' '}
                            {new Date(item.processedAt).toLocaleString()}
                        </Text>
                    ) : null}
                    {item.errorMessage ? (
                        <Text
                            selectable
                            style={[
                                historyTypography.body,
                                { color: colors.action.destructive },
                            ]}
                        >
                            {item.errorMessage}
                        </Text>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}
