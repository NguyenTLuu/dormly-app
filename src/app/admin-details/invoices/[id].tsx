import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { getInvoiceDetail } from '@/api/adminApi';
import { useAuth } from '@/auth/AuthContext';
import { AdminHeader } from '@/components/admin';
import InvoicePaymentForm from '@/components/admin/InvoicePaymentForm';
import InvoiceDetailContent from '@/components/admin/invoices/InvoiceDetailContent';
import { InvoiceState } from '@/components/admin/invoices/InvoiceUi';
import { formatVnd, invoiceStatus } from '@/utils/student-services';
import { billingMonth } from '@/utils/invoice-management';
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
    const { hasRole } = useAuth();
    const focused = useIsFocused();
    const insets = useSafeAreaInsets();
    const client = useQueryClient();
    const [confirmPayment, setConfirmPayment] = useState(false);
    const invoice = useQuery({
        queryKey: ['admin-invoice', id],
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
            client.invalidateQueries({ queryKey: ['admin-invoices'] }),
            client.invalidateQueries({ queryKey: ['admin-dashboard'] }),
            client.invalidateQueries({ queryKey: ['student-service'] }),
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
                            <LabeledButton size="form" layoutClassName="flex-1"
                                accessibilityRole="button"
                                disabled={
                                    invoice.isError || invoice.isRefetching
                                }
                                onPress={() => setConfirmPayment(true)}
                                className={`flex-row items-center justify-center gap-2 ${invoice.isError || invoice.isRefetching ? 'bg-slate-300' : 'bg-blue-600'}`}
                            >
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={20}
                                    color="white"
                                />
                                <ButtonLabel className="text-white">
                                    Record payment
                                </ButtonLabel>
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
                            client.setQueryData(['admin-invoice', id], saved);
                            await refreshLists();
                        }}
                    />
                )}
            </View>
        </ScrollHeaderScope>
    );
}
