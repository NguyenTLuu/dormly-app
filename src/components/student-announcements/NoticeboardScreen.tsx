import { getPublicAnnouncements } from '@/api/studentServicesApi';
import FeatureInfo from '@/components/FeatureInfo';
import NotificationPriorityBadge from '@/components/NotificationPriorityBadge';
import ServicePage, {
    ServiceFilters,
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/utils/app-notifications';
import { newestFirst, serviceTime } from '@/utils/student-services';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity } from 'react-native';

export default function NoticeboardScreen() {
    const router = useRouter();
    const query = useStudentServiceQuery(
        ['announcements'],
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
            <TextInput
                accessibilityLabel="Search announcements"
                placeholder="Search announcements"
                placeholderTextColor="#64748B"
                value={search}
                onChangeText={setSearch}
                className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-800"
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
                                    '/student-services/announcements/[id]',
                                params: { id: item.id },
                            })
                        }
                        className="rounded-2xl border p-4 gap-3"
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
