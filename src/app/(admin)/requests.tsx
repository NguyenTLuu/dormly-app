import HeaderChrome from '@/components/HeaderChrome';
import { HeaderLayout } from '@/components/HeaderMotion';
import ListRefreshButton from '@/components/manager-management/ListRefreshButton';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import {
    DormlyColors,
    DormlySpacing,
    DormlyRadius,
    DormlyTypography,
} from '@/constants/theme';
import SectionCard from '@/components/SectionCard';
import { TicketRequestRow } from '@/components/manager-requests/RequestListRows';
import SlaReportButton from '@/components/admin/ticket-metrics/SlaReportButton';
import RequestSearchBar from '@/components/manager-requests/RequestSearchBar';

import {
    matchesTicketSearch,
    matchesTransferSearch,
} from '@/utils/request-search';
import {
    getManagerTickets,
    getManagerTransfers,
    ManagerTicket,
    ManagerTicketStatus,
    ManagerTransfer,
    ManagerTransferStatus,
} from '@/api/managerRequestsApi';
import { ManagerHeader } from '@/components/manager-dashboard';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

type RequestGroup = 'tickets' | 'transfers';

const ticketStatuses: ManagerTicketStatus[] = [
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'REJECTED',
    'CLOSED',
];
const transferStatuses: ManagerTransferStatus[] = [
    'PENDING',
    'APPROVED',
    'REJECTED',
];

export default function RequestScreen() {
    const [group, setGroup] = useState<RequestGroup>('tickets');
    const [searchByGroup, setSearchByGroup] = useState<
        Record<RequestGroup, string>
    >({ tickets: '', transfers: '' });
    const [ticketStatus, setTicketStatus] =
        useState<ManagerTicketStatus>('OPEN');
    const [transferStatus, setTransferStatus] =
        useState<ManagerTransferStatus>('PENDING');
    const [category, setCategory] = useState('ALL');
    const [priority, setPriority] = useState('ALL');
    const tickets = useQuery({
        queryKey: ['manager-tickets'],
        queryFn: getManagerTickets,
    });
    const transfers = useQuery({
        queryKey: ['manager-transfers'],
        queryFn: getManagerTransfers,
    });
    const categories = useMemo(
        () => [
            'ALL',
            ...Array.from(
                new Set((tickets.data ?? []).map((item) => item.category))
            ),
        ],
        [tickets.data]
    );
    const searchedTickets = useMemo(
        () =>
            (tickets.data ?? []).filter(
                (item) =>
                    matchesTicketSearch(item, searchByGroup.tickets) &&
                    (category === 'ALL' || item.category === category) &&
                    (priority === 'ALL' || item.priority === priority)
            ),
        [tickets.data, searchByGroup.tickets, category, priority]
    );
    const searchedTransfers = useMemo(
        () =>
            (transfers.data ?? []).filter((item) =>
                matchesTransferSearch(item, searchByGroup.transfers)
            ),
        [transfers.data, searchByGroup.transfers]
    );
    const ticketItems = searchedTickets.filter(
        (item) => item.status === ticketStatus
    );
    const transferItems = searchedTransfers.filter(
        (item) => item.status === transferStatus
    );
    const searching = searchByGroup[group].trim().length > 0;
    const resultCount = (group === 'tickets' ? ticketItems : transferItems)
        .length;
    const loading = tickets.isLoading || transfers.isLoading;
    const error = tickets.isError || transfers.isError;

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Requests"
                        subtitle="Manage tickets and room transfers"
                        rightAction={
                            group === 'tickets' ? (
                                <SlaReportButton />
                            ) : undefined
                        }
                    />
                    <HeaderLayout
                        style={{
                            paddingHorizontal: 16,
                            paddingTop: 8,
                            paddingBottom: 8,
                            backgroundColor: '#F4FAFD',
                        }}
                    >
                        <View
                            accessibilityRole="tablist"
                            accessibilityLabel="Request groups"
                            className="bg-white rounded-2xl p-[4px] flex-row gap-[8px] border border-slate-100"
                        >
                            <GroupTab
                                label="Tickets"
                                icon="ticket-outline"
                                active={group === 'tickets'}
                                palette={requestGroupPalette.tickets}
                                onPress={() => setGroup('tickets')}
                            />
                            <GroupTab
                                label="Transfers"
                                icon="swap-horizontal-outline"
                                active={group === 'transfers'}
                                palette={requestGroupPalette.transfers}
                                onPress={() => setGroup('transfers')}
                            />
                        </View>
                    </HeaderLayout>
                </HeaderChrome>
                <HeaderScrollView
                    stickyHeaderIndices={[
                        2 + (loading ? 1 : 0) + (error ? 1 : 0),
                    ]}
                    keyboardAware
                    className="mt-2 px-4"
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    contentContainerStyle={{ paddingBottom: 32 }}
                >
                    <RequestSearchBar
                        group={group}
                        value={searchByGroup[group]}
                        onChange={(value) =>
                            setSearchByGroup((current) => ({
                                ...current,
                                [group]: value,
                            }))
                        }
                    />

                    <ScrollHeaderFilters>
                        {group === 'tickets' ? (
                            <>
                                <FilterRow
                                    options={categories}
                                    value={category}
                                    onChange={setCategory}
                                />
                                <PriorityFilterRow
                                    value={priority}
                                    onChange={setPriority}
                                />
                            </>
                        ) : null}
                        <StatusRow
                            options={
                                group === 'tickets'
                                    ? ticketStatuses
                                    : transferStatuses
                            }
                            value={
                                group === 'tickets'
                                    ? ticketStatus
                                    : transferStatus
                            }
                            onChange={(value) => {
                                if (group === 'tickets') {
                                    setTicketStatus(
                                        value as ManagerTicketStatus
                                    );
                                } else {
                                    setTransferStatus(
                                        value as ManagerTransferStatus
                                    );
                                }
                            }}
                            counts={
                                group === 'tickets'
                                    ? searchedTickets
                                    : searchedTransfers
                            }
                        />
                    </ScrollHeaderFilters>

                    {loading ? (
                        <ActivityIndicator className="mt-8" color="#2563EB" />
                    ) : null}
                    {error ? (
                        <View className="bg-red-50 border border-red-100 rounded-2xl p-4 mt-4">
                            <Text className="text-red-700 font-semibold">
                                Could not load requests. Ticket access currently
                                requires an ADMIN or STAFF backend role.
                            </Text>
                        </View>
                    ) : null}

                    <View
                        nativeID="requests-refresh-row"
                        style={{ backgroundColor: '#F4FAFD' }}
                    >
                        <View className="flex-row items-center justify-between gap-2 py-2">
                            <View className="flex-1 gap-1">
                                <Text className="text-[#1E293B] text-lg font-bold">
                                    {group === 'tickets'
                                        ? 'Tickets'
                                        : 'Room transfer requests'}
                                </Text>
                                {searching && (
                                    <Text
                                        accessibilityLiveRegion="polite"
                                        className="text-sm text-slate-600"
                                    >
                                        {resultCount}{' '}
                                        {resultCount === 1
                                            ? 'result'
                                            : 'results'}
                                    </Text>
                                )}
                            </View>
                            <ListRefreshButton
                                busy={
                                    tickets.isFetching || transfers.isFetching
                                }
                                tone={group === 'tickets' ? 'orange' : 'blue'}
                                onPress={() => {
                                    void tickets.refetch();
                                    void transfers.refetch();
                                }}
                            />
                        </View>
                    </View>
                    <View className="gap-3">
                        {group === 'tickets'
                            ? ticketItems.map((item) => (
                                  <SectionCard
                                      key={item.id}
                                      variant="grouped"
                                      style={{
                                          padding: 0,
                                          borderWidth: 1,
                                          borderColor: '#FFEDD5',
                                          boxShadow:
                                              '0px 2px 8px rgba(154, 52, 18, 0.08)',
                                      }}
                                  >
                                      <TicketRequestRow item={item} isLast />
                                  </SectionCard>
                              ))
                            : transferItems.map((item) => (
                                  <TransferCard key={item.id} item={item} />
                              ))}
                        {!loading &&
                        !error &&
                        (group === 'tickets' ? ticketItems : transferItems)
                            .length === 0 ? (
                            <EmptyState
                                label={
                                    searching
                                        ? 'No matches. Try another status or clear your search.'
                                        : group === 'tickets'
                                          ? 'No tickets match this view.'
                                          : 'No room transfers match this view.'
                                }
                            />
                        ) : null}
                    </View>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

// Category accents match the operational Dashboard; these are not status colors.
const requestGroupPalette = {
    tickets: {
        accent: '#F97316',
        tint: '#FFEDD5',
        selectedIconTint: '#FED7AA',
        ink: '#9A3412',
    },
    transfers: {
        accent: '#2563EB',
        tint: '#DBEAFE',
        selectedIconTint: '#BFDBFE',
        ink: '#1D4ED8',
    },
};

function GroupTab({
    label,
    icon,
    active,
    palette,
    onPress,
}: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    active: boolean;
    palette: {
        accent: string;
        tint: string;
        selectedIconTint: string;
        ink: string;
    };
    onPress: () => void;
}) {
    const [focused, setFocused] = useState(false);
    const { fontScale } = useWindowDimensions();
    const stacked = fontScale > 1.3;
    return (
        <TouchableOpacity
            onPress={onPress}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            className="flex-1"
            style={{
                minWidth: 0,
                minHeight: 48,
                paddingHorizontal: DormlySpacing[8],
                paddingVertical: DormlySpacing[8],
                flexDirection: stacked ? 'column' : 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: DormlySpacing[8],
                borderRadius: DormlyRadius.button,
                backgroundColor: active
                    ? palette.tint
                    : DormlyColors.surface.default,
                borderWidth: 1,
                borderColor: active
                    ? palette.ink
                    : DormlyColors.border.decorative,
                borderBottomWidth: 3,
                borderBottomColor: active
                    ? palette.accent
                    : DormlyColors.border.decorative,
                outlineWidth: focused ? 2 : 0,
                outlineOffset: 2,
                outlineColor: palette.ink,
                outlineStyle: 'solid',
            }}
        >
            <View
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: active
                        ? palette.selectedIconTint
                        : palette.tint,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Ionicons name={icon} size={18} color={palette.accent} />
            </View>
            <Text
                style={[
                    DormlyTypography.supporting,
                    {
                        minWidth: 0,
                        flexShrink: 1,
                        color: palette.ink,
                        fontWeight: active ? '700' : '600',
                        textAlign: 'center',
                    },
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}

const ticketPriorities: ManagerTicket['priority'][] = [
    'URGENT',
    'HIGH',
    'MEDIUM',
    'LOW',
];

function PriorityFilterRow({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3"
        >
            <View className="flex-row gap-2">
                <TouchableOpacity
                    onPress={() => onChange('ALL')}
                    className="rounded-full px-3 py-2 border"
                    style={{
                        backgroundColor:
                            value === 'ALL' ? '#E0F2FE' : '#FFFFFF',
                        borderColor: value === 'ALL' ? '#38BDF8' : '#E2E8F0',
                    }}
                >
                    <Text
                        className="text-xs font-bold"
                        style={{
                            color: value === 'ALL' ? '#0369A1' : '#64748B',
                        }}
                    >
                        All priorities
                    </Text>
                </TouchableOpacity>
                {ticketPriorities.map((option) => {
                    const palette = priorityPalette(option);
                    const active = value === option;

                    return (
                        <TouchableOpacity
                            key={option}
                            onPress={() => onChange(option)}
                            className="rounded-full px-3 py-2 border"
                            style={{
                                backgroundColor: active
                                    ? palette.background
                                    : '#FFFFFF',
                                borderColor: active
                                    ? palette.border
                                    : '#E2E8F0',
                            }}
                        >
                            <Text
                                className="text-xs font-bold"
                                style={{
                                    color: active ? palette.text : '#64748B',
                                }}
                            >
                                {formatLabel(option)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </ScrollView>
    );
}

function FilterRow({
    options,
    value,
    onChange,
}: {
    options: string[];
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-4"
        >
            <View className="flex-row gap-2">
                {options.map((option) => (
                    <TouchableOpacity
                        key={option}
                        onPress={() => onChange(option)}
                        className={`rounded-full px-3 py-2 border ${value === option ? 'bg-blue-50 border-blue-300' : 'bg-white border-slate-200'}`}
                    >
                        <Text
                            className={`text-xs font-bold ${value === option ? 'text-blue-700' : 'text-slate-600'}`}
                        >
                            {formatLabel(option)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    );
}

function StatusRow({
    options,
    value,
    onChange,
    counts,
}: {
    options: string[];
    value: string;
    onChange: (value: string) => void;
    counts: { status: string }[];
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-4"
        >
            <View className="flex-row gap-2">
                {options.map((option) => {
                    const palette = statusPalette(option);
                    const active = value === option;

                    return (
                        <TouchableOpacity
                            key={option}
                            onPress={() => onChange(option)}
                            className="rounded-xl px-3 py-2.5 border"
                            style={{
                                backgroundColor: active
                                    ? palette.solid
                                    : palette.background,
                                borderColor: active
                                    ? palette.solid
                                    : palette.border,
                            }}
                        >
                            <Text
                                className="text-xs font-bold"
                                style={{
                                    color: active ? '#FFFFFF' : palette.text,
                                }}
                            >
                                {formatLabel(option)} ({' '}
                                {
                                    counts.filter(
                                        (item) => item.status === option
                                    ).length
                                }
                                )
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </ScrollView>
    );
}

function TransferCard({ item }: { item: ManagerTransfer }) {
    const router = useRouter();
    return (
        <TouchableOpacity
            onPress={() =>
                router.push({
                    pathname: '/manager-details/transfer/[id]',
                    params: { id: item.id },
                })
            }
            accessibilityRole="button"
            accessibilityLabel={`Review room transfer ${item.id.slice(0, 8)}`}
            activeOpacity={0.75}
            style={{
                borderWidth: 1,
                borderColor: '#DBEAFE',
                borderRadius: DormlyRadius.card,
                backgroundColor: '#FFFFFF',
                boxShadow: '0px 2px 8px rgba(29, 78, 216, 0.08)',
            }}
        >
            <View
                style={{ overflow: 'hidden', borderRadius: DormlyRadius.card }}
            >
                <Svg
                    pointerEvents="none"
                    accessible={false}
                    style={{ position: 'absolute', right: 0, top: 0 }}
                    width={180}
                    height={44}
                    viewBox="0 0 180 44"
                >
                    <Path
                        d="M0 0H180V39C138 7 109 28 72 12C50 3 29 0 0 0Z"
                        fill="#EFF6FF"
                    />
                    <Path d="M77 0H180V23C136 0 121 14 77 0Z" fill="#DBEAFE" />
                </Svg>
                <View className="flex-row items-start gap-dormly-12 p-dormly-16">
                    <View
                        style={{
                            width: 48,
                            height: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#EFF6FF',
                            borderRadius: DormlyRadius.button,
                        }}
                    >
                        <Ionicons
                            name="swap-horizontal-outline"
                            size={26}
                            color="#2563EB"
                            accessible={false}
                        />
                    </View>
                    <View
                        className="min-w-0 flex-1 gap-dormly-4"
                        style={{
                            borderLeftWidth: 1,
                            borderLeftColor: '#DBEAFE',
                            paddingLeft: DormlySpacing[12],
                        }}
                    >
                        <View className="flex-row flex-wrap items-start justify-between gap-dormly-8">
                            <Text
                                style={[
                                    DormlyTypography.body,
                                    {
                                        color: DormlyColors.text.primary,
                                        fontWeight: '700',
                                        flexGrow: 1,
                                        flexShrink: 1,
                                    },
                                ]}
                            >
                                Room transfer request
                            </Text>
                            <Pill
                                label={formatLabel(item.status)}
                                type="status"
                            />
                        </View>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: '#1D4ED8', fontWeight: '600' },
                            ]}
                        >
                            {item.id.slice(0, 8).toUpperCase()}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                { color: DormlyColors.text.secondary },
                            ]}
                        >
                            {item.reason}
                        </Text>
                    </View>
                </View>
                <View
                    className="flex-row items-center gap-dormly-8 px-dormly-16 py-dormly-8"
                    style={{ backgroundColor: '#EFF6FF' }}
                >
                    <Ionicons
                        name="calendar-outline"
                        size={16}
                        color={DormlyColors.text.secondary}
                        accessible={false}
                    />
                    <Text
                        style={[
                            DormlyTypography.caption,
                            {
                                color: DormlyColors.text.secondary,
                                flexShrink: 1,
                            },
                        ]}
                    >
                        Requested {formatDate(item.createdAt)}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

function Pill({ label, type }: { label: string; type: 'priority' | 'status' }) {
    const value = label.toUpperCase().replace(/ /g, '_');
    const palette =
        type === 'priority' ? priorityPalette(value) : statusPalette(value);

    return (
        <View
            className="self-start rounded-full px-2.5 py-1 mt-0.5"
            style={{ backgroundColor: palette.background }}
        >
            <Text
                className="text-[10px] font-bold"
                style={{ color: palette.text }}
            >
                {label}
            </Text>
        </View>
    );
}

function priorityPalette(priority: string) {
    switch (priority) {
        case 'URGENT':
            return {
                background: '#FEE2E2',
                border: '#FCA5A5',
                text: '#B91C1C',
            };
        case 'HIGH':
            return {
                background: '#FFEDD5',
                border: '#FDBA74',
                text: '#C2410C',
            };
        case 'LOW':
            return {
                background: '#CCFBF1',
                border: '#5EEAD4',
                text: '#0F766E',
            };
        default:
            return {
                background: '#FEF3C7',
                border: '#FCD34D',
                text: '#A16207',
            };
    }
}

function statusPalette(status: string) {
    switch (status) {
        case 'OPEN':
        case 'PENDING':
            return {
                background: '#FEF3C7',
                border: '#FCD34D',
                text: '#A16207',
                solid: '#D97706',
            };
        case 'IN_PROGRESS':
            return {
                background: '#DBEAFE',
                border: '#93C5FD',
                text: '#1D4ED8',
                solid: '#2563EB',
            };
        case 'RESOLVED':
        case 'APPROVED':
            return {
                background: '#DCFCE7',
                border: '#86EFAC',
                text: '#15803D',
                solid: '#16A34A',
            };
        case 'REJECTED':
            return {
                background: '#FEE2E2',
                border: '#FCA5A5',
                text: '#B91C1C',
                solid: '#DC2626',
            };
        default:
            return {
                background: '#E2E8F0',
                border: '#CBD5E1',
                text: '#475569',
                solid: '#64748B',
            };
    }
}
function EmptyState({ label }: { label: string }) {
    return (
        <View className="bg-white rounded-2xl p-6 items-center border border-dashed border-slate-300">
            <Ionicons name="file-tray-outline" size={30} color="#94A3B8" />
            <Text className="text-slate-500 text-sm font-semibold mt-2">
                {label}
            </Text>
        </View>
    );
}
function formatLabel(value: string) {
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function formatDate(value?: string | null) {
    return value
        ? new Intl.DateTimeFormat('en', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
          }).format(new Date(value))
        : 'No date';
}
