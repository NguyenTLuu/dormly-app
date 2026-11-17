import type { StudentInvoice } from '@/types/studentServices';
import { homeInvoiceSummary } from '@/utils/student-home';
import {
    formatVnd,
    invoiceStatus,
    serviceLabel,
} from '@/utils/student-services';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeBills({
    query,
    now,
}: {
    query: HomeQuery<StudentInvoice[]>;
    now: number;
}) {
    const router = useRouter();
    const summary =
        query.data && !query.isError
            ? homeInvoiceSummary(query.data, now)
            : null;
    const next = summary?.next;
    return (
        <View className="gap-3">
            <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-lg font-bold text-slate-900">
                    Bills & deadlines
                </Text>
                <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => router.push('/student-services/invoices')}
                    className="min-h-11 justify-center"
                >
                    <Text className="text-sm font-semibold text-blue-700">
                        View all
                    </Text>
                </TouchableOpacity>
            </View>
            <View className="overflow-hidden rounded-2xl bg-white">
                {query.isError || query.isPending || !summary ? (
                    <View className="px-4">
                        <HomeQueryFeedback
                            error={query.isError}
                            label="invoices"
                            retry={query.refetch}
                        />
                    </View>
                ) : next ? (
                    <>
                        <View className="flex-row flex-wrap items-center justify-between gap-3 bg-blue-50 px-4 py-4">
                            <View className="flex-row items-center gap-2">
                                <Ionicons
                                    name="receipt-outline"
                                    size={20}
                                    color="#2563EB"
                                />
                                <Text className="text-sm font-semibold text-blue-800">
                                    {summary.count} unpaid
                                </Text>
                            </View>
                            <Text className="text-lg font-bold text-blue-800">
                                {formatVnd(summary.total)}
                            </Text>
                        </View>
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`View ${serviceLabel(next.feeCategory)} invoice`}
                            onPress={() =>
                                router.push({
                                    pathname: '/student-services/invoices/[id]',
                                    params: { id: next.id },
                                })
                            }
                            className="gap-3 p-4"
                        >
                            <View className="flex-row flex-wrap items-center justify-between gap-2">
                                <Text className="flex-1 text-base font-bold text-slate-900">
                                    {serviceLabel(next.feeCategory)}
                                </Text>
                                <View
                                    className={`rounded-full px-3 py-1 ${invoiceStatus(next, now) === 'OVERDUE' ? 'bg-red-50' : 'bg-amber-50'}`}
                                >
                                    <Text
                                        className={`text-xs font-semibold ${invoiceStatus(next, now) === 'OVERDUE' ? 'text-red-700' : 'text-amber-800'}`}
                                    >
                                        {invoiceStatus(next, now) === 'OVERDUE'
                                            ? 'Overdue'
                                            : 'Unpaid'}
                                    </Text>
                                </View>
                            </View>
                            <View className="flex-row flex-wrap items-center justify-between gap-2">
                                <Text className="text-sm text-slate-600">
                                    {next.dueDate &&
                                    Number.isFinite(Date.parse(next.dueDate))
                                        ? `Due ${new Date(next.dueDate).toLocaleDateString()}`
                                        : 'Due date not provided'}
                                </Text>
                                <Text className="text-sm font-semibold text-slate-900">
                                    {formatVnd(next.amount)}
                                </Text>
                            </View>
                            <View className="flex-row items-center justify-between border-t border-slate-100 pt-3">
                                <Text className="text-sm font-semibold text-blue-700">
                                    View invoice
                                </Text>
                                <Ionicons
                                    name="arrow-forward"
                                    size={19}
                                    color="#2563EB"
                                />
                            </View>
                        </TouchableOpacity>
                        {summary.overdue > 0 && (
                            <Text className="px-4 pb-4 text-xs text-red-700">
                                {summary.overdue} overdue{' '}
                                {summary.overdue === 1 ? 'invoice' : 'invoices'}
                            </Text>
                        )}
                    </>
                ) : (
                    <View className="flex-row items-center gap-3 p-5">
                        <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
                            <Ionicons
                                name="checkmark-done-outline"
                                size={23}
                                color="#047857"
                            />
                        </View>
                        <View className="flex-1 gap-1">
                            <Text className="text-base font-semibold text-slate-900">
                                Nothing due
                            </Text>
                            <Text className="text-sm text-slate-600">
                                No unpaid invoices right now.
                            </Text>
                        </View>
                    </View>
                )}
            </View>
        </View>
    );
}
