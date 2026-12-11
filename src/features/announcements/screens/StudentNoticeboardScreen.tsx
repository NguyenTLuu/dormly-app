import { announcementKeys } from '@/features/announcements/announcements.keys';
import OperationalSearchField from '@/components/OperationalSearchField';
import { getPublicAnnouncements } from '@/features/announcements/student-announcement.api';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import ServicePage, {
    ServiceFilters,
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/features/notifications/app-notifications.utils';
import { newestFirst, serviceTime } from '@/features/account/student-services.utils';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

export default function NoticeboardScreen() {
    const router = useRouter();
    const query = useStudentServiceQuery(
        announcementKeys.studentList,
        getPublicAnnouncements
    );
    const [search, setSearch] = useState('');
    const [priority, setPriority] = useState('All');
    const notices = [...(query.data ?? [])]
        .filter(
            (item) =>
                (priority === 'All' ||
                    parseNotificationPriority(item.priority) === priority) &&
                `${item.title} ${item.content} ${item.author ?? ''}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase())
        )
        .sort((a, b) => newestFirst(a.createdAt, b.createdAt));
    return (
        <ServicePage
            title="Noticeboard"
            subtitle="Announcements for the dormitory community"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            <FeatureInfo>
                General announcements appear here. Your personal messages remain
                in the Notification tab.
            </FeatureInfo>
            <OperationalSearchField
                accessibilityLabel="Search announcements"
                placeholder="Search announcements"
                placeholderTextColor="#64748B"
                value={search}
                onChangeText={setSearch}

            />
            <ServiceFilters
                values={['All', 'Normal', 'Important', 'Emergency'].map(
                    (value) => ({ value, label: value })
                )}
                selected={priority}
                onChange={setPriority}
            />
            {query.isLoading ? (
                <ServiceState loading title="Loading announcements..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title="Could not refresh announcements"
                    message="Pull down or retry to check for updates."
                    retry={() => void query.refetch()}
                />
            ) : null}
            {notices.map((item) => {
                const level = parseNotificationPriority(item.priority),
                    palette = notificationPalette(level);
                return (
                    <TouchableOpacity
                        key={item.id}
                        accessibilityRole="button"
                        onPress={() =>
                            router.push({
                                pathname:
                                    '/student/services/announcements/[id]',
                                params: { id: item.id },
                            })
                        }
                        className="rounded-2xl border p-4 gap-3 shadow-dormly-card"
                        style={{
                            backgroundColor: palette.background,
                            borderColor: palette.border,
                        }}
                    >
                        <NotificationPriorityBadge priority={level} />
                        <Text
                            className="text-slate-800 text-lg font-bold"
                            numberOfLines={2}
                        >
                            {item.title}
                        </Text>
                        <Text
                            className="text-slate-600 leading-6"
                            numberOfLines={3}
                        >
                            {item.content}
                        </Text>
                        <Text className="text-slate-500 text-xs">
                            {serviceTime(item.createdAt)}
                            {item.author ? ` · ${item.author}` : ''}
                        </Text>
                        <Text className="text-blue-700 text-sm font-bold">
                            Read announcement
                        </Text>
                    </TouchableOpacity>
                );
            })}
            {!query.isLoading && !query.isError && notices.length === 0 ? (
                <ServiceState
                    title={
                        search || priority !== 'All'
                            ? 'No matching announcements'
                            : 'No announcements yet'
                    }
                    message={
                        search || priority !== 'All'
                            ? 'Try another search or priority.'
                            : 'New dormitory announcements will appear here.'
                    }
                />
            ) : null}
        </ServicePage>
    );
}
