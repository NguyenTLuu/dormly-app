import { ticketKeys } from '@/features/tickets/tickets.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { getManagerTickets } from '@/features/tickets/manager-ticket.api';
import { getManagerTransfers } from '@/features/transfers/manager-transfer.api';
import DetailLinkCard from '@/features/dashboard/components/DetailLinkCard';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import MetricTile from '@/features/reports/components/MetricTile';
import SectionTitle from '@/components/data-display/SectionTitle';
import SectionCard from '@/components/ui/SectionCard';
import { DormlyTypography } from '@/theme/theme';
import { useAppNotifications } from '@/providers/AppNotificationsProvider';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

const captionText = { ...DormlyTypography.caption, fontSize: 12, lineHeight: 16 };
const sectionText = { ...DormlyTypography.supporting, fontWeight: '600' } as const;

export default function Dashboard() {
    const scope = queryScope(useAuth().session);
    const isAdmin = useAuth().hasRole('ADMIN');
    const router = useRouter();
    const inbox = useAppNotifications();
    const { width, fontScale } = useWindowDimensions();
    const stackMetrics = width < 360 || fontScale > 1.3;
    const tickets = useQuery({
        queryKey: ticketKeys.managerList(scope),
        queryFn: getManagerTickets,
    });
    const transfers = useQuery({
        queryKey: transferKeys.managerList(scope),
        queryFn: getManagerTransfers,
    });
    const summary = useMemo(() => {
        const ticketItems = tickets.data ?? [];
        const transferItems = transfers.data ?? [];
        return {
            openTickets: ticketItems.filter(
                (item) =>
                    item.status === 'OPEN' || item.status === 'IN_PROGRESS'
            ).length,
            pendingTickets: ticketItems.filter((item) => item.status === 'OPEN')
                .length,
            activeTickets: ticketItems.filter(
                (item) => item.status === 'IN_PROGRESS'
            ).length,
            pendingTransfers: transferItems.filter(
                (item) => item.status === 'PENDING'
            ).length,
            approvedTransfers: transferItems.filter(
                (item) => item.status === 'APPROVED'
            ).length,
        };
    }, [tickets.data, transfers.data]);
    const loading = tickets.isLoading || transfers.isLoading;
    const error = tickets.isError || transfers.isError;

    return (
        <ScrollHeaderScope>
            <>
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <ManagerHeader
                        title="Admin Dashboard"
                        subtitle="Ticket and room-transfer operations"
                        rightAction={
                            <TouchableOpacity
                                activeOpacity={0.75}
                                onPress={() =>
                                    router.push(
                                        '/operations/dashboard/notification-inbox'
                                    )
                                }
                                className="w-11 h-11 rounded-full bg-white/20 items-center justify-center ml-3"
                            >
                                <Ionicons
                                    name="notifications-outline"
                                    size={22}
                                    color="white"
                                />
                                {inbox.unread > 0 ? (
                                    <View className="absolute top-1 right-1 rounded-full bg-red-500 px-1">
                                        <Text
                                            className="text-white"
                                            style={captionText}
                                        >
                                            {inbox.unread}
                                        </Text>
                                    </View>
                                ) : null}
                            </TouchableOpacity>
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="bg-[#F4FAFD] flex-1"
                    refreshControl={
                        <RefreshControl
                            refreshing={
                                tickets.isRefetching || transfers.isRefetching
                            }
                            onRefresh={() => {
                                void tickets.refetch();
                                void transfers.refetch();
                            }}
                            tintColor="#2563EB"
                            colors={['#2563EB']}
                        />
                    }
                >
                    <View className="mt-2 px-4 pb-8 gap-4">
                        {loading ? (
                            <View className="bg-white rounded-2xl p-8 items-center">
                                <ActivityIndicator color="#2563EB" />
                                <Text
                                    className="text-slate-500 mt-3"
                                    style={DormlyTypography.navigation}
                                >
                                    Loading operational data...
                                </Text>
                            </View>
                        ) : null}
                        {error ? (
                            <View className="bg-red-50 border border-red-100 rounded-2xl p-4">
                                <Text
                                    className="text-red-700"
                                    style={DormlyTypography.status}
                                >
                                    Could not load tickets or transfer requests.
                                    Ticket APIs require an ADMIN or STAFF
                                    backend role.
                                </Text>
                            </View>
                        ) : null}
                        {!loading && !error ? (
                            <>
                                <View
                                    className={stackMetrics ? 'gap-3' : 'flex-row gap-3'}
                                >
                                    <MetricTile
                                        compactTypography
                                        className={stackMetrics ? 'w-full' : 'flex-1'}
                                        label="Open tickets"
                                        value={String(summary.openTickets)}
                                        caption={`${summary.pendingTickets} pending · ${summary.activeTickets} in progress`}
                                        icon="ticket-outline"
                                        color="#F97316"
                                        bgColor="#FFEDD5"
                                    />
                                    <MetricTile
                                        compactTypography
                                        className={stackMetrics ? 'w-full' : 'flex-1'}
                                        label="Pending transfers"
                                        value={String(summary.pendingTransfers)}
                                        caption={`${summary.approvedTransfers} approved`}
                                        icon="swap-horizontal-outline"
                                        color="#2563EB"
                                        bgColor="#DBEAFE"
                                    />
                                </View>
                                <SectionCard>
                                    <SectionTitle
                                        title="Requests"
                                        textStyle={sectionText}
                                        icon="clipboard-outline"
                                    />
                                    <DetailLinkCard
                                        href="/operations/requests"
                                        title="Tickets"
                                        subtitle="Maintenance, facilities, roommates, security, billing, and other requests"
                                        icon="ticket-outline"
                                        accentColor="#F97316"
                                        rightText={`${summary.openTickets} open`}
                                    />
                                    <DetailLinkCard
                                        href="/operations/requests"
                                        title="Room transfers"
                                        subtitle="Review pending requests and approved moves"
                                        icon="swap-horizontal-outline"
                                        accentColor="#2563EB"
                                        rightText={`${summary.pendingTransfers} pending`}
                                    />
                                </SectionCard>
                            </>
                        ) : null}
                        <SectionCard>
                            <SectionTitle
                                title="Statistics"
                                textStyle={sectionText}
                                icon="bar-chart-outline"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/report-summary"
                                title="Report summary"
                                subtitle="Live occupancy, requests and monthly ticket volume"
                                icon="pie-chart-outline"
                                accentColor="#2563EB"
                                rightText="Open"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/room-overview"
                                title="Room statistics"
                                subtitle="Beds and full rooms by building and floor"
                                icon="bed-outline"
                                accentColor="#0F766E"
                                rightText="Open"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/issue-complaint-stats"
                                title="Ticket statistics"
                                subtitle="Status, category and monthly activity"
                                icon="ticket-outline"
                                accentColor="#F97316"
                                rightText="Open"
                            />
                        </SectionCard>
                        <SectionCard>
                            <SectionTitle
                                title="Billing"
                                textStyle={sectionText}
                                icon="receipt-outline"
                            />
                            <DetailLinkCard
                                href="/operations/invoices"
                                title="Invoices"
                                subtitle="View resident invoices, generate bills, and record payments"
                                icon="receipt-outline"
                                accentColor="#0F766E"
                                rightText="Open"
                            />
                        </SectionCard>
                        <SectionCard>
                            <SectionTitle
                                title="Administration"
                                textStyle={sectionText}
                                icon="shield-checkmark-outline"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/notifications"
                                title="Notifications"
                                subtitle="Send personal messages and review sending history"
                                icon="notifications-outline"
                                accentColor="#0EA5E9"
                                rightText="Open"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/incidents"
                                title="Incidents"
                                subtitle="Manage disruptions and resident updates"
                                icon="warning-outline"
                                accentColor="#B45309"
                                rightText="Open"
                            />
                            <DetailLinkCard
                                href="/operations/dashboard/noticeboard"
                                title="Noticeboard"
                                subtitle="Read public notices; Admins can publish and delete"
                                icon="megaphone-outline"
                                accentColor="#D97706"
                                rightText="Open"
                            />
                            {isAdmin ? (
                                <DetailLinkCard
                                    href="/admin/account-requests"
                                    title="Account activation"
                                    subtitle="Review and activate inactive residents"
                                    icon="person-add-outline"
                                    accentColor="#7C3AED"
                                    rightText="Review"
                                />
                            ) : null}
                        </SectionCard>
                    </View>
                </HeaderScrollView>
            </>
        </ScrollHeaderScope>
    );
}
