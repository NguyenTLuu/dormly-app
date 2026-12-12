import { LabeledButton } from '@/components/ui/ActionButton';
import OperationalSearchField from '@/components/OperationalSearchField';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderFlatList } from '@/components/layout/header/HeaderScrollView';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import NotificationPriorityBadge from '@/features/notifications/components/NotificationPriorityBadge';
import {
    ServiceFilters,
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useNoticeboard } from '@/features/announcements/hooks/useNoticeboard';
import {
    notificationPalette,
    parseNotificationPriority,
} from '@/features/notifications/app-notifications.utils';
import { newestFirst, serviceTime } from '@/features/account/student-services.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function NoticeboardScreen() {
    const { hasRole } = useAuth();
    const admin = hasRole('ADMIN');
    const query = useNoticeboard();
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [priority, setPriority] = useState('All');
    const entries = [...(query.data ?? [])]
        .filter(
            (item) =>
                (priority === 'All' ||
                    parseNotificationPriority(item.priority) === priority) &&
                `${item.title} ${item.content} ${item.author}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase())
        )
        .sort((a, b) => newestFirst(a.createdAt, b.createdAt));
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Noticeboard"
                        subtitle="Public dormitory announcements"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace('/operations/dashboard')
                        }
                    />
                </HeaderChrome>
                <HeaderFlatList
                    renderScrollComponent={(props) => <ScrollView {...props} />}
                    data={entries}
                    keyExtractor={(item) => item.id}
                    className="mt-2"
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingBottom: 40,
                        gap: 12,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={query.isRefetching}
                            onRefresh={() => void query.refetch()}
                            tintColor="#2563EB"
                        />
                    }
                    ListHeaderComponent={
                        <View className="gap-3 mb-1">
                            <FeatureInfo
                                title={
                                    admin
                                        ? 'Publish for all residents'
                                        : 'View public announcements'
                                }
                            >
                                {admin
                                    ? 'Publish and remove public notices here. Use Notifications to send messages to selected accounts.'
                                    : 'Search and read dormitory notices here. Publishing and deletion are available to Admin accounts.'}
                            </FeatureInfo>
                            {admin ? (
                                <LabeledButton
                                    colorStyle="primary"
                                    colorFamily="blue"
                                    size="form"
                                    accessibilityRole="button"
                                    onPress={() =>
                                        router.push('/operations/dashboard/noticeboard/create')
                                    }
                                    className="flex-row gap-2 items-center justify-center"
                                >
                                    {({ label: renderLabel, icon: renderIcon }) => (
                                        <>
                                            {renderIcon((color) => (
                                                <Ionicons name="add" size={22} color={color} />
                                            ))}
                                            {renderLabel({
                                                children: <>Create announcement</>,
                                            })}
                                        </>
                                    )}
                                </LabeledButton>
                            ) : null}
                            <OperationalSearchField
                                accessibilityLabel="Search noticeboard"
                                value={search}
                                onChangeText={setSearch}
                                placeholder="Search title, content or author"
                                placeholderTextColor="#64748B"

                            />
                            <ServiceFilters
                                values={[
                                    'All',
                                    'Normal',
                                    'Important',
                                    'Emergency',
                                ].map((value) => ({ value, label: value }))}
                                selected={priority}
                                onChange={setPriority}
                            />
                            <Text className="text-slate-600 text-xs">
                                {entries.length} of {query.data?.length ?? 0}{' '}
                                announcements
                            </Text>
                            {query.isError ? (
                                <ServiceState
                                    title="Could not refresh noticeboard"
                                    message="Last loaded announcements remain visible when available."
                                    retry={() => void query.refetch()}
                                />
                            ) : null}
                        </View>
                    }
                    ListEmptyComponent={
                        query.isLoading ? (
                            <ServiceState
                                loading
                                title="Loading announcements..."
                            />
                        ) : query.isError ? undefined : (
                            <ServiceState
                                title={
                                    search || priority !== 'All'
                                        ? 'No matching announcements'
                                        : 'No announcements yet'
                                }
                                message={
                                    search || priority !== 'All'
                                        ? 'Try another search or priority.'
                                        : admin
                                          ? 'Create an announcement to publish a notice for all residents.'
                                          : 'Announcements will appear here after an Admin publishes them.'
                                }
                            />
                        )
                    }
                    renderItem={({ item }) => {
                        const level = parseNotificationPriority(item.priority),
                            palette = notificationPalette(level);
                        return (
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() =>
                                    router.push({
                                        pathname:
                                            '/operations/dashboard/noticeboard/[id]',
                                        params: { id: item.id },
                                    })
                                }
                                className="rounded-2xl border p-4 gap-3 shadow-dormly-card"
                                style={{
                                    backgroundColor: palette.background,
                                    borderColor: palette.border,
                                }}
                            >
                                <NotificationPriorityBadge priority={level} />
                                <Text
                                    className="text-slate-800 font-bold text-lg"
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
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-blue-700 text-sm font-bold">
                                        {admin
                                            ? 'View & manage'
                                            : 'Read announcement'}
                                    </Text>
                                    <Ionicons
                                        name="chevron-forward"
                                        size={18}
                                        color="#2563EB"
                                    />
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            </View>
        </ScrollHeaderScope>
    );
}
