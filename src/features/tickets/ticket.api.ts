import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import { appendTicketFiles } from '@/features/tickets/ticket-attachment.api';

import type { ApiResponse } from '@/services/api/api.types';
import type {
    CreateTicketRequest,
    TicketAttachment,
    TicketDetail,
    StudentTicketSummary,
    StudentTicketComment,
} from '@/features/tickets/ticket.types';

export async function createTicketApi(
    request: CreateTicketRequest
): Promise<TicketDetail> {
    const formData = new FormData();
    const { files, ...data } = request;

    formData.append('data', JSON.stringify(data));
    await appendTicketFiles(formData, files);

    const response = await axiosClient.post<ApiResponse<TicketDetail>>(
        '/api/users/me/tickets',
        formData
    );

    return apiResult(response.data);
}

export async function getMyTickets(): Promise<StudentTicketSummary[]> {
    const { data } = await axiosClient.get<ApiResponse<StudentTicketSummary[]>>(
        '/api/users/me/tickets'
    );
    return apiResult(data);
}

export async function getMyTicket(id: string): Promise<TicketDetail> {
    const { data } = await axiosClient.get<ApiResponse<TicketDetail>>(
        `/api/users/me/tickets/${encodeURIComponent(id)}`
    );
    return apiResult(data);
}

export async function addMyTicketComment(
    id: string,
    body: string,
    files: TicketAttachment[]
) {
    if (!body.trim()) throw new Error('Write a message before sending.');
    const form = new FormData();
    form.append('data', JSON.stringify({ body: body.trim(), internal: false }));
    await appendTicketFiles(form, files);
    const { data } = await axiosClient.post<ApiResponse<StudentTicketComment>>(
        `/api/users/me/tickets/${encodeURIComponent(id)}/comments`,
        form
    );
    return apiResult(data);
}

