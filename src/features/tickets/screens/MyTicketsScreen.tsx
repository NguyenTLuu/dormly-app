import { LabeledButton } from '@/components/ui/ActionButton';
import OperationalSearchField from '@/components/OperationalSearchField';
import { FilterChip } from '@/components/forms/SelectionControls';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderFlatList } from '@/components/layout/header/HeaderScrollView';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import StudentRequestHeader from '@/components/layout/header/StudentRequestHeader';
import { useMyTickets } from '@/features/tickets/hooks/useMyTickets';
import {
    ticketLabel,
    ticketStatuses,
    ticketTime,
} from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import SectionCard from '@/components/ui/SectionCard';
import TicketCardContent from '@/features/tickets/components/TicketCardContent';
import { DormlyColors as colors } from '@/theme/theme';
import TicketFeedback from '@/features/tickets/components/TicketFeedback';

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
                                : router.replace('/student/home')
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
                            <LabeledButton
                                colorStyle="primary"
                                colorFamily="blue"
                                size="form"
                                accessibilityRole="button"
                                onPress={() =>
                                    router.push('/student/requests/issue')
                                }
                                className="flex-row items-center justify-center gap-2"
                            >
                                {({ label: renderLabel, icon: renderIcon }) => (
                                    <>
                                        {renderIcon((color) => (
                                            <Ionicons
                                                name="add"
                                                color={color}
                                                size={22}
                                            />
                                        ))}
                                        {renderLabel({
                                            children: <>Create ticket</>,
                                        })}
                                    </>
                                )}
                            </LabeledButton>
                            <FeatureInfo>
                                Open a ticket to read replies, send a message or
                                manage your attachments. Pull down to refresh.
                            </FeatureInfo>
                            <OperationalSearchField
                                accessibilityLabel="Search your tickets"
                                placeholder="Search by title, code or category"
                                placeholderTextColor="#64748B"
                                value={search}
                                onChangeText={setSearch}
                            />
                            <ScrollHeaderFilters>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                >
                                    <View className="flex-row gap-[8px]">
                                        {['ALL', ...ticketStatuses].map(
                                            (value) => (
                                                <FilterChip
                                                    key={value}
                                                    label={
                                                        value === 'ALL'
                                                            ? 'All'
                                                            : ticketLabel(value)
                                                    }
                                                    selected={status === value}
                                                    selectedPalette={{
                                                        fill: '#2563EB',
                                                        ink: '#FFFFFF',
                                                        border: '#2563EB',
                                                    }}
                                                    onPress={() =>
                                                        setStatus(value)
                                                    }
                                                />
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
                        <SectionCard variant="grouped" style={{ padding: 0 }}>
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() =>
                                    router.push({
                                        pathname:
                                            '/student/requests/tickets/[id]',
                                        params: { id: item.id },
                                    })
                                }
                                className="min-h-[48px] gap-dormly-8 overflow-hidden rounded-dormly-card border border-dormly-border-decorative p-dormly-16"
                            >
                                <TicketCardContent
                                    item={item}
                                    categoryLabel={ticketLabel(item.category)}
                                >
                                    <View className="max-w-full flex-row items-center gap-dormly-4">
                                        <Ionicons
                                            name="calendar-outline"
                                            size={14}
                                            color={colors.text.secondary}
                                            accessible={false}
                                        />
                                        <Text
                                            className="shrink text-dormly-text-secondary"
                                            style={{
                                                fontSize: 12,
                                                lineHeight: 16,
                                            }}
                                        >
                                            {ticketTime(item.createdAt)}
                                        </Text>
                                    </View>
                                    {item.dueDate ? (
                                        <View className="max-w-full flex-row items-center gap-dormly-4">
                                            <Ionicons
                                                name="alarm-outline"
                                                size={14}
                                                color={colors.text.secondary}
                                                accessible={false}
                                            />
                                            <Text
                                                className="shrink text-dormly-text-secondary"
                                                style={{
                                                    fontSize: 12,
                                                    lineHeight: 16,
                                                }}
                                            >
                                                Due: {item.dueDate}
                                            </Text>
                                        </View>
                                    ) : null}
                                </TicketCardContent>
                            </TouchableOpacity>
                        </SectionCard>
                    )}
                />
            </View>
        </ScrollHeaderScope>
    );
}
