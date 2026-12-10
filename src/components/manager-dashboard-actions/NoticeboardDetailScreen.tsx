import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { deleteAdminAnnouncement } from '@/api/adminApi';
import { getPublicAnnouncement } from '@/api/studentServicesApi';
import { useAuth } from '@/auth/AuthContext';
import FeatureInfo from '@/components/FeatureInfo';
import { ManagerHeader } from '@/components/manager-dashboard';
import NotificationPriorityBadge from '@/components/NotificationPriorityBadge';
import { ServiceState } from '@/components/student-services/ServicePage';
import { useRefreshNoticeboard } from '@/hooks/useNoticeboard';
import type { AdminAnnouncement } from '@/types/admin';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/utils/app-notifications';
import { serviceTime } from '@/utils/student-services';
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
        queryKey: ['noticeboard', session?.userId, id],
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
                { queryKey: ['admin-announcements'] },
                (old) => old?.filter((notice) => notice.id !== id)
            );
            client.setQueriesData<AdminAnnouncement[]>(
                {
                    predicate: (q) =>
                        q.queryKey[0] === 'student-service' &&
                        q.queryKey[2] === 'announcements',
                },
                (old) => old?.filter((notice) => notice.id !== id)
            );
            refresh();
            toast.success('Announcement deleted');
            router.replace('/manager-dashboard-details/noticeboard');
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
                                      '/manager-dashboard-details/noticeboard'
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
                                        size="compact"
                                        accessibilityRole="button"
                                        disabled={remove.isPending}
                                        onPress={() => setConfirmDelete(true)}
                                        className="bg-red-50 border-red-200 items-center"
                                    >
                                        <ButtonLabel className="text-red-700">
                                            Delete announcement
                                        </ButtonLabel>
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
                                <LabeledButton size="form" layoutClassName="flex-1"
                                    accessibilityRole="button"
                                    disabled={remove.isPending}
                                    onPress={() => setConfirmDelete(false)}
                                    className=" border-slate-200 items-center"
                                >
                                    <ButtonLabel className="text-slate-700">
                                        Cancel
                                    </ButtonLabel>
                                </LabeledButton>
                                <LabeledButton size="compact" layoutClassName="flex-1"
                                    accessibilityRole="button"
                                    disabled={remove.isPending}
                                    onPress={() => {
                                        if (
                                            hasRole('ADMIN') &&
                                            !remove.isPending
                                        )
                                            remove.mutate();
                                    }}
                                    className=" bg-red-600 items-center"
                                >
                                    <ButtonLabel className="text-white">
                                        {remove.isPending
                                            ? 'Deleting...'
                                            : 'Delete'}
                                    </ButtonLabel>
                                </LabeledButton>
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
        </ScrollHeaderScope>
    );
}
