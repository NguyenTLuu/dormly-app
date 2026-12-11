import { DormlyColors, DormlyLayout, DormlySpacing } from '@/theme/theme';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { ManagementListTabs } from '@/components/forms/ManagementListControls';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderLayout } from '@/components/layout/header/HeaderMotion';
import ListRefreshButton from '@/components/layout/header/ListRefreshButton';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import SectionCard from '@/components/ui/SectionCard';
import { TicketRequestRow } from '@/features/requests/components/RequestListRows';
import SlaReportButton from '@/features/tickets/components/ticket-metrics/SlaReportButton';
import RequestSearchBar from '@/features/requests/components/RequestSearchBar';
import {
    matchesTicketSearch,
    matchesTransferSearch,
} from '@/features/requests/request-search.utils';
import { getManagerTickets, ManagerTicketStatus } from '@/features/tickets/manager-ticket.api';
import { getManagerTransfers, ManagerTransferStatus } from '@/features/transfers/manager-transfer.api';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { PriorityFilterRow, FilterRow, StatusRow } from '@/features/requests/components/RequestListFilters';
import { TransferCard } from '@/features/requests/components/TransferRequestCard';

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
    const scope = queryScope(useAuth().session);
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
        queryKey: ticketKeys.managerList(scope),
        queryFn: getManagerTickets,
    });
    const transfers = useQuery({
        queryKey: transferKeys.managerList(scope),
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
                            <View
                                pointerEvents={
                                    group === 'tickets' ? 'auto' : 'none'
                                }
                                importantForAccessibility={
                                    group === 'tickets'
                                        ? 'auto'
                                        : 'no-hide-descendants'
                                }
                                accessibilityElementsHidden={
                                    group !== 'tickets'
                                }
                                style={{ opacity: group === 'tickets' ? 1 : 0 }}
                            >
                                <SlaReportButton />
                            </View>
                        }
                    />
                    <HeaderLayout
                        style={{
                            paddingHorizontal: DormlyLayout.screen,
                            paddingTop: DormlySpacing[8],
                            // FilterChip centers its 32dp face in a 48dp touch target.
                            // The first row already supplies the Residents 8dp visual gap.
                            gap: 8,
                            backgroundColor: DormlyColors.background.screen,
                        }}
                    >
                        <ManagementListTabs
                            accessibilityLabel="Request groups"
                            value={group}
                            options={[
                                {
                                    value: 'tickets',
                                    label: 'Tickets',
                                    tone: 'orange',
                                    icon: 'ticket-outline',
                                },
                                {
                                    value: 'transfers',
                                    label: 'Transfers',
                                    tone: 'blue',
                                    icon: 'swap-horizontal-outline',
                                },
                            ]}
                            onChange={setGroup}
                        />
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
                    </HeaderLayout>
                </HeaderChrome>
                <HeaderScrollView
                    stickyHeaderIndices={[
                        1 + (loading ? 1 : 0) + (error ? 1 : 0),
                    ]}
                    keyboardAware
                    className="px-4"
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    contentContainerStyle={{ paddingBottom: 32 }}
                >
                    <ScrollHeaderFilters>
                        <View style={{ gap: DormlySpacing[4] }}>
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
                        </View>
                    </ScrollHeaderFilters>

                    {loading ? (
                        <ActivityIndicator className="mt-8" color={DormlyColors.loading.indicator} />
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
                        style={{ backgroundColor: DormlyColors.background.screen }}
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
