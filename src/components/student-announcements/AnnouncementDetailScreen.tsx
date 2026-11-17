import { getPublicAnnouncement } from '@/api/studentServicesApi';
import NotificationPriorityBadge from '@/components/NotificationPriorityBadge';
import ServicePage, {
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/utils/app-notifications';
import { serviceTime } from '@/utils/student-services';
import { isAxiosError } from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function AnnouncementDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const query = useStudentServiceQuery(['announcement', id], () =>
        getPublicAnnouncement(id)
    );
    const unavailable =
        isAxiosError(query.error) &&
        [403, 404].includes(query.error.response?.status ?? 0);
    const item = unavailable ? undefined : query.data;
    const priority = parseNotificationPriority(item?.priority),
        palette = notificationPalette(priority);
    return (
        <ServicePage
            title="Announcement"
            subtitle="Dormitory noticeboard"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            {query.isLoading ? (
                <ServiceState loading title="Loading announcement..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title={
                        unavailable
                            ? 'Announcement unavailable'
                            : 'Could not refresh announcement'
                    }
                    message={
                        unavailable
                            ? 'This announcement was removed or is no longer available. Go back to the noticeboard.'
                            : 'Check your connection and try again.'
                    }
                    retry={unavailable ? undefined : () => void query.refetch()}
                />
            ) : null}
            {item ? (
                <View
                    className="rounded-2xl border p-5 gap-4"
                    style={{
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                    }}
                >
                    <NotificationPriorityBadge priority={priority} />
                    <Text className="text-slate-800 text-2xl font-bold">
                        {item.title}
                    </Text>
                    <Text className="text-slate-500 text-xs">
                        {serviceTime(item.createdAt)}
                        {item.author ? ` · ${item.author}` : ''}
                    </Text>
                    <Text
                        selectable
                        className="text-slate-700 text-base leading-7"
                    >
                        {item.content}
                    </Text>
                </View>
            ) : null}
        </ServicePage>
    );
}
