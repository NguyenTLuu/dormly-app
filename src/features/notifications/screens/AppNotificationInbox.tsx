import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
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
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="standard"
                            disabled={
                                (!student && !inbox.readReady) || inbox.loadedUnread === 0
                            }
                            onPress={() => inbox.markRead(inbox.items.map((item) => item.id))}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Read loaded messages</> })}</>
                            )}
                        </LabeledButton>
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
        <View>
            <TouchableOpacity
                onPress={() => {
                    setExpanded(!expanded);
                    onToggle(!expanded);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                className="rounded-2xl border p-4 gap-2 shadow-dormly-card"
                style={{
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                }}
            >
                <View className="flex-row items-start gap-3">
                    <Text className="flex-1 font-bold text-slate-800">
                        {item.title}
                    </Text>
                    {!read ? (
                        <View className="w-2.5 h-2.5 mt-1 rounded-full bg-blue-600" />
                    ) : null}
                </View>
                {item.incident ? (
                    <Text className="text-blue-700 text-xs font-semibold">
                        {item.incident.code
                            ? `Incident · ${item.incident.code}`
                            : 'Incident update'}
                    </Text>
                ) : null}
                <NotificationPriorityBadge priority={item.priority} />
                <Text
                    numberOfLines={expanded ? undefined : 3}
                    className="text-slate-600 leading-5"
                >
                    {item.message}
                </Text>
                <Text className="text-slate-400 text-xs">
                    {new Date(item.createdAt).toLocaleString()}
                </Text>
            </TouchableOpacity>
            {expanded && onOpenIncident ? (
                <LabeledButton
                    colorStyle="outline"
                    colorFamily="blue"
                    size="compact"
                    accessibilityRole="button"
                    onPress={onOpenIncident}
                    className="justify-center"
                >
                    {({ label: renderLabel }) => (
                        <>{renderLabel({ children: <>View incident timeline</> })}</>
                    )}
                </LabeledButton>
            ) : null}
        </View>
    );
}
