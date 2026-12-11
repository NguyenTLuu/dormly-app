import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import InvoicePaymentEvidence from '@/features/invoices/components/InvoicePaymentEvidence';
import { invoicePaidTime } from '@/features/invoices/invoice-payment.utils';
import { getMyInvoice } from '@/features/invoices/student-invoice.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ServicePage, {
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { formatVnd, serviceLabel, serviceTime } from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { InvoiceStatusBadge } from '@/features/invoices/components/StudentInvoiceStatusBadge';

export default function StudentInvoiceDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const query = useStudentServiceQuery(invoiceKeys.studentDetail(id), () =>
        getMyInvoice(id, session!.userId)
    );
    const item = query.data;
    return (
        <ServicePage
            title="Invoice details"
            subtitle="Your fee record"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            {query.isLoading ? (
                <ServiceState loading title="Loading invoice..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title="Could not refresh invoice"
                    retry={() => void query.refetch()}
                />
            ) : null}
            {query.data === null ? (
                <ServiceState
                    title="Invoice unavailable"
                    message="This invoice was removed or does not belong to your account. Return to My invoices to choose another record."
                />
            ) : null}
            {item ? (
                <>
                    <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3 shadow-dormly-card">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                            <Text className="flex-1 text-slate-800 text-lg font-bold">
                                {serviceLabel(item.feeCategory)}
                            </Text>
                            <InvoiceStatusBadge status={invoiceStatus(item)} />
                        </View>
                        <Text
                            className="text-slate-900 text-2xl font-bold"
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {formatVnd(item.amount)}
                        </Text>
                        <View className="border-t border-slate-100 pt-3 gap-2">
                            <InvoiceInfoRow
                                label="Billing month"
                                value={item.month}
                            />
                            <InvoiceInfoRow
                                label="Room"
                                value={item.roomName || 'Not specified'}
                            />
                            <InvoiceInfoRow
                                label="Resident"
                                value={
                                    item.studentName ||
                                    session?.fullName ||
                                    'You'
                                }
                            />
                            <InvoiceInfoRow
                                label="Due"
                                value={serviceTime(item.dueDate)}
                            />
                            {item.paidAt ? (
                                <InvoiceInfoRow
                                    label="Paid"
                                    value={invoicePaidTime(
                                        item.paidAt,
                                        item.paymentMethod
                                    )}
                                />
                            ) : null}
                        </View>
                        {item.notes ? (
                            <View className="border-t border-slate-100 pt-3 gap-1">
                                <Text className="text-slate-800 text-sm font-semibold">
                                    Notes
                                </Text>
                                <Text
                                    selectable
                                    className="text-slate-600 text-sm leading-5"
                                >
                                    {item.notes}
                                </Text>
                            </View>
                        ) : null}
                        <Text
                            selectable
                            className="text-slate-500 text-xs leading-4"
                        >
                            Invoice reference: {item.id}
                        </Text>
                    </View>
                    {['UNPAID', 'OVERDUE'].includes(invoiceStatus(item)) && (
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="compact"
                            accessibilityRole="button"
                            onPress={() =>
                                router.push({
                                    pathname: '/student/services/invoices/payment/[id]',
                                    params: { id: item.id },
                                })
                            }
                            className="items-center"
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>View payment demo</> })}</>
                            )}
                        </LabeledButton>
                    )}
                    <InvoicePaymentEvidence invoice={item} />
                    <FeatureInfo
                        title={
                            item.status === 'PAID'
                                ? 'Payment recorded'
                                : 'Payment guidance'
                        }
                    >
                        {item.status === 'PAID'
                            ? 'Management has marked this invoice as paid. Contact the dormitory office if the record is incorrect.'
                            : 'Contact the dormitory office for verified payment instructions. Keep your payment receipt and wait for management to update this record.'}
                    </FeatureInfo>
                </>
            ) : null}
        </ServicePage>
    );
}

/** Compact label/value rows; values wrap and remain selectable. */
function InvoiceInfoRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row items-start gap-3">
            <Text className="w-[96px] text-slate-500 text-sm leading-5">
                {label}
            </Text>
            <Text
                selectable
                className="flex-1 text-slate-800 text-sm leading-5"
            >
                {value}
            </Text>
        </View>
    );
}
