import { notificationKeys } from '@/features/notifications/notifications.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import {
    getNotificationLog,
    getNotificationLogs,
    type NotificationLog,
} from '@/features/notifications/notification.api';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import ActionButton from '@/components/ui/ActionButton';
import FormField from '@/components/forms/FormField';
import ListRefreshButton from '@/components/layout/header/ListRefreshButton';
import { ManagementFilterPanel } from '@/components/forms/ManagementListControls';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { ReactNode } from 'react';
import NotificationHistoryCard, {
    historyTypography,
} from './NotificationHistoryCard';
import { parseNotificationPriority } from '@/features/notifications/app-notifications.utils';
import {
    ActivityIndicator,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';

export interface NotificationHistoryParts {
    filters: ReactNode;
    heading: ReactNode;
    content: ReactNode;
}

export default function NotificationHistory({
    render,
}: { render?: (parts: NotificationHistoryParts) => ReactNode } = {}) {
    const scope = queryScope(useAuth().session);
    const [recipientInput, setRecipientInput] = useState('');
    const [recipient, setRecipient] = useState('');
    const [channel, setChannel] = useState('All');
    const [status, setStatus] = useState('All');
    const filters = {
        ...(recipient ? { recipient } : {}),
        ...(channel !== 'All' ? { channel } : {}),
        ...(status !== 'All' ? { status } : {}),
    };
    const logs = useInfiniteQuery({
        queryKey: notificationKeys.operatorLogList(filters, scope),
        queryFn: ({ pageParam }) => getNotificationLogs(filters, pageParam),
        initialPageParam: 0,
        getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
    });
    const entries = logs.data?.pages.flatMap((page) => page.content) ?? [];
    const { width, fontScale } = useWindowDimensions();
    const parts: NotificationHistoryParts = {
        filters: (
            <View className="gap-dormly-8">
                <View className="flex-row items-end gap-dormly-8">
                    <FormField
                        label="Recipient"
                        value={recipientInput}
                        onChangeText={setRecipientInput}
                        placeholder="Exact email / identifier"
                        autoCapitalize="none"
                        labelStyle={historyTypography.label}
                        focusAppearance="border"
                        containerProps={{ style: { flex: 1, minWidth: 0 } }}
                        style={[
                            historyTypography.body,
                            { minHeight: 48, padding: 12 },
                        ]}
                    />
                    <ActionButton
                        colorStyle="primary"
                        colorFamily="blue"
                        size="form"
                        label="Apply"
                        onPress={() => setRecipient(recipientInput.trim())}
                        textStyle={historyTypography.body}
                        style={{ minHeight: 48, paddingVertical: 8 }}
                    />
                </View>
                <ManagementFilterPanel
                    compact={width >= 360 && fontScale <= 1.3}
                    typography="form"
                    textStyle={{ fontSize: 13, lineHeight: 18 }}
                    groups={[
                        {
                            id: 'notification-channel',
                            label: 'Channel',
                            icon: 'paper-plane-outline',
                            value: channel,
                            onChange: setChannel,
                            options: [
                                'All',
                                'EMAIL',
                                'PUSH',
                                'SMS',
                                'WEBSOCKET',
                            ].map((value) => ({
                                value,
                                label:
                                    value === 'WEBSOCKET'
                                        ? 'In-app'
                                        : value === 'EMAIL'
                                          ? 'Email'
                                          : value === 'PUSH'
                                            ? 'Push'
                                            : value,
                            })),
                        },
                        {
                            id: 'notification-status',
                            label: 'Status',
                            icon: 'filter-outline',
                            value: status,
                            onChange: setStatus,
                            options: [
                                'All',
                                'QUEUED',
                                'SUCCESS',
                                'FAILED',
                                'DEAD',
                            ].map((value) => ({
                                value,
                                label:
                                    value === 'All'
                                        ? 'All'
                                        : value.charAt(0) +
                                          value.slice(1).toLowerCase(),
                            })),
                        },
                    ]}
                />
            </View>
        ),
        heading: (
            <View className="flex-row items-center gap-dormly-8">
                <Text
                    accessibilityRole="header"
                    style={[
                        type.supporting,
                        {
                            flex: 1,
                            color: colors.text.primary,
                            fontWeight: '700',
                        },
                    ]}
                >
                    Send history ({logs.data?.pages[0]?.totalElements ?? '—'})
                </Text>
                <ListRefreshButton
                    busy={logs.isFetching}
                    onPress={() => void logs.refetch()}
                />
            </View>
        ),
        content: (
            <View className="gap-dormly-12">
                <Text
                    style={[
                        historyTypography.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    One record per recipient and channel. Server status does not
                    confirm receipt or reading.
                </Text>
                {logs.isLoading ? (
                    <ActivityIndicator color={colors.action.primary} />
                ) : null}
                {logs.isError ? (
                    <ActionButton
                        size="standard"
                        label={
                            entries.length
                                ? 'Could not refresh history. Showing previous records. Retry'
                                : 'Could not load history. Retry'
                        }
                        colorStyle="outline"
                        colorFamily="blue"
                        onPress={() => void logs.refetch()}
                        textStyle={historyTypography.caption}
                    />
                ) : null}
                {entries.map((entry) => (
                    <LogCard key={entry.eventId} entry={entry} />
                ))}
                {!logs.isLoading && !logs.isError && !entries.length ? (
                    <Text
                        style={[
                            historyTypography.body,
                            {
                                padding: 16,
                                borderRadius: 16,
                                color: colors.text.muted,
                                backgroundColor: colors.surface.default,
                            },
                        ]}
                    >
                        No matching notification records.
                    </Text>
                ) : null}
                {logs.hasNextPage ? (
                    <ActionButton
                        size="standard"
                        label={
                            logs.isFetchingNextPage ? 'Loading...' : 'Load more'
                        }
                        busy={logs.isFetchingNextPage}
                        variant="secondary"
                        onPress={() => void logs.fetchNextPage()}
                        textStyle={historyTypography.body}
                    />
                ) : null}
            </View>
        ),
    };
    return render ? (
        render(parts)
    ) : (
        <View className="gap-dormly-12">
            {parts.filters}
            {parts.heading}
            {parts.content}
        </View>
    );
}

function LogCard({ entry }: { entry: NotificationLog }) {
    const scope = queryScope(useAuth().session);
    const [expanded, setExpanded] = useState(false);
    const detail = useQuery({
        queryKey: notificationKeys.operatorLog(entry.eventId, scope),
        queryFn: () => getNotificationLog(entry.eventId),
        enabled: expanded,
        staleTime: 0,
    });
    const item = detail.data ?? entry;
    const priority =
        parseNotificationPriority(item.priority) ??
        parseNotificationPriority(item.metadata?.priority);
    return (
        <NotificationHistoryCard
            entry={entry}
            item={item}
            priority={priority}
            expanded={expanded}
            fetching={detail.isFetching}
            error={detail.isError}
            onToggle={() => setExpanded((current) => !current)}
            onRetry={() => void detail.refetch()}
        />
    );
}
