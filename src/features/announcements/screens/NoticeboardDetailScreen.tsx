import { matchesStudentService } from '@/features/account/account.keys';
import { announcementKeys } from '@/features/announcements/announcements.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { deleteAdminAnnouncement } from '@/features/announcements/announcement.api';
import { getPublicAnnouncement } from '@/features/announcements/student-announcement.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import { ServiceState } from '@/features/account/components/ServicePage';
import { useRefreshNoticeboard } from '@/features/announcements/hooks/useNoticeboard';
import type { AdminAnnouncement } from '@/features/announcements/announcement.types';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/features/notifications/app-notifications.utils';
import { serviceTime } from '@/features/account/student-services.utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
    useFocusEffect,
    useIsFocused,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, RefreshControl, Text, View } from 'react-native';
import { toast } from 'sonner-native';

export default function NoticeboardDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session, hasRole } = useAuth();
    const router = useRouter();
    const focused = useIsFocused();
    const refresh = useRefreshNoticeboard();
    const client = useQueryClient();
    const [confirmDelete, setConfirmDelete] = useState(false);
    const query = useQuery({
        queryKey: announcementKeys.operatorDetail(session?.userId, id),
        queryFn: () => getPublicAnnouncement(id),
        enabled: Boolean(id && session?.userId) && focused,
        refetchInterval: focused ? 30000 : false,
        retry: (count, error) =>
            !(
                isAxiosError(error) &&
                [403, 404].includes(error.response?.status ?? 0)
            ) && count < 2,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (id && session?.userId) void refetch();
        }, [id, session?.userId, refetch])
    );
    const unavailable =
        isAxiosError(query.error) &&
        [403, 404].includes(query.error.response?.status ?? 0);
    const item = unavailable ? undefined : query.data;
    const priority = parseNotificationPriority(item?.priority),
        palette = notificationPalette(priority);
    const remove = useMutation({
        mutationFn: () => {
            if (!hasRole('ADMIN'))
                throw new Error('Only an Admin can delete announcements.');
            return deleteAdminAnnouncement(id);
        },
        onSuccess: () => {
            setConfirmDelete(false);
            client.setQueriesData<AdminAnnouncement[]>(
                { queryKey: announcementKeys.operatorLists },
                (old) => old?.filter((notice) => notice.id !== id)
            );
            client.setQueriesData<AdminAnnouncement[]>(
                {
                    predicate: (q) =>
                        matchesStudentService(q.queryKey, announcementKeys.studentList),
                },
                (old) => old?.filter((notice) => notice.id !== id)
            );
            refresh();
            toast.success('Announcement deleted');
            router.replace('/operations/dashboard/noticeboard');
        },
        onError: () =>
            toast.error('Could not delete announcement', {
                description: 'Refresh and try again.',
            }),
    });
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Announcement"
                        subtitle="Public dormitory notice"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace(
                                      '/operations/dashboard/noticeboard'
                                  )
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="mt-2"
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingBottom: 40,
                        gap: 16,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={query.isRefetching}
                            onRefresh={() => void refetch()}
                            tintColor="#2563EB"
                        />
                    }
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
                                    ? 'This notice was removed or is no longer available. Go back to the noticeboard.'
                                    : 'Check your connection and try again.'
                            }
                            retry={
                                unavailable ? undefined : () => void refetch()
                            }
                        />
                    ) : null}
                    {item ? (
                        <>
                            <View
                                className="rounded-2xl border p-5 gap-4"
                                style={{
                                    backgroundColor: palette.background,
                                    borderColor: palette.border,
                                }}
                            >
                                <NotificationPriorityBadge
                                    priority={priority}
                                />
                                <Text className="text-slate-800 text-2xl font-bold">
                                    {item.title}
                                </Text>
                                <Text className="text-slate-500 text-xs">
                                    Published: {serviceTime(item.createdAt)}
                                    {item.author ? ` · ${item.author}` : ''}
                                </Text>
                                <Text
                                    selectable
                                    className="text-slate-700 text-base leading-7"
                                >
                                    {item.content}
                                </Text>
                            </View>
                            {hasRole('ADMIN') ? (
                                <>
                                    <FeatureInfo>
                                        Residents can read this announcement
                                        from their Noticeboard. Deleting it
                                        removes the public notice; personal
                                        notifications already sent are
                                        unaffected.
                                    </FeatureInfo>
                                    <LabeledButton
                                        colorStyle="saturated"
                                        colorFamily="red"
                                        size="form"
                                        accessibilityRole="button"
                                        disabled={remove.isPending}
                                        onPress={() => setConfirmDelete(true)}
                                        className="items-center"
                                    >
                                        {({ label: renderLabel }) => (
                                            <>
                                                {renderLabel({
                                                    children: <>Delete announcement</>,
                                                })}
                                            </>
                                        )}
                                    </LabeledButton>
                                </>
                            ) : (
                                <FeatureInfo>
                                    You can read all published announcements.
                                    Publishing and deletion are available to
                                    Admin accounts.
                                </FeatureInfo>
                            )}
                        </>
                    ) : null}
                </HeaderScrollView>
                <Modal
                    transparent
                    visible={confirmDelete && hasRole('ADMIN')}
                    animationType="fade"
                    onRequestClose={() => {
                        if (!remove.isPending) setConfirmDelete(false);
                    }}
                >
                    <View className="flex-1 bg-black/40 justify-center px-6">
                        <View className="bg-white rounded-2xl p-5 gap-4">
                            <Text className="text-slate-800 text-xl font-bold">
                                Delete announcement?
                            </Text>
                            <Text className="text-slate-600 leading-6">
                                “{item?.title}” will be removed from the
                                noticeboard for everyone. This cannot be undone.
                            </Text>
                            <View className="flex-row gap-3">
                                <LabeledButton
                                    colorStyle="outline"
                                    colorFamily="slate"
                                    size="form"
                                    layoutClassName="flex-1"
                                    accessibilityRole="button"
                                    disabled={remove.isPending}
                                    onPress={() => setConfirmDelete(false)}
                                    className="items-center"
                                >
                                    {({ label: renderLabel }) => (
                                        <>{renderLabel({ children: <>Cancel</> })}</>
                                    )}
                                </LabeledButton>
                                <LabeledButton
                                    colorStyle="primary"
                                    colorFamily="red"
                                    size="form"
                                    layoutClassName="flex-1"
                                    accessibilityRole="button"
                                    disabled={remove.isPending}
                                    onPress={() => {
                                        if (hasRole('ADMIN') && !remove.isPending)
                                            remove.mutate();
                                    }}
                                    className="items-center"
                                >
                                    {({ label: renderLabel }) => (
                                        <>
                                            {renderLabel({
                                                children: remove.isPending
                                                    ? 'Deleting...'
                                                    : 'Delete',
                                            })}
                                        </>
                                    )}
                                </LabeledButton>
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
        </ScrollHeaderScope>
    );
}
