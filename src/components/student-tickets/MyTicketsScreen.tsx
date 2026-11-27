import HeaderChrome from '@/components/HeaderChrome';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderFlatList } from '@/components/HeaderScrollView';
import { KeyboardAwareScrollView as ScrollView } from '@/components/KeyboardAwareScrollView';
import FeatureInfo from '@/components/FeatureInfo';
import { StudentRequestHeader } from '@/components/student-requests';
import { useMyTickets } from '@/hooks/useMyTickets';
import {
    ticketLabel,
    ticketStatuses,
    ticketTime,
} from '@/utils/student-tickets';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    RefreshControl,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import TicketBadge from './TicketBadge';
import TicketFeedback from './TicketFeedback';

export default function MyTicketsScreen() {
    const query = useMyTickets();
    const router = useRouter();
    const [status, setStatus] = useState('ALL');
    const [search, setSearch] = useState('');
    const tickets = [...(query.data ?? [])]
        .filter(
            (item) =>
                (status === 'ALL' || item.status === status) &&
                `${item.code} ${item.title} ${ticketLabel(item.category)}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase())
        )
        .sort(
            (a, b) =>
                Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '')
        );
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <StudentRequestHeader
                        title="My tickets"
                        subtitle="Track your requests and talk to dormitory management"
                        color="#2563EB"
                        onBack={() =>
                            router.canGoBack()
                                ? router.back()
                                : router.replace('/(user)/home')
                        }
                    />
                </HeaderChrome>
                <HeaderFlatList
                    renderScrollComponent={(props) => <ScrollView {...props} />}
                    data={tickets}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{
                        padding: 16,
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
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() =>
                                    router.push(
                                        '/student-request-details/issue'
                                    )
                                }
                                className="bg-blue-600 rounded-xl px-4 py-3 flex-row items-center justify-center gap-2"
                            >
                                <Ionicons name="add" color="white" size={22} />
                                <Text className="text-white font-bold">
                                    Create ticket
                                </Text>
                            </TouchableOpacity>
                            <FeatureInfo>
                                Open a ticket to read replies, send a message or
                                manage your attachments. Pull down to refresh.
                            </FeatureInfo>
                            <TextInput
                                accessibilityLabel="Search your tickets"
                                placeholder="Search by title, code or category"
                                placeholderTextColor="#64748B"
                                value={search}
                                onChangeText={setSearch}
                                className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-800"
                            />
                            <ScrollHeaderFilters>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                >
                                    <View className="flex-row gap-2">
                                        {['ALL', ...ticketStatuses].map(
                                            (value) => (
                                                <TouchableOpacity
                                                    key={value}
                                                    accessibilityRole="button"
                                                    accessibilityState={{
                                                        selected:
                                                            status === value,
                                                    }}
                                                    onPress={() =>
                                                        setStatus(value)
                                                    }
                                                    className={`rounded-full px-4 py-3 ${status === value ? 'bg-blue-600' : 'bg-white'}`}
                                                >
                                                    <Text
                                                        className={`text-xs font-bold ${status === value ? 'text-white' : 'text-slate-600'}`}
                                                    >
                                                        {value === 'ALL'
                                                            ? 'All'
                                                            : ticketLabel(
                                                                  value
                                                              )}
                                                    </Text>
                                                </TouchableOpacity>
                                            )
                                        )}
                                    </View>
                                </ScrollView>
                            </ScrollHeaderFilters>
                            {query.isError ? (
                                <TicketFeedback
                                    title="Could not refresh your tickets"
                                    message="Your last loaded tickets are shown when available."
                                    onRetry={() => void query.refetch()}
                                />
                            ) : null}
                        </View>
                    }
                    ListEmptyComponent={
                        query.isLoading ? (
                            <TicketFeedback
                                loading
                                title="Loading your tickets..."
                            />
                        ) : query.isError ? undefined : (
                            <TicketFeedback
                                title={
                                    search || status !== 'ALL'
                                        ? 'No matching tickets'
                                        : 'No tickets yet'
                                }
                                message={
                                    search || status !== 'ALL'
                                        ? 'Try another search or status.'
                                        : 'Create a ticket when you need help from dormitory management.'
                                }
                            />
                        )
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() =>
                                router.push({
                                    pathname:
                                        '/student-request-details/tickets/[id]',
                                    params: { id: item.id },
                                })
                            }
                            className="bg-white border border-slate-200 rounded-2xl p-4 gap-2"
                        >
                            <View className="flex-row items-center gap-2">
                                <Text className="text-blue-700 text-xs font-bold flex-1">
                                    {item.code}
                                </Text>
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color="#64748B"
                                />
                            </View>
                            <Text
                                className="text-slate-800 text-base font-bold"
                                numberOfLines={2}
                            >
                                {item.title}
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                <TicketBadge value={item.status} />
                                <TicketBadge value={item.priority} />
                            </View>
                            <Text className="text-slate-600 text-xs">
                                {ticketLabel(item.category)} ·{' '}
                                {ticketTime(item.createdAt)}
                            </Text>
                            {item.dueDate ? (
                                <Text className="text-slate-600 text-xs">
                                    Due: {item.dueDate}
                                </Text>
                            ) : null}
                        </TouchableOpacity>
                    )}
                />
            </View>
        </ScrollHeaderScope>
    );
}
