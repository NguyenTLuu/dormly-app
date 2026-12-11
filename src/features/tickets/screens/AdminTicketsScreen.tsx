import { ticketKeys } from '@/features/tickets/tickets.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { LabeledButton } from '@/components/ui/ActionButton';
import { FilterChip } from '@/components/forms/SelectionControls';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderLayout } from '@/components/layout/header/HeaderMotion';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import SlaReportButton from '@/features/tickets/components/ticket-metrics/SlaReportButton';
import { KeyboardAwareScrollView as ScrollView } from '@/components/forms/KeyboardAwareScrollView';
import { getAdminTickets } from '@/features/tickets/operator-ticket.api';
import AdminHeader from '@/components/layout/header/AdminHeader';
import type {
    AdminTicket,
    AdminTicketPriority,
    AdminTicketStatus,
} from '@/features/tickets/operator-ticket.types';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const statuses: ('ALL' | AdminTicketStatus)[] = [
    'ALL',
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'REJECTED',
    'CLOSED',
];
const priorities: ('ALL' | AdminTicketPriority)[] = [
    'ALL',
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT',
];

export default function AdminTicketsScreen() {
    const scope = queryScope(useAuth().session);
    const [filter, setFilter] = useState<(typeof statuses)[number]>('ALL');
    const [priorityFilter, setPriorityFilter] =
        useState<(typeof priorities)[number]>('ALL');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [filterVisible, setFilterVisible] = useState(false);
    const router = useRouter();
    const tickets = useQuery({
        queryKey: ticketKeys.adminList(scope),
        queryFn: getAdminTickets,
    });
    const visibleTickets = useMemo(
        () =>
            (tickets.data ?? []).filter(
                (ticket) =>
                    (filter === 'ALL' || ticket.status === filter) &&
                    (priorityFilter === 'ALL' ||
                        ticket.priority === priorityFilter) &&
                    (categoryFilter === 'ALL' ||
                        ticket.category === categoryFilter)
            ),
        [tickets.data, filter, priorityFilter, categoryFilter]
    );
    const categories = Array.from(
        new Set((tickets.data ?? []).map((ticket) => ticket.category))
    );
    const countFor = (status: AdminTicketStatus) =>
        (tickets.data ?? []).filter((ticket) => ticket.status === status)
            .length;

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        title="Tickets"
                        subtitle="System-wide incident administration"
                        rightAction={<SlaReportButton />}
                    />
                    <HeaderLayout
                        style={{ paddingHorizontal: 16, paddingTop: 8 }}
                    >
                        <View className="flex-row gap-[8px] mb-4">
                            {(
                                [
                                    ['OPEN', countFor('OPEN'), 'blue'],
                                    [
                                        'IN_PROGRESS',
                                        countFor('IN_PROGRESS'),
                                        'orange',
                                    ],
                                    ['RESOLVED', countFor('RESOLVED'), 'green'],
                                    ['REJECTED', countFor('REJECTED'), 'red'],
                                    ['CLOSED', countFor('CLOSED'), 'purple'],
                                ] as const
                            ).map(([status, count, tone]) => (
                                <View
                                    key={status}
                                    className="flex-1 bg-white rounded-2xl border border-slate-100 p-3 shadow-dormly-card"
                                >
                                    <View
                                        className={`w-8 h-8 rounded-full items-center justify-center ${tone === 'blue' ? 'bg-blue-50' : tone === 'orange' ? 'bg-orange-50' : tone === 'green' ? 'bg-emerald-50' : tone === 'red' ? 'bg-red-50' : 'bg-purple-50'}`}
                                    >
                                        <Ionicons
                                            name={
                                                status === 'OPEN'
                                                    ? 'ticket-outline'
                                                    : status === 'IN_PROGRESS'
                                                      ? 'time-outline'
                                                      : status === 'RESOLVED'
                                                        ? 'checkmark-circle-outline'
                                                        : status === 'REJECTED'
                                                          ? 'close-circle-outline'
                                                          : 'lock-closed-outline'
                                            }
                                            size={17}
                                            color={
                                                tone === 'blue'
                                                    ? '#2563EB'
                                                    : tone === 'orange'
                                                      ? '#EA580C'
                                                      : tone === 'green'
                                                        ? '#16A34A'
                                                        : tone === 'red'
                                                          ? '#DC2626'
                                                          : '#7C3AED'
                                            }
                                        />
                                    </View>
                                    <Text className="text-[#1E293B] text-xl font-bold mt-2">
                                        {count}
                                    </Text>
                                    <Text className="text-slate-500 text-[9px] font-bold mt-1">
                                        {status.replace('_', ' ')}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </HeaderLayout>
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 32 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={tickets.isRefetching}
                            onRefresh={() => void tickets.refetch()}
                            tintColor="#2563EB"
                            colors={['#2563EB']}
                        />
                    }
                >
                    <View className="flex-row items-center justify-between mb-4">
                        <Text className="text-[#1E293B] text-lg font-bold">
                            All tickets
                        </Text>
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="slate"
                            size="standard"
                            onPress={() => setFilterVisible(true)}
                            className="flex-row items-center"
                        >
                            {({ label: renderLabel, icon: renderIcon }) => (
                                <>
                                    {renderIcon((color) => (
                                        <Ionicons
                                            name="options-outline"
                                            size={17}
                                            color={color}
                                        />
                                    ))}
                                    {renderLabel({ className: 'ml-1', children: <>Filter</> })}
                                </>
                            )}
                        </LabeledButton>
                    </View>
                    <ScrollHeaderFilters>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            className="mb-4"
                        >
                            <View className="flex-row gap-[8px]">
                                {statuses.map((status) => (
                                    <FilterChip
                                        key={status}
                                        label={status.replace('_', ' ')}
                                        selected={filter === status}
                                        selectedPalette={{
                                            fill: '#2563EB',
                                            ink: '#FFFFFF',
                                            border: '#2563EB',
                                        }}
                                        onPress={() => setFilter(status)}
                                    />
                                ))}
                            </View>
                        </ScrollView>
                    </ScrollHeaderFilters>
                    {tickets.isLoading ? (
                        <ActivityIndicator color="#0F172A" />
                    ) : null}
                    {tickets.isError ? (
                        <Text className="text-red-600 font-semibold">
                            Could not load tickets.
                        </Text>
                    ) : null}
                    <View className="gap-3">
                        {visibleTickets.map((ticket) => (
                            <TicketCard
                                key={ticket.id}
                                ticket={ticket}
                                onOpen={() =>
                                    router.push({
                                        pathname: '/operations/ticket/[id]',
                                        params: { id: ticket.id },
                                    })
                                }
                            />
                        ))}
                    </View>
                </HeaderScrollView>
                <FilterModal
                    visible={filterVisible}
                    status={filter}
                    priority={priorityFilter}
                    category={categoryFilter}
                    categories={categories}
                    onStatusChange={setFilter}
                    onPriorityChange={setPriorityFilter}
                    onCategoryChange={setCategoryFilter}
                    onClose={() => setFilterVisible(false)}
                />
            </View>
        </ScrollHeaderScope>
    );
}

function TicketCard({
    ticket,
    onOpen,
}: {
    ticket: AdminTicket;
    onOpen: () => void;
}) {
    return (
        <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-dormly-card">
            <View className="flex-row justify-between gap-3">
                <View className="w-11 h-11 rounded-xl bg-blue-50 items-center justify-center mr-1">
                    <Ionicons name="ticket-outline" size={23} color="#2563EB" />
                </View>
                <View className="flex-1">
                    <Text className="text-xs font-bold text-blue-600">
                        {ticket.code}
                    </Text>
                    <Text className="text-[#1E293B] font-bold mt-1">
                        {ticket.title}
                    </Text>
                    <Text className="text-[#64748B] text-xs mt-1">
                        {ticket.category} ·{' '}
                        {ticket.reporterName || 'Unknown reporter'}
                    </Text>
                </View>
                <View className="items-end gap-2">
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                </View>
            </View>
            <View className="flex-row flex-wrap gap-x-4 gap-y-1 mt-3">
                <Meta
                    icon="person-outline"
                    value={ticket.reporterName || 'Unknown reporter'}
                />
                <Meta
                    icon="calendar-outline"
                    value={
                        ticket.createdAt
                            ? formatDate(ticket.createdAt)
                            : 'No date'
                    }
                />
                {ticket.resolutionDueAt || ticket.dueDate ? (
                    <Meta
                        icon="alarm-outline"
                        value={`Due ${formatDate(ticket.resolutionDueAt || ticket.dueDate!)}`}
                    />
                ) : null}
            </View>
            {ticket.pendingReopenRequest && (
                <Text className="text-amber-800 font-bold text-sm mt-3">
                    Awaiting reopening review
                </Text>
            )}
            <Text className="text-amber-800 text-xs mt-3">
                Priority: {ticket.priority}
            </Text>
            <LabeledButton
                colorStyle="outline"
                colorFamily="blue"
                size="compact"
                layoutClassName="mt-3"
                onPress={onOpen}
                className="flex-row items-center justify-end"
            >
                {({ label: renderLabel, icon: renderIcon }) => (
                    <>
                        {renderLabel({ children: <>View details</> })}
                        {renderIcon((color) => (
                            <Ionicons name="chevron-forward" size={16} color={color} />
                        ))}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}

function StatusBadge({ status }: { status: AdminTicketStatus }) {
    const style: Record<AdminTicketStatus, string> = {
        OPEN: 'bg-blue-50 text-blue-600',
        IN_PROGRESS: 'bg-orange-50 text-orange-600',
        RESOLVED: 'bg-emerald-50 text-emerald-600',
        REJECTED: 'bg-red-50 text-red-600',
        CLOSED: 'bg-purple-50 text-purple-600',
    };
    const colors = style[status].split(' ');
    return (
        <View className={`px-2.5 py-1 rounded-lg ${colors[0]}`}>
            <Text className={`text-[10px] font-bold ${colors[1]}`}>
                {status.replace('_', ' ')}
            </Text>
        </View>
    );
}

function PriorityBadge({ priority }: { priority: AdminTicketPriority }) {
    const style: Record<AdminTicketPriority, string> = {
        LOW: 'bg-emerald-50 text-emerald-600',
        MEDIUM: 'bg-orange-50 text-orange-600',
        HIGH: 'bg-red-50 text-red-600',
        URGENT: 'bg-purple-50 text-purple-600',
    };
    const colors = style[priority].split(' ');
    return (
        <View className={`px-2.5 py-1 rounded-lg ${colors[0]}`}>
            <Text className={`text-[10px] font-bold ${colors[1]}`}>
                {priority}
            </Text>
        </View>
    );
}

function Meta({
    icon,
    value,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    value: string;
}) {
    return (
        <View className="flex-row items-center">
            <Ionicons name={icon} size={14} color="#64748B" />
            <Text className="text-[#64748B] text-xs ml-1">{value}</Text>
        </View>
    );
}

function FilterModal({
    visible,
    status,
    priority,
    category,
    categories,
    onStatusChange,
    onPriorityChange,
    onCategoryChange,
    onClose,
}: {
    visible: boolean;
    status: 'ALL' | AdminTicketStatus;
    priority: 'ALL' | AdminTicketPriority;
    category: string;
    categories: string[];
    onStatusChange: (value: 'ALL' | AdminTicketStatus) => void;
    onPriorityChange: (value: 'ALL' | AdminTicketPriority) => void;
    onCategoryChange: (value: string) => void;
    onClose: () => void;
}) {
    return (
        <Modal visible={visible} transparent animationType="slide">
            <View className="flex-1 bg-slate-900/35 justify-end">
                <View className="bg-white rounded-t-3xl px-5 pt-3 pb-8">
                    <View className="w-12 h-1.5 rounded-full bg-slate-300 self-center mb-5" />
                    <View className="flex-row items-center justify-between">
                        <Text className="text-[#1E293B] text-xl font-bold">
                            Filter Tickets
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#64748B" />
                        </TouchableOpacity>
                    </View>
                    <FilterSection
                        title="Status"
                        values={statuses}
                        selected={status}
                        onSelect={onStatusChange}
                    />
                    <FilterSection
                        title="Priority"
                        values={priorities}
                        selected={priority}
                        onSelect={onPriorityChange}
                    />
                    <FilterSection
                        title="Category"
                        values={['ALL', ...categories]}
                        selected={category}
                        onSelect={onCategoryChange}
                    />
                    <LabeledButton
                        colorStyle="primary"
                        colorFamily="blue"
                        size="form"
                        layoutClassName="mt-5"
                        onPress={onClose}
                        className="items-center"
                    >
                        {({ label: renderLabel }) => (
                            <>{renderLabel({ children: <>Apply Filters</> })}</>
                        )}
                    </LabeledButton>
                </View>
            </View>
        </Modal>
    );
}

function FilterSection<T extends string>({
    title,
    values,
    selected,
    onSelect,
}: {
    title: string;
    values: T[];
    selected: T;
    onSelect: (value: T) => void;
}) {
    return (
        <View className="mt-5">
            <Text className="text-[#1E293B] font-bold mb-2">{title}</Text>
            <ScrollHeaderFilters>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row gap-[8px]">
                        {values.map((value) => (
                            <FilterChip
                                key={value}
                                label={value.replace('_', ' ')}
                                selected={selected === value}
                                selectedPalette={{
                                    fill: '#EFF6FF',
                                    ink: '#2563EB',
                                    border: '#2563EB',
                                }}
                                onPress={() => onSelect(value)}
                            />
                        ))}
                    </View>
                </ScrollView>
            </ScrollHeaderFilters>
        </View>
    );
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date(value));
}
