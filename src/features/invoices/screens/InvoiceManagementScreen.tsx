import { DormlyInput } from '@/theme/theme';
import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderActionButton from '@/components/layout/header/HeaderActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import {
    createAdminInvoice,
    getAdminInvoices,
    getInvoiceAssignmentOptions,
} from '@/features/invoices/invoice.api';
import AdminHeader from '@/components/layout/header/AdminHeader';
import InvoiceCreateForm from '@/features/invoices/components/InvoiceCreateForm';
import {
    InvoiceFilters,
    InvoiceListRow,
    InvoiceState,
} from '@/features/invoices/components/invoices/InvoiceUi';
import { formatVnd } from '@/features/account/student-services.utils';
import {
    invoiceOverview,
    invoiceSortLabels,
    localBillingMonth,
    selectInvoices,
    type InvoiceFilter,
    type InvoiceSort,
} from '@/features/invoices/invoice-management.utils';
import type { FeeCategory } from '@/features/invoices/invoice.types';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    RefreshControl,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { toast } from 'sonner-native';

export default function InvoiceManagementScreen({
    onBack,
}: {
    onBack?: () => void;
}) {
    const scope = queryScope(useAuth().session);
    const router = useRouter();
    const focused = useIsFocused();
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        if (!focused) return;
        const timer = setInterval(() => setNow(Date.now()), 60_000);
        return () => clearInterval(timer);
    }, [focused]);
    const client = useQueryClient();
    const [showCreate, setShowCreate] = useState(false);
    const [statusFilter, setStatusFilter] = useState<InvoiceFilter>('ALL');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState<InvoiceSort>('DUE_SOON');
    const [sortOpen, setSortOpen] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState('');
    const [category, setCategory] = useState<FeeCategory>('ROOM_RENT');
    const [amount, setAmount] = useState('');
    const [month, setMonth] = useState(localBillingMonth);
    const [notes, setNotes] = useState('');
    const submitting = useRef(false);
    const invoices = useQuery({
        queryKey: invoiceKeys.adminList(scope),
        queryFn: getAdminInvoices,
        enabled: focused,
        refetchInterval: focused ? 60_000 : false,
    });
    const refetch = invoices.refetch;
    useFocusEffect(
        useCallback(() => {
            setNow(Date.now());
            void refetch();
        }, [refetch])
    );
    const assignments = useQuery({
        queryKey: invoiceKeys.assignmentOptions(scope),
        queryFn: getInvoiceAssignmentOptions,
        enabled: showCreate && focused,
    });
    const create = useMutation({
        mutationFn: createAdminInvoice,
        retry: false,
        onSuccess: async () => {
            toast.success('Invoice generated');
            setAmount('');
            setNotes('');
            setShowCreate(false);
            await Promise.all([
                client.invalidateQueries({ queryKey: invoiceKeys.adminLists }),
                client.invalidateQueries({ queryKey: dashboardKeys.adminRoot }),
            ]);
        },
        onError: () =>
            toast.error(
                'Could not generate invoice. Your input has been kept.'
            ),
        onSettled: () => {
            submitting.current = false;
        },
    });
    const overview = invoices.data ? invoiceOverview(invoices.data, now) : null;
    const visible = selectInvoices(
        invoices.data ?? [],
        statusFilter,
        search,
        sort,
        now
    );
    const submit = () => {
        if (submitting.current) return;
        const parsedAmount = Number(amount);
        if (
            !assignments.data?.some(
                (assignment) => assignment.id === selectedAssignment
            ) ||
            !Number.isFinite(parsedAmount) ||
            parsedAmount <= 0 ||
            !/^\d{4}-(0[1-9]|1[0-2])$/.test(month.trim())
        ) {
            toast.error(
                'Choose a room assignment, a positive amount and a valid billing month.'
            );
            return;
        }
        submitting.current = true;
        create.mutate({
            roomAssignmentId: selectedAssignment,
            feeCategory: category,
            amount: parsedAmount,
            month: month.trim(),
            notes: notes.trim() || undefined,
        });
    };
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        onBack={onBack}
                        title="Invoices"
                        subtitle="Resident billing and collections"
                        rightAction={
                            <HeaderActionButton
                                label={showCreate ? 'Close' : 'New'}
                                icon={showCreate ? 'close' : 'add'}
                                accessibilityLabel={
                                    showCreate
                                        ? 'Close invoice form'
                                        : 'Create invoice'
                                }
                                disabled={create.isPending}
                                onPress={() => setShowCreate((value) => !value)}
                            />
                        }
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="flex-1"
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom: 40,
                        gap: 16,
                    }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={invoices.isRefetching}
                            onRefresh={() => {
                                void invoices.refetch();
                                if (showCreate) void assignments.refetch();
                            }}
                            tintColor="#2563EB"
                        />
                    }
                >
                    {showCreate && (
                        <>
                            {assignments.isPending && (
                                <Text className="text-slate-600">
                                    Loading room assignments…
                                </Text>
                            )}
                            {assignments.isError && (
                                <InvoiceState
                                    error
                                    title="Assignments unavailable"
                                    message="Reload the room assignments before creating an invoice."
                                    onRetry={() => void assignments.refetch()}
                                />
                            )}
                            <InvoiceCreateForm
                                assignments={assignments.data ?? []}
                                selectedAssignment={selectedAssignment}
                                category={category}
                                amount={amount}
                                month={month}
                                notes={notes}
                                pending={
                                    create.isPending ||
                                    assignments.isPending ||
                                    assignments.isError
                                }
                                onAssignment={setSelectedAssignment}
                                onCategory={setCategory}
                                onAmount={setAmount}
                                onMonth={setMonth}
                                onNotes={setNotes}
                                onSubmit={submit}
                            />
                        </>
                    )}
                    {overview && (
                        <View className="rounded-2xl bg-blue-50 p-4 gap-3">
                            <View className="flex-row items-center gap-2">
                                <Ionicons
                                    name="wallet-outline"
                                    size={20}
                                    color="#1D4ED8"
                                />
                                <Text className="text-blue-900 font-bold text-base flex-1">
                                    Billing overview
                                </Text>
                                <Text className="text-blue-800 text-xs">
                                    {overview.counts.ALL} invoices
                                </Text>
                            </View>
                            <View className="flex-row flex-wrap items-center justify-between gap-2">
                                <View>
                                    <Text className="text-blue-800 text-xs mb-1">
                                        Outstanding balance
                                    </Text>
                                    <Text
                                        className="text-blue-950 text-2xl font-bold"
                                        style={{
                                            fontVariant: ['tabular-nums'],
                                        }}
                                    >
                                        {formatVnd(overview.outstanding)}
                                    </Text>
                                </View>
                                <View className="flex-row items-center gap-1 bg-white rounded-lg p-2">
                                    <Ionicons
                                        name="alert-circle-outline"
                                        color={
                                            overview.counts.OVERDUE > 0
                                                ? '#B91C1C'
                                                : '#64748B'
                                        }
                                        size={16}
                                    />
                                    <Text
                                        className={
                                            overview.counts.OVERDUE > 0
                                                ? 'text-red-700 text-xs font-semibold'
                                                : 'text-slate-600 text-xs'
                                        }
                                    >
                                        {overview.counts.OVERDUE} overdue
                                    </Text>
                                </View>
                            </View>
                            <View className="border-t border-blue-200 pt-3 flex-row flex-wrap gap-y-3">
                                <View className="flex-1 min-w-[120px] gap-1">
                                    <Text className="text-blue-800 text-xs">
                                        Collected
                                    </Text>
                                    <Text className="text-blue-950 font-bold">
                                        {formatVnd(overview.collected)}
                                    </Text>
                                </View>
                                <View className="flex-1 min-w-[120px] gap-1">
                                    <Text className="text-blue-800 text-xs">
                                        Past due
                                    </Text>
                                    <Text className="text-blue-950 font-bold">
                                        {formatVnd(overview.overdue)}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}
                    <View className="flex-row items-center bg-white border border-slate-200 dormly-input-frame dormly-input-icon-row">
                        <Ionicons
                            name="search-outline"
                            size={DormlyInput.iconSize}
                            color="#64748B"
                        />
                        <TextInput
                            accessibilityLabel="Search invoices"
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Resident, room or month"
                            placeholderTextColor="#64748B"
                            autoCapitalize="none"
                            autoCorrect={false}
                            className="flex-1 text-slate-800 dormly-input-text"
                        />
                        {search.length > 0 && (
                            <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityLabel="Clear invoice search"
                                onPress={() => setSearch('')}
                                className="p-2"
                            >
                                <Ionicons
                                    name="close-circle"
                                    size={DormlyInput.iconSize}
                                    color="#64748B"
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                    <ScrollHeaderFilters>
                        <InvoiceFilters
                            selected={statusFilter}
                            counts={overview?.counts ?? null}
                            onChange={setStatusFilter}
                        />
                    </ScrollHeaderFilters>
                    <View className="flex-row flex-wrap justify-between items-center gap-2">
                        <Text
                            accessibilityLiveRegion="polite"
                            className="text-slate-700 font-semibold"
                        >
                            {invoices.data
                                ? `${visible.length} of ${invoices.data.length} invoices`
                                : 'Invoices'}
                        </Text>
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityState={{ expanded: sortOpen }}
                            accessibilityLabel="Sort invoices"
                            onPress={() => setSortOpen((value) => !value)}
                            className="flex-row gap-1.5 items-center py-2"
                        >
                            <Ionicons
                                name="swap-vertical-outline"
                                size={17}
                                color="#2563EB"
                            />
                            <Text className="text-blue-700 text-sm font-semibold">
                                {invoiceSortLabels[sort]}
                            </Text>
                            <Ionicons
                                name={sortOpen ? 'chevron-up' : 'chevron-down'}
                                size={14}
                                color="#2563EB"
                            />
                        </TouchableOpacity>
                    </View>
                    {sortOpen && (
                        <View className="rounded-xl bg-white border border-slate-200 p-2">
                            {(
                                Object.keys(invoiceSortLabels) as InvoiceSort[]
                            ).map((value) => (
                                <TouchableOpacity
                                    key={value}
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                        selected: sort === value,
                                    }}
                                    onPress={() => {
                                        setSort(value);
                                        setSortOpen(false);
                                    }}
                                    className="p-3 flex-row justify-between items-center"
                                >
                                    <Text className="text-slate-800">
                                        {invoiceSortLabels[value]}
                                    </Text>
                                    {sort === value && (
                                        <Ionicons
                                            name="checkmark"
                                            size={20}
                                            color="#2563EB"
                                        />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                    {invoices.isPending && !invoices.data && (
                        <InvoiceState
                            loading
                            title="Loading invoices"
                            message="Fetching resident billing records…"
                        />
                    )}
                    {invoices.isError && (
                        <InvoiceState
                            error
                            title={
                                invoices.data
                                    ? 'Could not refresh invoices'
                                    : 'Invoices unavailable'
                            }
                            message={
                                invoices.data
                                    ? 'Showing the last loaded records. Retry before making changes.'
                                    : 'Check your connection and reload the billing records.'
                            }
                            onRetry={() => void invoices.refetch()}
                        />
                    )}
                    {visible.map((invoice) => (
                        <InvoiceListRow
                            key={invoice.id}
                            invoice={invoice}
                            now={now}
                            onPress={() =>
                                router.push({
                                    pathname: '/operations/invoices/[id]',
                                    params: { id: invoice.id },
                                })
                            }
                        />
                    ))}
                    {invoices.data && visible.length === 0 && (
                        <InvoiceState
                            title={
                                search || statusFilter !== 'ALL'
                                    ? 'No matching invoices'
                                    : 'No invoices yet'
                            }
                            message={
                                search || statusFilter !== 'ALL'
                                    ? 'Try another resident, room, month or status.'
                                    : 'Create an invoice for a resident to start tracking collections.'
                            }
                            onRetry={
                                search || statusFilter !== 'ALL'
                                    ? () => {
                                          setSearch('');
                                          setStatusFilter('ALL');
                                      }
                                    : undefined
                            }
                        />
                    )}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}
