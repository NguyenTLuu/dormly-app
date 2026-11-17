import { axiosClient } from './axiosClient';
import { Platform } from 'react-native';
import { ticketUploadError } from '@/utils/student-tickets';

import type { ApiResponse } from '../types/api';
import type {
    CreateTicketRequest,
    TicketAttachment,
    TicketDetail,
    StudentTicketSummary,
    StudentTicketComment,
} from '../types/ticket';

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

    return response.data.result;
}

export async function getMyTickets(): Promise<StudentTicketSummary[]> {
    const { data } = await axiosClient.get<ApiResponse<StudentTicketSummary[]>>(
        '/api/users/me/tickets'
    );
    return data.result;
}

export async function getMyTicket(id: string): Promise<TicketDetail> {
    const { data } = await axiosClient.get<ApiResponse<TicketDetail>>(
        `/api/users/me/tickets/${encodeURIComponent(id)}`
    );
    return data.result;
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
    return data.result;
}

export async function appendTicketFiles(
    form: FormData,
    files: TicketAttachment[]
) {
    const error = ticketUploadError(files);
    if (error) throw new Error(error);
    for (const file of files) {
        if (Platform.OS === 'web') {
            const response = await fetch(file.uri);
            if (!response.ok)
                throw new Error('Could not read the selected file.');
            form.append('files', await response.blob(), file.name);
        } else {
            form.append('files', {
                uri: file.uri,
                name: file.name,
                type: file.mimeType,
            } as unknown as Blob);
        }
    }
}
