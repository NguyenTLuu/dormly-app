import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import MetricTile from '@/features/reports/components/MetricTile';
import { getAdminDashboard } from '@/features/dashboard/admin-dashboard.api';
import AdminHeader from '@/components/layout/header/AdminHeader';
import SectionCard from '@/components/ui/SectionCard';
import AsyncState from '@/components/feedback/AsyncState';
import {
    DormlyColors as colors,
    DormlySpacing,
    DormlyRadius,
    DormlyTypography,
} from '@/theme/theme';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import {
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
    Pressable,
    useWindowDimensions,
} from 'react-native';

const quickActions = [
    {
        label: 'Users',
        subtitle: 'Manage users',
        icon: 'people-outline' as const,
        href: '/admin/users',
    },
    {
        label: 'Tickets',
        subtitle: 'View & manage',
        icon: 'ticket-outline' as const,
        href: '/admin/tickets',
    },
    {
        label: 'Invoices',
        subtitle: 'View & manage',
        icon: 'receipt-outline' as const,
        href: '/admin/invoices',
    },
    {
        label: 'Announcements',
        subtitle: 'Create & manage',
        icon: 'megaphone-outline' as const,
        href: '/admin/announcements',
    },
] as const;

export default function AdminDashboardScreen() {
    const scope = queryScope(useAuth().session);
    const router = useRouter();
    const dashboard = useQuery({
        queryKey: dashboardKeys.admin(scope),
        queryFn: getAdminDashboard,
    });

    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    const metricLayout = {
        flexDirection: stacked ? 'column' : 'row',
        gap: DormlySpacing[16],
    } as const;

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-dormly-canvas">
                <HeaderChrome>
                    <AdminHeader
                        title="Admin Overview"
                        subtitle="Dormitory admin operations at a glance"
                        rightAction={
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    onPress={() => router.push('/admin/announcements')}
                                    className="w-[48px] h-[48px] rounded-full bg-white/20 items-center justify-center"
                                    accessibilityRole="button"
                                    accessibilityLabel="Open notices"
                                >
                                    <Ionicons
                                        name="notifications-outline"
                                        size={24}
                                        color="white"
                                    />
                                    <View className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-sky-400 items-center justify-center">
                                        <Text className="text-white text-[10px] font-bold">
                                            3
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="mt-dormly-8 px-dormly-screen"
                    contentContainerStyle={{
                        paddingBottom: DormlySpacing[32],
                        gap: DormlySpacing[16],
                    }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={dashboard.isRefetching}
                            onRefresh={() => void dashboard.refetch()}
                            tintColor={colors.action.primary}
                            colors={[colors.action.primary]}
                        />
                    }
                >
                    {dashboard.isLoading ? (
                        <AsyncState
                            kind="loading"
                            title="Loading system data..."
                        />
                    ) : dashboard.isError ? (
                        <AsyncState
                            kind={dashboard.data ? 'refresh-error' : 'error'}
                            title={
                                dashboard.data
                                    ? 'Unable to refresh system data'
                                    : 'Unable to load system data'
                            }
                            message="Check your connection and try again."
                            action={{
                                label: 'Try again',
                                onPress: () => void dashboard.refetch(),
                            }}
                        />
                    ) : dashboard.data ? (
                        <>
                            <SectionCard
                                variant="grouped"
                                className="gap-dormly-12"
                            >
                                <SectionHeading title="Accounts" />
                                <View style={metricLayout}>
                                    <OverviewMetric
                                        label="Total users"
                                        value={displayCount(
                                            dashboard.data.users,
                                            true
                                        )}
                                        caption={
                                            typeof dashboard.data
                                                .activeUsers === 'number' &&
                                            Number.isFinite(
                                                dashboard.data.activeUsers
                                            )
                                                ? `${dashboard.data.activeUsers.toLocaleString()} active accounts`
                                                : 'Active count unavailable'
                                        }
                                        stacked={stacked}
                                    />
                                    <OverviewMetric
                                        label="Active accounts"
                                        value={displayCount(
                                            dashboard.data.activeUsers,
                                            true
                                        )}
                                        caption="Currently enabled"
                                        stacked={stacked}
                                    />
                                </View>
                            </SectionCard>
                            <SectionCard
                                variant="grouped"
                                className="gap-dormly-12"
                            >
                                <SectionHeading title="Operations" />
                                <View style={metricLayout}>
                                    <OverviewMetric
                                        label="Tickets"
                                        value={displayCount(
                                            dashboard.data.openTickets
                                        )}
                                        caption="Open + active"
                                        stacked={stacked}
                                    />
                                    <OverviewMetric
                                        label="Invoices"
                                        value={displayCount(
                                            dashboard.data.invoices
                                        )}
                                        caption="Total"
                                        stacked={stacked}
                                    />
                                </View>
                                <View style={metricLayout}>
                                    <OverviewMetric
                                        label="Unpaid"
                                        value={displayCount(
                                            dashboard.data.unpaidInvoices
                                        )}
                                        caption="Needs action"
                                        stacked={stacked}
                                    />
                                    <OverviewMetric
                                        label="Notices"
                                        value={displayCount(
                                            dashboard.data.announcements
                                        )}
                                        caption="Published"
                                        stacked={stacked}
                                    />
                                </View>
                            </SectionCard>
                            <SectionHeading title="Quick Actions" />
                            <View className="flex-row flex-wrap justify-between gap-y-dormly-12">
                                {quickActions.map((action) => (
                                    <OverviewAction
                                        key={action.label}
                                        action={action}
                                        stacked={stacked}
                                        onPress={() =>
                                            router.push(action.href)
                                        }
                                    />
                                ))}
                            </View>
                            <View className="rounded-dormly-control bg-dormly-status-info p-dormly-12 flex-row items-start gap-dormly-12">
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={22}
                                    color={colors.status.onInfo}
                                    accessible={false}
                                />
                                <View className="flex-1 gap-dormly-4">
                                    <Text
                                        style={[
                                            DormlyTypography.fieldLabel,
                                            { color: colors.status.onInfo },
                                        ]}
                                    >
                                        Dashboard data loaded
                                    </Text>
                                    <Text
                                        style={[
                                            DormlyTypography.caption,
                                            { color: colors.status.onInfo },
                                        ]}
                                    >
                                        Live administrative data is available
                                        from the latest successful response.
                                    </Text>
                                </View>
                            </View>
                        </>
                    ) : (
                        <AsyncState
                            kind="unavailable"
                            title="Dashboard data unavailable"
                            message="No dashboard response is available. Pull to refresh or try again."
                            action={{
                                label: 'Try again',
                                onPress: () => void dashboard.refetch(),
                            }}
                        />
                    )}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

/** Presentation-only missing-value guard; no new count or metric calculation. */
function displayCount(value: number | undefined, locale = false) {
    return typeof value === 'number' && Number.isFinite(value)
        ? locale
            ? value.toLocaleString()
            : String(value)
        : 'Not available';
}

function SectionHeading({ title }: { title: string }) {
    return (
        <Text
            accessibilityRole="header"
            style={[DormlyTypography.section, { color: colors.text.primary }]}
        >
            {title}
        </Text>
    );
}

function OverviewMetric({
    label,
    value,
    caption,
    stacked,
}: {
    label: string;
    value: string;
    caption: string;
    stacked: boolean;
}) {
    return (
        <MetricTile
            presentation="everyday"
            label={label}
            value={value}
            caption={caption}
            icon="grid-outline"
            color={colors.action.primary}
            bgColor={colors.action.secondary}
            className={stacked ? 'w-full' : 'flex-1'}
        />
    );
}

function OverviewAction({
    action,
    stacked,
    onPress,
}: {
    action: (typeof quickActions)[number];
    stacked: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={`${action.label}, ${action.subtitle}`}
            onPress={onPress}
            style={({ pressed }) => ({
                width: stacked ? '100%' : '48%',
                minHeight: 64,
                padding: DormlySpacing[12],
                borderRadius: DormlyRadius.card,
                backgroundColor: pressed
                    ? colors.action.secondary
                    : colors.surface.default,
            })}
        >
            {({ pressed }) => (
                <View className="flex-row items-center gap-dormly-8">
                    <View
                        accessible={false}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            backgroundColor: pressed
                                ? colors.action.secondaryPressed
                                : colors.action.secondary,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={action.icon}
                            size={20}
                            color={colors.action.primary}
                        />
                    </View>
                    <View className="flex-1 min-w-0 gap-dormly-4">
                        <Text
                            style={[
                                DormlyTypography.fieldLabel,
                                { color: colors.text.primary },
                            ]}
                        >
                            {action.label}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: colors.text.secondary },
                            ]}
                        >
                            {action.subtitle}
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={colors.action.onSecondary}
                        accessible={false}
                    />
                </View>
            )}
        </Pressable>
    );
}
