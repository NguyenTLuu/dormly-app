import { useAppNotifications } from '@/contexts/AppNotificationsContext';
import { useMyTickets } from '@/hooks/useMyTickets';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import { useAuth } from '@/auth/AuthContext';
import { getMyTransfers } from '@/api/transferApi';
import { serviceLabel } from '@/utils/student-services';
import {
    notificationPalette,
    type AppInboxItem,
} from '@/utils/app-notifications';
import NotificationPriorityBadge from '@/components/NotificationPriorityBadge';
import { dormitoryHotline } from '@/data/student-requests';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, useRouter, useFocusEffect, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    getStudentUserProfile,
    getStudentAcademicProfile,
} from '@/api/studentProfileApi';
import { getMyInvoices } from '@/api/studentServicesApi';
import { useStudentRoomOverview } from '@/hooks/useStudentRoomOverview';
import { homeGreeting } from '@/utils/student-home';
import HomeRoomCard from '@/components/student-home/HomeRoomCard';
import HomeBills from '@/components/student-home/HomeBills';
import HomeTicketsStatus from '@/components/student-home/HomeTicketsStatus';
import {
    ScrollView,
    RefreshControl,
    useWindowDimensions,
    Linking,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';

export default function HomeScreen() {
    const insets = useSafeAreaInsets();
    const { width, fontScale } = useWindowDimensions();
    const wideActions = width < 360 && fontScale > 1.2;
    const router = useRouter();
    const inbox = useAppNotifications();
    const tickets = useMyTickets();
    const { session } = useAuth();
    const userId = session?.userId;
    const transfers = useStudentServiceQuery(['transfers'], () =>
        getMyTransfers(userId!)
    );
    const latestTransfer = !transfers.isError ? transfers.data?.[0] : undefined;
    const focused = useIsFocused();
    const [now, setNow] = useState(() => Date.now());
    const [refreshing, setRefreshing] = useState(false);
    const user = useQuery({
        queryKey: ['student-user-profile', userId],
        queryFn: () => getStudentUserProfile(userId!),
        enabled: Boolean(userId) && focused,
    });
    const academic = useQuery({
        queryKey: ['student-academic-profile', userId],
        queryFn: getStudentAcademicProfile,
        enabled: Boolean(userId) && focused,
        retry: false,
    });
    const room = useStudentRoomOverview();
    const invoices = useStudentServiceQuery(['invoices'], getMyInvoices);
    const refetchUser = user.refetch,
        refetchAcademic = academic.refetch;
    useFocusEffect(
        useCallback(() => {
            setNow(Date.now());
            if (userId) {
                void refetchUser();
                void refetchAcademic();
            }
        }, [userId, refetchUser, refetchAcademic])
    );
    useEffect(() => {
        if (!focused) return;
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => clearInterval(timer);
    }, [focused]);
    const refresh = async () => {
        setRefreshing(true);
        try {
            await Promise.allSettled([
                user.refetch(),
                academic.refetch(),
                room.refetch(),
                invoices.refetch(),
                tickets.refetch(),
                transfers.refetch(),
                inbox.refresh(),
            ]);
        } finally {
            setRefreshing(false);
        }
    };
    const profileName =
        user.data?.fullName ||
        session?.fullName ||
        (user.isPending ? 'Loading profile…' : 'Your profile');
    const studentCode = academic.isError
        ? 'Profile unavailable'
        : academic.data?.studentCode ||
          (academic.isPending ? 'Loading…' : 'Student ID not provided');
    const major = academic.isError
        ? 'Unavailable'
        : academic.data?.major ||
          (academic.isPending ? 'Loading…' : 'Add your major');
    const latestNotifications = inbox.items.slice(0, 3);
    const callDormitoryHotline = async () => {
        const phoneUrl = `tel:${dormitoryHotline.replace(/\s/g, '')}`;

        try {
            await Linking.openURL(phoneUrl);
        } catch {
            toast.error('Unable to call dormitory hotline', {
                description: dormitoryHotline,
            });
        }
    };

    return (
        <View className="flex-1 bg-[#F4FAFD]">
            <StatusBar barStyle="light-content" />
            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 28 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void refresh()}
                        tintColor="#2563EB"
                    />
                }
            >
                <View
                    className="bg-blue-600 rounded-b-[32px] px-5 pb-20"
                    style={{ paddingTop: insets.top + 18 }}
                >
                    <View className="flex-row items-center">
                        <Link href="/profile" asChild>
                            <TouchableOpacity
                                activeOpacity={0.8}
                                className="w-12 h-12 rounded-full bg-white/20 items-center justify-center border border-white/30"
                            >
                                <Image
                                    source={require('@/assets/icons/user-icon.png')}
                                    style={{ width: 40, height: 40 }}
                                    contentFit="contain"
                                />
                            </TouchableOpacity>
                        </Link>
                        <View className="ml-3 flex-1">
                            <Text className="text-blue-100 text-sm font-medium">
                                {homeGreeting(new Date(now).getHours())}
                            </Text>
                            <Text className="text-white text-xl font-bold mt-0.5">
                                {profileName}
                            </Text>
                        </View>
                        <Link href="/notification" asChild>
                            <TouchableOpacity
                                activeOpacity={0.8}
                                className="w-11 h-11 rounded-full bg-white/15 items-center justify-center"
                            >
                                <Ionicons
                                    name="notifications-outline"
                                    size={22}
                                    color="white"
                                />
                                {inbox.unread > 0 && (
                                    <View className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-blue-600" />
                                )}
                            </TouchableOpacity>
                        </Link>
                    </View>

                    <View className="flex-row flex-wrap items-center gap-2 mt-5">
                        <View className="max-w-full flex-row items-center bg-white/15 rounded-full px-3 py-1.5">
                            <Ionicons
                                name="id-card-outline"
                                size={14}
                                color="#DBEAFE"
                            />
                            <Text
                                numberOfLines={1}
                                className="shrink text-blue-50 text-xs font-semibold ml-1.5"
                            >
                                {studentCode}
                            </Text>
                        </View>
                        <View className="max-w-full flex-row items-center bg-white/15 rounded-full px-3 py-1.5">
                            <Ionicons
                                name="school-outline"
                                size={14}
                                color="#DBEAFE"
                            />
                            <Text
                                className="text-blue-50 text-xs font-semibold ml-1.5"
                                numberOfLines={1}
                            >
                                {major}
                            </Text>
                        </View>
                    </View>
                </View>

                <View className="-mt-14 px-4">
                    <HomeRoomCard query={room} />
                </View>
                {(user.isError || academic.isError) && (
                    <View className="mx-4 mt-3 rounded-xl bg-amber-50 px-4 py-2">
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => {
                                void user.refetch();
                                void academic.refetch();
                            }}
                            className="min-h-11 justify-center"
                        >
                            <Text className="text-sm text-amber-800">
                                Profile could not be refreshed. Tap to retry.
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
                <View className="px-4 mt-5">
                    <HomeBills query={invoices} now={now} />
                </View>

                <View className="px-4 mt-6">
                    <SectionHeader title="Quick actions" />
                    <View className="flex-row flex-wrap justify-between gap-y-3">
                        <QuickAction
                            wide={wideActions}
                            label="Issue ticket"
                            icon="construct-outline"
                            color="#EA580C"
                            backgroundColor="#FFEDD5"
                            onPress={() =>
                                router.push('/student-request-details/issue')
                            }
                        />
                        <QuickAction
                            wide={wideActions}
                            label="My tickets"
                            icon="ticket-outline"
                            color="#2563EB"
                            backgroundColor="#DBEAFE"
                            onPress={() =>
                                router.push('/student-request-details/tickets')
                            }
                        />
                        <QuickAction
                            wide={wideActions}
                            label="My invoices"
                            icon="receipt-outline"
                            color="#0F766E"
                            backgroundColor="#CCFBF1"
                            onPress={() =>
                                router.push('/student-services/invoices')
                            }
                        />
                        <QuickAction
                            wide={wideActions}
                            label="Noticeboard"
                            icon="megaphone-outline"
                            color="#B45309"
                            backgroundColor="#FEF3C7"
                            onPress={() =>
                                router.push('/student-services/announcements')
                            }
                        />
                        <QuickAction
                            wide={wideActions}
                            label="Student preferences"
                            icon="people-outline"
                            color="#7C3AED"
                            backgroundColor="#EDE9FE"
                            onPress={() =>
                                router.push('/student-profile-details/academic')
                            }
                        />
                        <QuickAction
                            wide={wideActions}
                            label="Emergency"
                            icon="call-outline"
                            color="#DC2626"
                            backgroundColor="#FEE2E2"
                            onPress={callDormitoryHotline}
                        />
                    </View>
                </View>

                <View className="px-4 mt-6">
                    <SectionHeader title="Your status" />
                    <View className="bg-white rounded-2xl p-4 border border-slate-100">
                        <HomeTicketsStatus query={tickets} />
                        <View className="h-px bg-slate-100 my-4" />
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => {
                                if (transfers.isError) void transfers.refetch();
                                else
                                    router.push(
                                        '/student-request-details/transfers'
                                    );
                            }}
                            className="flex-row items-center"
                        >
                            <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">
                                <Ionicons
                                    name="swap-horizontal"
                                    size={20}
                                    color="#2563EB"
                                />
                            </View>
                            <View className="ml-3 flex-1">
                                <Text className="text-[#1E293B] text-sm font-bold">
                                    Room transfer request
                                </Text>
                                <Text className="text-[#64748B] text-xs font-medium mt-0.5">
                                    {transfers.isError
                                        ? 'Could not refresh. Tap to retry.'
                                        : latestTransfer
                                          ? 'View your latest request and review note'
                                          : transfers.isLoading
                                            ? 'Loading requests...'
                                            : 'View history or create a request'}
                                </Text>
                            </View>
                            <View
                                className={`rounded-full px-3 py-1.5 ${latestTransfer?.status === 'APPROVED' ? 'bg-green-100' : latestTransfer?.status === 'REJECTED' ? 'bg-red-100' : 'bg-amber-100'}`}
                            >
                                <Text
                                    className={`text-[10px] font-bold ${latestTransfer?.status === 'APPROVED' ? 'text-green-800' : latestTransfer?.status === 'REJECTED' ? 'text-red-800' : 'text-amber-800'}`}
                                >
                                    {transfers.isError
                                        ? 'Retry'
                                        : latestTransfer
                                          ? serviceLabel(latestTransfer.status)
                                          : transfers.isLoading
                                            ? 'Loading'
                                            : 'No requests'}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                <View className="px-4 mt-6">
                    <SectionHeader
                        title="New notifications"
                        badge={inbox.unread}
                        actionLabel="View all"
                        href="/notification"
                    />
                    <View className="bg-white rounded-2xl p-4 border border-slate-100">
                        {inbox.loading ? (
                            <Text className="text-slate-500">
                                Loading notifications...
                            </Text>
                        ) : null}
                        {inbox.error ? (
                            <Text
                                className="text-red-700"
                                onPress={inbox.refresh}
                            >
                                Could not refresh notifications. Tap to retry.
                            </Text>
                        ) : null}
                        {!inbox.loading &&
                        !inbox.error &&
                        latestNotifications.length === 0 ? (
                            <Text className="text-slate-500">
                                No notifications yet.
                            </Text>
                        ) : null}
                        {latestNotifications.map((notification, index) => (
                            <NotificationPreview
                                key={notification.id}
                                notification={notification}
                                isLast={
                                    index === latestNotifications.length - 1
                                }
                            />
                        ))}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

function SectionHeader({
    title,
    badge,
    actionLabel,
    href,
}: {
    title: string;
    badge?: number;
    actionLabel?: string;
    href?: '/room' | '/notification';
}) {
    return (
        <View className="flex-row flex-wrap items-center gap-2 mb-3">
            <Text className="flex-1 text-[#1E293B] text-lg font-bold">
                {title}
            </Text>
            {badge !== undefined && badge > 0 && (
                <View className="bg-red-500 rounded-full min-w-5 h-5 px-1 items-center justify-center ml-2">
                    <Text className="text-white text-[10px] font-bold">
                        {badge}
                    </Text>
                </View>
            )}
            {actionLabel && href && (
                <Link href={href} asChild>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        className="min-h-11 justify-center"
                    >
                        <Text className="text-blue-600 text-sm font-bold">
                            {actionLabel}
                        </Text>
                    </TouchableOpacity>
                </Link>
            )}
        </View>
    );
}

function QuickAction({
    label,
    icon,
    color,
    backgroundColor,
    onPress,
    material = false,
    wide = false,
}: {
    label: string;
    icon:
        | keyof typeof Ionicons.glyphMap
        | keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    backgroundColor: string;
    onPress: () => void;
    material?: boolean;
    wide?: boolean;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.75}
            onPress={onPress}
            accessibilityRole="button"
            className="bg-white rounded-2xl py-3 px-2 items-center border border-slate-100"
            style={{ width: wide ? '48%' : '31%' }}
        >
            <View
                className="w-11 h-11 rounded-2xl items-center justify-center"
                style={{ backgroundColor }}
            >
                {material ? (
                    <MaterialCommunityIcons
                        name={
                            icon as keyof typeof MaterialCommunityIcons.glyphMap
                        }
                        size={22}
                        color={color}
                    />
                ) : (
                    <Ionicons
                        name={icon as keyof typeof Ionicons.glyphMap}
                        size={21}
                        color={color}
                    />
                )}
            </View>
            <Text
                className="text-[#475569] text-xs font-bold text-center mt-2"
                numberOfLines={2}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}

function NotificationPreview({
    notification,
    isLast,
}: {
    notification: AppInboxItem;
    isLast: boolean;
}) {
    const priority = notificationPalette(notification.priority);

    return (
        <Link href="/notification" asChild>
            <TouchableOpacity
                activeOpacity={0.7}
                className={`flex-row items-center py-4 ${
                    isLast ? '' : 'border-b border-slate-100'
                }`}
            >
                <View
                    className="w-11 h-11 rounded-2xl items-center justify-center"
                    style={{ backgroundColor: priority.badge }}
                >
                    <Ionicons
                        name={priority.icon}
                        size={20}
                        color={priority.color}
                    />
                </View>
                <View className="ml-3 flex-1">
                    <NotificationPriorityBadge
                        priority={notification.priority}
                    />
                    <Text
                        className="text-[#1E293B] text-sm font-bold"
                        numberOfLines={1}
                    >
                        {notification.title}
                    </Text>
                    <Text
                        className="text-[#64748B] text-xs font-medium mt-1"
                        numberOfLines={1}
                    >
                        {notification.message}
                    </Text>
                    <Text className="text-[#94A3B8] text-[10px] font-semibold mt-1.5">
                        {new Date(notification.createdAt).toLocaleString()}
                    </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>
        </Link>
    );
}
