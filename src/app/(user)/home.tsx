import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import { ActiveStudentIncidents } from '@/components/incidents/StudentIncidents';
import { transferExecutionLabel } from '@/utils/transfer-review';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import {
    DormlyColors as colors,
    DormlyTypography,
    DormlySpacing,
    DormlyRadius,
} from '@/constants/theme';
import SectionCard from '@/components/SectionCard';
import SemanticBadge from '@/components/SemanticBadge';
import AsyncState from '@/components/AsyncState';
import DormlyHeader from '@/components/DormlyHeader';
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
import { useStudentRoommates, useStudentRoomOverview } from '@/hooks/useStudentRoomOverview';
import { homeGreeting } from '@/utils/student-home';
import HomeRoomCard from '@/components/student-home/HomeRoomCard';
import HomeBills from '@/components/student-home/HomeBills';
import HomeTicketsStatus from '@/components/student-home/HomeTicketsStatus';
import {
    RefreshControl,
    useWindowDimensions,
    Linking,
    StatusBar,
    Text,
    TouchableOpacity,
    Pressable,
    View,
} from 'react-native';
import { toast } from 'sonner-native';

export default function HomeScreen() {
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
    const assignmentId = room.isError ? undefined : room.data?.assignmentId;
    const roommates = useStudentRoommates(assignmentId);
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
                            <Link href="/profile" asChild>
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
                            <Link href="/notification" asChild>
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
                                        '/student-request-details/issue'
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
                                        '/student-request-details/tickets'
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
                                    router.push('/student-services/invoices')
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
                                        '/student-services/announcements'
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
                                        '/student-profile-details/academic'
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
                                            '/student-request-details/transfers'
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
                            href="/notification"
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
        <View className="flex-row flex-wrap items-center gap-dormly-8 mb-dormly-12">
            <Text
                accessibilityRole="header"
                style={[
                    DormlyTypography.section,
                    { flex: 1, color: colors.text.primary },
                ]}
            >
                {title}
            </Text>
            {badge !== undefined && badge > 0 && (
                <SemanticBadge label={String(badge)} tone="info" />
            )}
            {actionLabel && href && (
                <Link href={href} asChild>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        className="min-h-[48px] justify-center"
                    >
                        <Text className="text-dormly-action-primary text-dormly-supporting font-bold">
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
        <Pressable
            cssInterop={false}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => ({
                width: wide ? '48%' : '31%',
                minHeight: 112,
                padding: DormlySpacing[12],
                alignItems: 'center',
                borderRadius: DormlyRadius.card,
                backgroundColor: pressed
                    ? colors.action.secondary
                    : colors.surface.default,
            })}
        >
            {({ pressed }) => (
                <>
                    <View
                        accessible={false}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        className="w-[48px] h-[48px] rounded-dormly-card items-center justify-center"
                        style={{
                            backgroundColor:
                                pressed &&
                                backgroundColor === colors.action.secondary
                                    ? colors.action.secondaryPressed
                                    : backgroundColor,
                        }}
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
                    <Text className="text-dormly-text-secondary text-dormly-caption font-bold text-center mt-dormly-8">
                        {label}
                    </Text>
                </>
            )}
        </Pressable>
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
                className={`flex-row items-center py-dormly-16 ${
                    isLast ? '' : 'border-b border-dormly-border-decorative'
                }`}
            >
                <View
                    className="w-[48px] h-[48px] rounded-dormly-card items-center justify-center"
                    style={{ backgroundColor: priority.badge }}
                >
                    <Ionicons
                        name={priority.icon}
                        size={20}
                        color={priority.color}
                    />
                </View>
                <View className="ml-dormly-12 min-w-0 flex-1">
                    <NotificationPriorityBadge
                        variant="everyday"
                        priority={notification.priority}
                    />
                    <Text className="text-dormly-text-primary text-dormly-supporting font-bold">
                        {notification.title}
                    </Text>
                    <Text
                        numberOfLines={3}
                        className="text-dormly-text-secondary text-dormly-supporting font-medium mt-dormly-4"
                    >
                        {notification.message}
                    </Text>
                    <Text className="text-dormly-text-muted text-dormly-caption font-semibold mt-dormly-8">
                        {new Date(notification.createdAt).toLocaleString()}
                    </Text>
                </View>
                <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.border.control}
                />
            </TouchableOpacity>
        </Link>
    );
}
