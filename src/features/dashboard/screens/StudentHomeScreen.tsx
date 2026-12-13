import { accountKeys } from '@/features/account/account.keys';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import ActionButton from '@/components/ui/ActionButton';
import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge from '@/components/ui/SemanticBadge';
import AsyncState from '@/components/feedback/AsyncState';
import DormlyHeader from '@/components/layout/header/DormlyHeader';
import { useAppNotifications } from '@/providers/AppNotificationsProvider';
import { useMyTickets } from '@/features/tickets/hooks/useMyTickets';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { useAuth } from '@/providers/AuthProvider';
import { getMyTransfers } from '@/features/transfers/transfer.api';
import { serviceLabel } from '@/features/account/student-services.utils';
import { dormitoryHotline } from '@/features/dashboard/dormitory-hotline';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, useRouter, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    getStudentUserProfile,
    getStudentAcademicProfile,
} from '@/features/account/student-profile.api';
import { getMyInvoices } from '@/features/invoices/student-invoice.api';
import {
    useStudentRoommates,
    useStudentRoomOverview,
} from '@/features/room-assignments/hooks/useStudentRoomOverview';
import { homeGreeting } from '@/features/dashboard/student-home.utils';
import HomeRoomCard from '@/features/dashboard/components/HomeRoomCard';
import HomeBills from '@/features/dashboard/components/HomeBills';
import HomeTicketsStatus from '@/features/dashboard/components/HomeTicketsStatus';
import HomeIncidentsStatus from '@/features/dashboard/components/HomeIncidentsStatus';
import {
    RefreshControl,
    useWindowDimensions,
    Linking,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { toast } from 'sonner-native';
import {
    SectionHeader,
    QuickAction,
    NotificationPreview,
} from '@/features/dashboard/components/StudentHomeSections';

export default function HomeScreen() {
    const { width, fontScale } = useWindowDimensions();
    const stackActions =
        width < 350 || fontScale > 1.3 || (width < 375 && fontScale > 1.15);
    const router = useRouter();
    const inbox = useAppNotifications();
    const tickets = useMyTickets();
    const { session } = useAuth();
    const userId = session?.userId;
    const transfers = useStudentServiceQuery(transferKeys.studentList, () =>
        getMyTransfers(userId!)
    );
    const latestTransfer = !transfers.isError ? transfers.data?.[0] : undefined;
    const focused = useIsFocused();
    const [now, setNow] = useState(() => Date.now());
    const [refreshing, setRefreshing] = useState(false);
    const user = useQuery({
        queryKey: accountKeys.studentUserProfile(userId),
        queryFn: () => getStudentUserProfile(userId!),
        enabled: Boolean(userId) && focused,
    });
    const academic = useQuery({
        queryKey: accountKeys.studentAcademicProfile(userId),
        queryFn: getStudentAcademicProfile,
        enabled: Boolean(userId) && focused,
        retry: false,
    });
    const room = useStudentRoomOverview();
    const assignmentId = room.isError ? undefined : room.data?.assignmentId;
    const roommates = useStudentRoommates(assignmentId);
    const invoices = useStudentServiceQuery(
        invoiceKeys.studentList,
        getMyInvoices
    );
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
                ...(assignmentId ? [roommates.refetch()] : []),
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
        <ScrollHeaderScope>
            <View className="flex-1 bg-dormly-background-canvas">
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <DormlyHeader
                        canvasColor={colors.background.canvas}
                        title={profileName}
                        subtitle={homeGreeting(new Date(now).getHours())}
                        subtitleAboveTitle
                        titleTextStyle={{
                            ...DormlyTypography.detailTitle,
                            fontWeight: '700',
                        }}
                        compactTitleTextStyle={{
                            ...DormlyTypography.section,
                            fontWeight: '700',
                        }}
                        leadingAction={
                            <Link href="/student/profile" asChild>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Open your profile"
                                    style={{ width: 48, height: 48 }}
                                    className="rounded-full bg-white/20 items-center justify-center"
                                >
                                    <Image
                                        source={require('@/assets/icons/user-icon.png')}
                                        style={{ width: 40, height: 40 }}
                                        contentFit="contain"
                                    />
                                </TouchableOpacity>
                            </Link>
                        }
                        rightAction={
                            <Link href="/student/notification" asChild>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Notifications, ${inbox.unread} unread`}
                                    className="w-[48px] h-[48px] rounded-full bg-white/15 items-center justify-center"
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
                        }
                        expandedFooter={
                            <View className="flex-row flex-wrap items-center gap-dormly-8 mt-2">
                                <View className="max-w-full flex-row items-center bg-white/15 rounded-full px-dormly-12 py-1.5">
                                    <Ionicons
                                        name="id-card-outline"
                                        size={14}
                                        color="#DBEAFE"
                                    />
                                    <Text className="shrink text-white text-dormly-caption font-semibold ml-1.5">
                                        {studentCode}
                                    </Text>
                                </View>
                                <View className="max-w-full flex-row items-center bg-white/15 rounded-full px-dormly-12 py-1.5">
                                    <Ionicons
                                        name="school-outline"
                                        size={14}
                                        color="#DBEAFE"
                                    />
                                    <Text className="shrink text-white text-dormly-caption font-semibold ml-1.5">
                                        {major}
                                    </Text>
                                </View>
                            </View>
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 28 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => void refresh()}
                            tintColor={colors.loading.indicator}
                        />
                    }
                >
                    <View
                        className="px-dormly-screen pt-dormly-4"
                        style={{ gap: 14 }}
                    >
                        <HomeRoomCard
                            query={room}
                            occupancy={
                                roommates.isSuccess
                                    ? roommates.data.length + 1
                                    : undefined
                            }
                            occupancyLoading={roommates.isLoading}
                        />
                        {(user.isError || academic.isError) && (
                            <ActionButton
                                label="Profile could not be refreshed. Tap to retry."
                                colorStyle="borderless"
                                colorFamily="amber"
                                size="standard"
                                onPress={() => {
                                    void user.refetch();
                                    void academic.refetch();
                                }}
                            />
                        )}

                        <View className="gap-dormly-12">
                            <View className="flex-row items-center gap-dormly-8">
                                <View className="h-7 w-7 items-center justify-center rounded-lg bg-dormly-action-secondary">
                                    <Ionicons
                                        name="grid-outline"
                                        size={16}
                                        color={colors.action.onSecondary}
                                        accessible={false}
                                    />
                                </View>
                                <View className="min-w-0 flex-1">
                                    <SectionHeader title="Quick actions" />
                                </View>
                            </View>
                            <View className="flex-row flex-wrap justify-between gap-y-dormly-12">
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="Issue ticket"
                                    icon="construct-outline"
                                    iconTone="blue"
                                    onPress={() =>
                                        router.push('/student/requests/issue')
                                    }
                                />
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="My tickets"
                                    icon="ticket-outline"
                                    iconTone="green"
                                    onPress={() =>
                                        router.push('/student/requests/tickets')
                                    }
                                />
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="My invoices"
                                    icon="receipt-outline"
                                    iconTone="purple"
                                    onPress={() =>
                                        router.push(
                                            '/student/services/invoices'
                                        )
                                    }
                                />
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="Noticeboard"
                                    icon="megaphone-outline"
                                    iconTone="amber"
                                    onPress={() =>
                                        router.push(
                                            '/student/services/announcements'
                                        )
                                    }
                                />
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="Student preferences"
                                    icon="options-outline"
                                    iconTone="slate"
                                    onPress={() =>
                                        router.push('/student/account/academic')
                                    }
                                />
                                <QuickAction
                                    fullWidth={stackActions}
                                    label="Emergency"
                                    icon="call-outline"
                                    iconTone="red"
                                    onPress={callDormitoryHotline}
                                />
                            </View>
                        </View>

                        <HomeBills query={invoices} now={now} />

                        <View className="gap-dormly-12">
                            <View className="flex-row items-center gap-dormly-8">
                                <View className="h-7 w-7 items-center justify-center rounded-lg bg-dormly-action-secondary">
                                    <Ionicons
                                        name="pulse-outline"
                                        size={16}
                                        color={colors.action.onSecondary}
                                        accessible={false}
                                    />
                                </View>
                                <View className="min-w-0 flex-1">
                                    <SectionHeader title="Your status" />
                                </View>
                            </View>
                            <HomeIncidentsStatus />
                            <HomeTicketsStatus query={tickets} />
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() => {
                                    if (transfers.isError)
                                        void transfers.refetch();
                                    else
                                        router.push(
                                            '/student/requests/transfers'
                                        );
                                }}
                                activeOpacity={0.7}
                            >
                                <SectionCard
                                    variant="grouped"
                                    className="min-h-[48px] flex-row items-center gap-dormly-8"
                                    style={{
                                        padding: 12,
                                        borderWidth: 1,
                                        borderColor: colors.action.secondary,
                                    }}
                                >
                                    <View className="h-9 w-9 rounded-[10px] bg-dormly-status-info items-center justify-center">
                                        <Ionicons
                                            name="swap-horizontal-outline"
                                            size={20}
                                            color={colors.action.primary}
                                            accessible={false}
                                        />
                                    </View>
                                    <View className="min-w-0 flex-1 items-start gap-dormly-4 border-l border-dormly-border-decorative pl-dormly-8">
                                        <Text className="text-[14px] leading-5 font-semibold text-dormly-text-primary">
                                            Room transfer request
                                        </Text>
                                        <Text className="text-[12px] leading-4 text-dormly-text-secondary">
                                            {transfers.isError
                                                ? 'Could not refresh. Tap to retry.'
                                                : latestTransfer
                                                  ? (transferExecutionLabel(
                                                        latestTransfer
                                                    ) ??
                                                    'View your latest request and review note')
                                                  : transfers.isLoading
                                                    ? 'Loading requests...'
                                                    : 'View history or create a request'}
                                        </Text>
                                        <SemanticBadge
                                            label={
                                                transfers.isError
                                                    ? 'Retry'
                                                    : latestTransfer
                                                      ? serviceLabel(
                                                            latestTransfer.status
                                                        )
                                                      : transfers.isLoading
                                                        ? 'Loading'
                                                        : 'No requests'
                                            }
                                            tone={
                                                transfers.isError ||
                                                !latestTransfer
                                                    ? 'neutral'
                                                    : latestTransfer.status ===
                                                        'APPROVED'
                                                      ? 'success'
                                                      : latestTransfer.status ===
                                                          'REJECTED'
                                                        ? 'danger'
                                                        : 'warning'
                                            }
                                        />
                                    </View>
                                    <Ionicons
                                        name={
                                            transfers.isError
                                                ? 'refresh-outline'
                                                : 'chevron-forward'
                                        }
                                        size={16}
                                        color={colors.text.muted}
                                        accessible={false}
                                    />
                                </SectionCard>
                            </TouchableOpacity>
                        </View>

                        <View className="gap-dormly-8">
                            <SectionHeader
                                title="New notifications"
                                icon="notifications-outline"
                                badge={inbox.unread}
                                actionLabel="View all"
                                href="/student/notification"
                            />
                            <SectionCard
                                variant="grouped"
                                className="gap-dormly-8"
                                style={{ padding: 12 }}
                            >
                                {inbox.loading ? (
                                    <AsyncState
                                        kind="loading"
                                        title="Loading notifications..."
                                    />
                                ) : null}
                                {inbox.error ? (
                                    <AsyncState
                                        kind="error"
                                        title="Could not refresh notifications."
                                        action={{
                                            label: 'Try again',
                                            onPress: inbox.refresh,
                                        }}
                                    />
                                ) : null}
                                {!inbox.loading &&
                                !inbox.error &&
                                latestNotifications.length === 0 ? (
                                    <AsyncState
                                        kind="empty"
                                        title="No notifications yet."
                                    />
                                ) : null}
                                {latestNotifications.map((notification) => (
                                    <NotificationPreview
                                        key={notification.id}
                                        notification={notification}
                                        unread={
                                            (inbox.readReady ||
                                                Boolean(
                                                    notification.incident
                                                )) &&
                                            !inbox.readIds.includes(
                                                notification.id
                                            )
                                        }
                                    />
                                ))}
                            </SectionCard>
                        </View>
                    </View>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
