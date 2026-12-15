import ActionButton, { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { FilterChip } from '@/components/forms/SelectionControls';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import { useAppNotifications } from '@/providers/AppNotificationsProvider';
import {
    notificationPalette,
    type AppInboxItem,
} from '@/features/notifications/app-notifications.utils';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import SectionCard from '@/components/ui/SectionCard';
import { DormlyColors as colors } from '@/theme/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AppNotificationInbox({
    showBack = false,
}: {
    showBack?: boolean;
}) {
    const inbox = useAppNotifications();
    const router = useRouter();
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [readingId, setReadingId] = useState<string | null>(null);
    const { refresh, student } = inbox;
    useFocusEffect(
        useCallback(() => {
            if (student) refresh();
        }, [student, refresh])
    );
    const items = unreadOnly
        ? inbox.items.filter(
              (item) =>
                  (student && item.id === readingId) ||
                  !inbox.readIds.includes(item.id)
          )
        : inbox.items;
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Notifications"
                        subtitle="Messages sent to your account"
                        onBack={showBack ? () => router.back() : undefined}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="px-4 mt-2"
                    contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={inbox.refreshing}
                            onRefresh={inbox.refresh}
                            tintColor="#2563EB"
                        />
                    }
                >
                    <FeatureInfo icon="notifications-outline">
                        {student
                            ? 'Incident read status syncs with your account. Read status for general messages stays on this device. The Unread filter shows loaded messages.'
                            : 'Your in-app messages appear here. Tap a message to read it. Read status is saved on this device only. Unread counts cover the loaded messages; load older messages to include them.'}
                    </FeatureInfo>
                    <View className="flex-row flex-wrap gap-[8px] items-center">
                        {[false, true].map((unread) => (
                            <FilterChip
                                key={String(unread)}
                                label={unread ? 'Unread' : 'All'}
                                count={unread ? inbox.loadedUnread : undefined}
                                selected={unreadOnly === unread}
                                selectedPalette={{
                                    fill: '#2563EB',
                                    ink: '#FFFFFF',
                                    border: '#2563EB',
                                }}
                                onPress={() => {
                                    setReadingId(null);
                                    setUnreadOnly(unread);
                                }}
                            />
                        ))}
                        <ActionButton
                            label="Read loaded messages"
                            colorStyle="ghost"
                            colorFamily="blue"
                            size="standard"
                            style={{ marginLeft: 'auto', maxWidth: '100%' }}
                            disabled={
                                (!student && !inbox.readReady) || inbox.loadedUnread === 0
                            }
                            onPress={() => inbox.markRead(inbox.items.map((item) => item.id))}
                        />
                    </View>
                    <Text className="text-slate-500 text-xs">
                        {inbox.connected
                            ? 'Live updates connected'
                            : 'Automatic refresh while the app is open'}
                    </Text>
                    {inbox.incidentCountError ? (
                        <Text
                            onPress={refresh}
                            className="text-slate-600 text-xs"
                        >
                            Could not refresh the incident unread count. Tap to
                            retry.
                        </Text>
                    ) : student && inbox.incidentUnread !== undefined ? (
                        <Text className="text-slate-600 text-xs">
                            Unread incident notifications on your account:{' '}
                            {inbox.incidentUnread}
                        </Text>
                    ) : null}
                    {inbox.loading ? (
                        <ActivityIndicator color="#2563EB" />
                    ) : null}
                    {inbox.error ? (
                        <Text
                            onPress={inbox.refresh}
                            className="bg-red-50 rounded-xl p-4 text-red-700"
                        >
                            Could not refresh notifications. Tap to retry.
                        </Text>
                    ) : null}
                    {items.map((item) => (
                        <InboxCard
                            key={item.id}
                            item={item}
                            read={inbox.readIds.includes(item.id)}
                            onOpenIncident={
                                student && item.incident?.id
                                    ? () =>
                                          router.push({
                                              pathname:
                                                  '/student/requests/incidents/[id]',
                                              params: {
                                                  id: item.incident!.id!,
                                              },
                                          })
                                    : undefined
                            }
                            onToggle={(expanded) => {
                                if (student && unreadOnly) {
                                    setReadingId((current) =>
                                        expanded
                                            ? item.id
                                            : current === item.id
                                              ? null
                                              : current
                                    );
                                }
                                if (expanded || !student)
                                    inbox.markRead([item.id]);
                            }}
                        />
                    ))}
                    {!inbox.loading && !inbox.error && items.length === 0 ? (
                        <Text className="bg-white rounded-xl p-5 text-slate-500">
                            {unreadOnly
                                ? 'No unread messages in the loaded list.'
                                : 'No notifications yet.'}
                        </Text>
                    ) : null}
                    {inbox.more ? (
                        <LabeledButton
                            size="standard"
                            disabled={inbox.loadingMore}
                            onPress={inbox.loadMore}
                            className="bg-blue-50 items-center"
                        >
                            <ButtonLabel className="text-blue-700">
                                {inbox.loadingMore
                                    ? 'Loading...'
                                    : 'Load older messages'}
                            </ButtonLabel>
                        </LabeledButton>
                    ) : null}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function InboxCard({
    item,
    read,
    onToggle,
    onOpenIncident,
}: {
    item: AppInboxItem;
    read: boolean;
    onToggle: (expanded: boolean) => void;
    onOpenIncident?: () => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const palette = notificationPalette(item.priority);
    return (
        <SectionCard
            variant="elevated"
            className="border"
            style={{
                padding: 0,
                backgroundColor: read ? colors.surface.default : colors.status.info,
                borderColor: read ? colors.border.decorative : colors.action.secondary,
            }}
        >
            <TouchableOpacity
                onPress={() => {
                    setExpanded(!expanded);
                    onToggle(!expanded);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                activeOpacity={0.75}
                className="min-h-[48px] flex-row items-start gap-dormly-8 p-dormly-card"
            >
                <View
                    className="h-10 w-10 shrink-0 items-center justify-center rounded-dormly-control"
                    style={{ backgroundColor: palette.badge }}
                >
                    <Ionicons name={palette.icon} size={20} color={palette.color} accessible={false} />
                </View>
                <View className="min-w-0 flex-1 gap-dormly-8">
                    <View className="flex-row items-start gap-dormly-4">
                        {!read ? <View accessible={false} className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-dormly-action-primary" /> : null}
                        <Text
                            accessibilityLabel={read ? undefined : `Unread, ${item.title}`}
                            className="min-w-0 flex-1 text-[14px] leading-[20px] font-bold text-dormly-text-primary"
                        >
                            {item.title}
                        </Text>
                    </View>
                    {item.incident ? (
                        <Text className="text-[12px] leading-4 font-semibold text-dormly-action-on-secondary">
                            {item.incident.code ? `Incident · ${item.incident.code}` : 'Incident update'}
                        </Text>
                    ) : null}
                    {item.message ? (
                        <Text numberOfLines={expanded ? undefined : 3} className="text-[13px] leading-[18px] text-dormly-text-secondary">
                            {item.message}
                        </Text>
                    ) : null}
                    <View className="flex-row flex-wrap items-center gap-dormly-8">
                        <View className="max-w-full flex-row items-center gap-dormly-4">
                            <Ionicons name="time-outline" size={14} color={colors.text.secondary} accessible={false} />
                            <Text className="shrink text-[12px] leading-4 text-dormly-text-secondary">
                                {new Date(item.createdAt).toLocaleString()}
                            </Text>
                        </View>
                        <NotificationPriorityBadge variant="everyday" priority={item.priority} />
                    </View>
                </View>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.text.secondary} accessible={false} />
            </TouchableOpacity>
            {expanded && onOpenIncident ? (
                <View className="px-dormly-card pb-dormly-8">
                    <ActionButton
                        label="View incident timeline"
                        colorStyle="ghost"
                        colorFamily="blue"
                        size="compact"
                        style={{ alignSelf: 'flex-end' }}
                        onPress={onOpenIncident}
                    />
                </View>
            ) : null}
        </SectionCard>
    );
}
