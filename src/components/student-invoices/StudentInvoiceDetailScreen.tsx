import InvoicePaymentEvidence from '@/components/admin/InvoicePaymentEvidence';
import { invoicePaidTime } from '@/utils/ticket-workflow';
import { getMyInvoice } from '@/api/studentServicesApi';
import { useAuth } from '@/auth/AuthContext';
import FeatureInfo from '@/components/FeatureInfo';
import ServicePage, {
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import {
    formatVnd,
    invoiceStatus,
    serviceLabel,
    serviceTime,
} from '@/utils/student-services';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import { InvoiceStatusBadge } from './MyInvoicesScreen';

export default function StudentInvoiceDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const query = useStudentServiceQuery(['invoice', id], () =>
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
                    <View className="bg-white rounded-2xl border border-slate-200 p-5 gap-3">
                        <Text className="text-slate-800 text-xl font-bold">
                            {serviceLabel(item.feeCategory)}
                        </Text>
                        <Text className="text-slate-800 text-3xl font-bold">
                            {formatVnd(item.amount)}
                        </Text>
                        <InvoiceStatusBadge status={invoiceStatus(item)} />
                        <Text className="text-slate-700">
                            Billing month: {item.month}
                        </Text>
                        <Text className="text-slate-700">
                            Room: {item.roomName || 'Not specified'}
                        </Text>
                        <Text className="text-slate-700">
                            Resident:{' '}
                            {item.studentName || session?.fullName || 'You'}
                        </Text>
                        <Text className="text-slate-700">
                            Due: {serviceTime(item.dueDate)}
                        </Text>
                        {item.paidAt ? (
                            <Text className="text-slate-700">
                                Paid:{' '}
                                {invoicePaidTime(
                                    item.paidAt,
                                    item.paymentMethod
                                )}
                            </Text>
                        ) : null}
                        {item.notes ? (
                            <>
                                <Text className="text-slate-800 font-bold mt-2">
                                    Notes
                                </Text>
                                <Text
                                    selectable
                                    className="text-slate-600 leading-6"
                                >
                                    {item.notes}
                                </Text>
                            </>
                        ) : null}
                        <Text selectable className="text-slate-500 text-xs">
                            Invoice reference: {item.id}
                        </Text>
                    </View>
                    {['UNPAID', 'OVERDUE'].includes(invoiceStatus(item)) && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() =>
                                router.push({
                                    pathname:
                                        '/student-services/invoices/payment/[id]',
                                    params: { id: item.id },
                                })
                            }
                            className="bg-blue-50 rounded-xl p-4 items-center"
                        >
                            <Text className="text-blue-700 font-bold">
                                View payment demo
                            </Text>
                        </TouchableOpacity>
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
