import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { StudentInvoice } from './student-invoice.types';

export async function getMyInvoices(): Promise<StudentInvoice[]> {
    const { data } = await axiosClient.get<ApiResponse<StudentInvoice[]>>(
        '/api/users/me/invoices'
    );
    return apiResult(data);
}

// Resolve detail through the self-scoped collection: the generic invoice-by-ID
// endpoint currently does not enforce invoice ownership on the backend.
export async function getMyInvoice(
    id: string,
    userId: string
): Promise<StudentInvoice | null> {
    const invoices = await getMyInvoices();
    return (
        invoices.find((item) => item.id === id && item.studentId === userId) ??
        null
    );
}
