import { accountKeys } from '@/features/account/account.keys';
import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { queryScope } from '@/providers/queryScope';
import { LabeledButton } from '@/components/ui/ActionButton';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { getInvoiceDetail } from '@/features/invoices/invoice.api';
import { useAuth } from '@/providers/AuthProvider';
import AdminHeader from '@/components/layout/header/AdminHeader';
import InvoicePaymentForm from '@/features/invoices/components/InvoicePaymentForm';
import InvoiceDetailContent from '@/features/invoices/components/invoices/InvoiceDetailContent';
import { InvoiceState } from '@/features/invoices/components/invoices/InvoiceUi';
import { formatVnd } from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import { billingMonth } from '@/features/invoices/invoice-management.utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    useFocusEffect,
    useIsFocused,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { isAxiosError } from 'axios';
import { RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function InvoiceDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { session, hasRole } = useAuth();
    const scope = queryScope(session);
    const focused = useIsFocused();
    const insets = useSafeAreaInsets();
    const client = useQueryClient();
    const [confirmPayment, setConfirmPayment] = useState(false);
    const invoice = useQuery({
        queryKey: invoiceKeys.adminDetail(id, scope),
        queryFn: () => getInvoiceDetail(id),
        enabled: Boolean(id) && focused,
        refetchInterval: focused ? 60_000 : false,
    });
    const refetch = invoice.refetch;
    useFocusEffect(
        useCallback(() => {
            if (id) void refetch();
        }, [id, refetch])
    );
    const inaccessible =
        isAxiosError(invoice.error) &&
        [403, 404].includes(invoice.error.response?.status ?? 0);
    const item = inaccessible ? undefined : invoice.data;
    const canRecord =
        item &&
        hasRole('ADMIN', 'STAFF') &&
        ['UNPAID', 'OVERDUE'].includes(invoiceStatus(item));
    const refreshLists = () =>
        Promise.all([
            client.invalidateQueries({ queryKey: invoiceKeys.adminLists }),
            client.invalidateQueries({ queryKey: dashboardKeys.adminRoot }),
            client.invalidateQueries({ queryKey: accountKeys.studentServiceRoot }),
        ]);
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <AdminHeader
                        title="Invoice details"
                        subtitle={
                            item
                                ? billingMonth(item.month) +
                                  ' · Resident billing'
                                : 'Resident billing and payment record'
                        }
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom: 24,
                        gap: 16,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={invoice.isRefetching}
                            onRefresh={() => void refetch()}
                            tintColor="#2563EB"
                        />
                    }
                >
                    {invoice.isPending && (
                        <InvoiceState
                            loading
                            title="Loading invoice"
                            message="Fetching the billing and payment record…"
                        />
                    )}
                    {invoice.isError && (
                        <InvoiceState
                            error
                            title={
                                inaccessible
                                    ? 'Invoice unavailable'
                                    : 'Could not refresh invoice'
                            }
                            message={
                                inaccessible
                                    ? 'This record was removed or is unavailable to your account.'
                                    : 'Check your connection and reload the invoice before recording payment.'
                            }
                            onRetry={() => void refetch()}
                        />
                    )}
                    {item && <InvoiceDetailContent invoice={item} />}
                </HeaderScrollView>
                {canRecord && item && (
                    <View
                        className="bg-white border-t border-slate-200 px-4 pt-3 gap-3"
                        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
                    >
                        <View className="flex-row flex-wrap items-center gap-3">
                            <View className="flex-1 min-w-[120px] gap-1">
                                <Text className="text-slate-600 text-xs">
                                    Outstanding
                                </Text>
                                <Text className="text-slate-900 font-bold text-base">
                                    {formatVnd(Number(item.amount))}
                                </Text>
                            </View>
                            <LabeledButton
                                colorStyle="primary"
                                colorFamily="green"
                                size="form"
                                layoutClassName="flex-1"
                                accessibilityRole="button"
                                disabled={invoice.isError || invoice.isRefetching}
                                onPress={() => setConfirmPayment(true)}
                                className="flex-row items-center justify-center gap-2"
                            >
                                {({ label: renderLabel, icon: renderIcon }) => (
                                    <>
                                        {renderIcon((color) => (
                                            <Ionicons
                                                name="checkmark-circle-outline"
                                                size={20}
                                                color={color}
                                            />
                                        ))}
                                        {renderLabel({ children: <>Record payment</> })}
                                    </>
                                )}
                            </LabeledButton>
                        </View>
                    </View>
                )}
                {confirmPayment && item && (
                    <InvoicePaymentForm
                        invoice={item}
                        onClose={() => setConfirmPayment(false)}
                        onConflict={async () => {
                            await refetch();
                            await refreshLists();
                        }}
                        onSaved={async (saved) => {
                            client.setQueryData(invoiceKeys.adminDetail(id, scope), saved);
                            await refreshLists();
                        }}
                    />
                )}
            </View>
        </ScrollHeaderScope>
    );
}
