import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { getMyInvoice } from '@/features/invoices/student-invoice.api';
import { useAuth } from '@/providers/AuthProvider';
import InvoicePaymentDemo from '@/features/invoices/components/InvoicePaymentDemo';
import ServicePage, {
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { useLocalSearchParams } from 'expo-router';
export default function PaymentPreview() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const query = useStudentServiceQuery(invoiceKeys.studentDetail(id), () =>
        getMyInvoice(id, session!.userId)
    );
    return (
        <ServicePage
            title="Payment preview"
            subtitle="Demo interface · no transaction"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            {query.isPending && (
                <ServiceState loading title="Loading invoice…" />
            )}
            {query.isError && (
                <ServiceState
                    title="Invoice unavailable"
                    retry={() => void query.refetch()}
                />
            )}
            {query.data === null && (
                <ServiceState
                    title="Invoice unavailable"
                    message="This invoice is not available to your account."
                />
            )}
            {query.data && !query.isError && (
                <InvoicePaymentDemo key={query.data.id} invoice={query.data} />
            )}
        </ServicePage>
    );
}
