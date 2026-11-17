import { getMyInvoice } from '@/api/studentServicesApi';
import { useAuth } from '@/auth/AuthContext';
import InvoicePaymentDemo from '@/components/student-invoices/InvoicePaymentDemo';
import ServicePage, {
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import { useLocalSearchParams } from 'expo-router';
export default function PaymentPreview() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const query = useStudentServiceQuery(['invoice', id], () =>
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
