import { axiosClient } from './axiosClient';
import type { ApiResponse } from '@/types/api';
import type {
    StudentAnnouncement,
    StudentInvoice,
} from '@/types/studentServices';

export async function getMyInvoices(): Promise<StudentInvoice[]> {
    const { data } = await axiosClient.get<ApiResponse<StudentInvoice[]>>(
        '/api/users/me/invoices'
    );
    return data.result;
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

export async function getPublicAnnouncements(): Promise<StudentAnnouncement[]> {
    const { data } =
        await axiosClient.get<ApiResponse<StudentAnnouncement[]>>(
            '/api/announcements'
        );
    return data.result;
}

export async function getPublicAnnouncement(
    id: string
): Promise<StudentAnnouncement> {
    const { data } = await axiosClient.get<ApiResponse<StudentAnnouncement>>(
        `/api/announcements/${encodeURIComponent(id)}`
    );
    return data.result;
}
