import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import { Platform } from 'react-native';
import type { AdminTicket, AdminTicketDetail, PageResponse } from './operator-ticket.types';

export async function getAdminTickets(): Promise<AdminTicket[]> {
    const tickets: AdminTicket[] = [];
    for (let page = 0; ; page += 1) {
        const response = await axiosClient.get<
            ApiResponse<PageResponse<AdminTicket>>
        >('/api/tickets', { params: { page, size: 100 } });
        const result = apiResult(response.data);
        tickets.push(...result.content);
        if (
            result.last ||
            result.content.length === 0 ||
            tickets.length >= result.totalElements
        )
            return tickets;
    }
}

export async function getAdminTicketDetail(
    id: string
): Promise<AdminTicketDetail> {
    const response = await axiosClient.get<ApiResponse<AdminTicketDetail>>(
        `/api/tickets/${id}`
    );
    return apiResult(response.data);
}

export async function addAdminTicketComment(
    id: string,
    body: string,
    internal: boolean,
    files: { uri: string; name: string; mimeType?: string | null }[] = []
): Promise<void> {
    const formData = new FormData();
    formData.append('data', JSON.stringify({ body, internal }));
    for (const file of files) {
        if (Platform.OS === 'web') {
            const response = await fetch(file.uri);
            formData.append('files', await response.blob(), file.name);
        } else {
            formData.append('files', {
                uri: file.uri,
                name: file.name,
                type: file.mimeType || 'application/octet-stream',
            } as unknown as Blob);
        }
    }
    await axiosClient.post(`/api/tickets/${id}/comments`, formData);
}
