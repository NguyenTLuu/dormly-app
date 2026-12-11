import type { AdminInvoice } from '@/features/invoices/invoice.types';
import InvoicePaymentEvidence from '@/features/invoices/components/InvoicePaymentEvidence';
import { InvoiceStatusBadge, feeIcon } from './InvoiceUi';
import { billingMonth, invoiceDate } from '@/features/invoices/invoice-management.utils';
import { formatVnd, serviceLabel } from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import { invoicePaidTime } from '@/features/invoices/invoice-payment.utils';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

export default function InvoiceDetailContent({
    invoice,
}: {
    invoice: AdminInvoice;
}) {
    const status = invoiceStatus(invoice);
    return (
        <View className="gap-4">
            <View className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <View className="p-5 gap-4">
                    <View className="flex-row justify-between items-start gap-3">
                        <View className="w-12 h-12 rounded-xl bg-blue-50 items-center justify-center">
                            <Ionicons
                                name={feeIcon(invoice.feeCategory)}
                                size={25}
                                color="#2563EB"
                            />
                        </View>
                        <InvoiceStatusBadge status={status} />
                    </View>
                    <View className="gap-1">
                        <Text className="text-slate-900 text-xl font-bold">
                            {serviceLabel(invoice.feeCategory)}
                        </Text>
                        <Text className="text-slate-600 text-sm">
                            {billingMonth(invoice.month)}
                        </Text>
                    </View>
                    <Text
                        selectable
                        className="text-slate-900 text-4xl font-bold"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {formatVnd(Number(invoice.amount))}
                    </Text>
                    <Text className="text-slate-500 text-xs">
                        {status === 'PAID'
                            ? 'Total received'
                            : 'Amount to collect'}
                    </Text>
                </View>
                <View
                    className="mx-5 border-t border-slate-200"
                    style={{ borderStyle: 'dashed' }}
                />
                <View className="p-5 gap-5">
                    <View className="flex-row gap-3 items-center">
                        <View className="w-11 h-11 rounded-full bg-slate-100 items-center justify-center">
                            <Ionicons
                                name="person-outline"
                                size={21}
                                color="#475569"
                            />
                        </View>
                        <View className="flex-1 gap-1">
                            <Text className="text-slate-900 font-bold text-base">
                                {invoice.studentName ||
                                    'Resident name unavailable'}
                            </Text>
                            <View className="flex-row gap-1.5 items-center">
                                <Ionicons
                                    name="location-outline"
                                    size={14}
                                    color="#64748B"
                                />
                                <Text className="text-slate-600 text-sm flex-1">
                                    {[invoice.roomName, invoice.blockName]
                                        .filter(Boolean)
                                        .join(' · ') || 'Room not specified'}
                                </Text>
                            </View>
                        </View>
                    </View>
                    <View className="flex-row flex-wrap gap-y-4">
                        <DetailField
                            icon="calendar-outline"
                            label="Billing month"
                            value={billingMonth(invoice.month)}
                        />
                        <DetailField
                            icon={
                                status === 'OVERDUE'
                                    ? 'alert-circle-outline'
                                    : 'time-outline'
                            }
                            label="Payment due"
                            value={invoiceDate(invoice.dueDate)}
                            alert={status === 'OVERDUE'}
                        />
                    </View>
                    {invoice.notes && (
                        <View className="gap-2">
                            <View className="flex-row gap-2 items-center">
                                <Ionicons
                                    name="document-text-outline"
                                    size={17}
                                    color="#64748B"
                                />
                                <Text className="text-slate-700 font-semibold text-sm">
                                    Billing note
                                </Text>
                            </View>
                            <Text
                                selectable
                                className="text-slate-700 text-sm leading-6"
                            >
                                {invoice.notes}
                            </Text>
                        </View>
                    )}
                </View>
                <View className="bg-slate-50 px-5 py-3 border-t border-slate-100 gap-1">
                    <Text className="text-slate-500 text-xs">
                        Invoice reference
                    </Text>
                    <Text
                        selectable
                        className="text-slate-600 text-xs leading-5"
                    >
                        {invoice.id}
                    </Text>
                </View>
            </View>
            {status === 'PAID' ? (
                <>
                    <View className="flex-row gap-2.5 items-start px-1">
                        <Ionicons
                            name="checkmark-done-circle-outline"
                            size={23}
                            color="#15803D"
                        />
                        <View className="flex-1 gap-1">
                            <Text className="text-slate-800 font-bold">
                                Payment received
                            </Text>
                            <Text className="text-slate-600 text-sm">
                                {invoicePaidTime(
                                    invoice.paidAt,
                                    invoice.paymentMethod
                                )}
                            </Text>
                        </View>
                    </View>
                    <InvoicePaymentEvidence invoice={invoice} />
                </>
            ) : (
                <View
                    className={`rounded-xl p-4 flex-row gap-3 ${status === 'OVERDUE' ? 'bg-red-50' : 'bg-amber-50'}`}
                >
                    <Ionicons
                        name={
                            status === 'OVERDUE'
                                ? 'alert-circle-outline'
                                : 'time-outline'
                        }
                        size={22}
                        color={status === 'OVERDUE' ? '#991B1B' : '#92400E'}
                    />
                    <View className="flex-1 gap-1">
                        <Text
                            className={`font-bold ${status === 'OVERDUE' ? 'text-red-900' : 'text-amber-900'}`}
                        >
                            {status === 'OVERDUE'
                                ? 'Payment is overdue'
                                : status === 'UNPAID'
                                  ? 'Awaiting payment'
                                  : 'Payment status unavailable'}
                        </Text>
                        <Text
                            className={`text-sm leading-5 ${status === 'OVERDUE' ? 'text-red-800' : 'text-amber-800'}`}
                        >
                            Check the cash receipt or bank transaction before
                            recording payment.
                        </Text>
                    </View>
                </View>
            )}
        </View>
    );
}
function DetailField({
    icon,
    label,
    value,
    alert,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    alert?: boolean;
}) {
    return (
        <View className="flex-1 min-w-[128px] gap-1.5 pr-2">
            <View className="flex-row items-center gap-1.5">
                <Ionicons
                    name={icon}
                    size={16}
                    color={alert ? '#B91C1C' : '#64748B'}
                />
                <Text className="text-slate-600 text-xs">{label}</Text>
            </View>
            <Text
                className={
                    alert
                        ? 'text-red-700 font-bold text-sm'
                        : 'text-slate-900 font-semibold text-sm'
                }
            >
                {value}
            </Text>
        </View>
    );
}
