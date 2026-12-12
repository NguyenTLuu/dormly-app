import { accountKeys } from '@/features/account/account.keys';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { ActiveStudentIncidents } from '@/features/incidents/screens/StudentIncidents';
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
import { useStudentRoommates, useStudentRoomOverview } from '@/features/room-assignments/hooks/useStudentRoomOverview';
import { homeGreeting } from '@/features/dashboard/student-home.utils';
import HomeRoomCard from '@/features/dashboard/components/HomeRoomCard';
import HomeBills from '@/features/dashboard/components/HomeBills';
import HomeTicketsStatus from '@/features/dashboard/components/HomeTicketsStatus';
import { RefreshControl, useWindowDimensions, Linking, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import { SectionHeader, QuickAction, NotificationPreview } from '@/features/dashboard/components/StudentHomeSections';

export default function HomeScreen() {
    const { width, fontScale } = useWindowDimensions();
    const wideActions = width < 360 && fontScale > 1.2;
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
    const invoices = useStudentServiceQuery(invoiceKeys.studentList, getMyInvoices);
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
                                    <Text className="text-white text-dormly-caption font-semibold ml-1.5">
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
                            tintColor="#2563EB"
                        />
                    }
                >
                    <View className="-mt-2 px-dormly-screen">
                        <HomeRoomCard
                            query={room}
                            occupancy={
                                roommates.isSuccess
                                    ? roommates.data.length + 1
                                    : undefined
                            }
                            occupancyLoading={roommates.isLoading}
                        />
                    </View>
                    {(user.isError || academic.isError) && (
                        <View className="mx-4 mt-dormly-12 rounded-dormly-control bg-amber-50 px-dormly-screen py-dormly-8">
                            <LabeledButton

                                size="standard"
                                accessibilityRole="button"
                                onPress={() => {
                                    void user.refetch();
                                    void academic.refetch();
                                }}
                                className=" justify-center"
                            >
                                <ButtonLabel className="text-dormly-supporting text-amber-800">
                                    Profile could not be refreshed. Tap to
                                    retry.
                                </ButtonLabel>
                            </LabeledButton>
                        </View>
                    )}
                    <View className="px-dormly-screen mt-dormly-section">
                        <HomeBills query={invoices} now={now} />
                    </View>

                    <View className="px-dormly-screen mt-dormly-section">
                        <SectionHeader title="Quick actions" />
                        <View className="flex-row flex-wrap justify-between gap-y-dormly-12">
                            <QuickAction
                                wide={wideActions}
                                label="Issue ticket"
                                icon="construct-outline"
                                color={colors.action.primary}
                                backgroundColor={colors.action.secondary}
                                onPress={() =>
                                    router.push(
                                        '/student/requests/issue'
                                    )
                                }
                            />
                            <QuickAction
                                wide={wideActions}
                                label="My tickets"
                                icon="ticket-outline"
                                color={colors.action.primary}
                                backgroundColor={colors.action.secondary}
                                onPress={() =>
                                    router.push(
                                        '/student/requests/tickets'
                                    )
                                }
                            />
                            <QuickAction
                                wide={wideActions}
                                label="My invoices"
                                icon="receipt-outline"
                                color={colors.action.primary}
                                backgroundColor={colors.action.secondary}
                                onPress={() =>
                                    router.push('/student/services/invoices')
                                }
                            />
                            <QuickAction
                                wide={wideActions}
                                label="Noticeboard"
                                icon="megaphone-outline"
                                color={colors.action.primary}
                                backgroundColor={colors.action.secondary}
                                onPress={() =>
                                    router.push(
                                        '/student/services/announcements'
                                    )
                                }
                            />
                            <QuickAction
                                wide={wideActions}
                                label="Student preferences"
                                icon="people-outline"
                                color={colors.action.primary}
                                backgroundColor={colors.action.secondary}
                                onPress={() =>
                                    router.push(
                                        '/student/account/academic'
                                    )
                                }
                            />
                            <QuickAction
                                wide={wideActions}
                                label="Emergency"
                                icon="call-outline"
                                color={colors.status.onDanger}
                                backgroundColor={colors.status.danger}
                                onPress={callDormitoryHotline}
                            />
                        </View>
                    </View>

                    <View className="px-dormly-screen mt-dormly-section">
                        <SectionHeader title="Your status" />
                        <ActiveStudentIncidents />
                        <SectionCard variant="grouped">
                            <HomeTicketsStatus query={tickets} />
                            <View className="h-px bg-dormly-border-decorative my-dormly-16" />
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
                                className="gap-dormly-12 min-h-[48px]"
                                style={{
                                    flexDirection:
                                        width < 360 || fontScale > 1.2
                                            ? 'column'
                                            : 'row',
                                    alignItems: 'flex-start',
                                }}
                            >
                                <View className="w-10 h-10 rounded-dormly-control bg-dormly-status-info items-center justify-center">
                                    <Ionicons
                                        name="swap-horizontal"
                                        size={20}
                                        color={colors.action.primary}
                                    />
                                </View>
                                <View
                                    style={{
                                        minWidth: 0,
                                        flex:
                                            width < 360 || fontScale > 1.2
                                                ? undefined
                                                : 1,
                                    }}
                                >
                                    <Text className="text-dormly-text-primary text-dormly-supporting font-bold">
                                        Room transfer request
                                    </Text>
                                    <Text className="text-dormly-text-secondary text-dormly-caption font-medium mt-dormly-4">
                                        {transfers.isError
                                            ? 'Could not refresh. Tap to retry.'
                                            : latestTransfer
                                              ? transferExecutionLabel(latestTransfer) ??
                                                'View your latest request and review note'
                                              : transfers.isLoading
                                                ? 'Loading requests...'
                                                : 'View history or create a request'}
                                    </Text>
                                </View>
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
                                        transfers.isError || !latestTransfer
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
                            </TouchableOpacity>
                        </SectionCard>
                    </View>

                    <View className="px-dormly-screen mt-dormly-section">
                        <SectionHeader
                            title="New notifications"
                            badge={inbox.unread}
                            actionLabel="View all"
                            href="/student/notification"
                        />
                        <SectionCard variant="grouped">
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
                            {latestNotifications.map((notification, index) => (
                                <NotificationPreview
                                    key={notification.id}
                                    notification={notification}
                                    isLast={
                                        index === latestNotifications.length - 1
                                    }
                                />
                            ))}
                        </SectionCard>
                    </View>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
