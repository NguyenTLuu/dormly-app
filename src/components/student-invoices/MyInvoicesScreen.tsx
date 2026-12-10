import OperationalSearchField from '@/components/OperationalSearchField';
import { getMyInvoices } from '@/api/studentServicesApi';
import { useAuth } from '@/auth/AuthContext';
import FeatureInfo from '@/components/FeatureInfo';
import ServicePage, {
    ServiceFilters,
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import {
    formatVnd,
    invoiceStatus,
    invoiceTotal,
    newestFirst,
    serviceLabel,
    serviceTime,
} from '@/utils/student-services';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export function InvoiceStatusBadge({ status }: { status: string }) {
    const palette =
        status === 'PAID'
            ? { bg: '#DCFCE7', text: '#166534' }
            : status === 'OVERDUE'
              ? { bg: '#FEE2E2', text: '#B91C1C' }
              : { bg: '#FEF3C7', text: '#92400E' };
    return (
        <View
            className="self-start rounded-full px-3 py-1"
            style={{ backgroundColor: palette.bg }}
        >
            <Text className="text-xs font-bold" style={{ color: palette.text }}>
                {serviceLabel(status)}
            </Text>
        </View>
    );
}

export default function MyInvoicesScreen() {
    const router = useRouter();
    const { session } = useAuth();
    const query = useStudentServiceQuery(['invoices'], getMyInvoices);
    const [status, setStatus] = useState('ALL');
    const [search, setSearch] = useState('');
    const own = (query.data ?? []).filter(
        (item) => item.studentId === session?.userId
    );
    const invoices = own
        .filter(
            (item) =>
                (status === 'ALL' || invoiceStatus(item) === status) &&
                `${item.month} ${item.roomName} ${serviceLabel(item.feeCategory)}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase())
        )
        .sort((a, b) => newestFirst(a.month, b.month));
    return (
        <ServicePage
            title="My invoices"
            subtitle="Your dormitory fees and payment records"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            <FeatureInfo>
                Review your fees and contact dormitory management for payment
                instructions. Payment status is recorded by management.
            </FeatureInfo>
            {query.data ? (
                <View className="bg-white border border-slate-200 rounded-2xl p-4 gap-1 shadow-dormly-card">
                    <Text className="text-slate-600 text-sm">
                        Outstanding balance
                    </Text>
                    <Text className="text-slate-800 text-2xl font-bold">
                        {formatVnd(invoiceTotal(own))}
                    </Text>
                    <Text className="text-slate-500 text-xs">
                        {
                            own.filter(
                                (item) =>
                                    item.status === 'UNPAID' ||
                                    item.status === 'OVERDUE'
                            ).length
                        }{' '}
                        unpaid invoice(s)
                    </Text>
                </View>
            ) : null}
            <OperationalSearchField
                accessibilityLabel="Search invoices by month, room or fee"
                value={search}
                onChangeText={setSearch}
                placeholder="Search month, room or fee"
                placeholderTextColor="#64748B"

            />
            <ServiceFilters
                selected={status}
                onChange={setStatus}
                values={['ALL', 'UNPAID', 'OVERDUE', 'PAID'].map((value) => ({
                    value,
                    label: value === 'ALL' ? 'All' : serviceLabel(value),
                }))}
            />
            {query.isLoading ? (
                <ServiceState loading title="Loading invoices..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title="Could not refresh invoices"
                    message="Last loaded records remain visible when available."
                    retry={() => void query.refetch()}
                />
            ) : null}
            {invoices.map((item) => (
                <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() =>
                        router.push({
                            pathname: '/student-services/invoices/[id]',
                            params: { id: item.id },
                        })
                    }
                    className="bg-white border border-slate-200 rounded-2xl p-4 gap-3 shadow-dormly-card"
                >
                    <View className="flex-row items-center gap-2">
                        <Text className="text-slate-800 flex-1 text-base font-bold">
                            {serviceLabel(item.feeCategory)}
                        </Text>
                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#64748B"
                        />
                    </View>
                    <Text className="text-slate-800 text-xl font-bold">
                        {formatVnd(item.amount)}
                    </Text>
                    <View className="flex-row flex-wrap gap-2 items-center">
                        <InvoiceStatusBadge status={invoiceStatus(item)} />
                        <Text className="text-slate-600 text-sm">
                            {item.month} ·{' '}
                            {item.roomName || 'Room not specified'}
                        </Text>
                    </View>
                    <Text className="text-slate-500 text-xs">
                        Due: {serviceTime(item.dueDate)}
                    </Text>
                </TouchableOpacity>
            ))}
            {!query.isLoading && !query.isError && invoices.length === 0 ? (
                <ServiceState
                    title={
                        search || status !== 'ALL'
                            ? 'No matching invoices'
                            : 'No invoices yet'
                    }
                    message={
                        search || status !== 'ALL'
                            ? 'Try another search or status.'
                            : 'Your fees will appear here when management issues an invoice.'
                    }
                />
            ) : null}
        </ServicePage>
    );
}
