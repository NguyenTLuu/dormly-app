import { axiosClient } from './axiosClient';
import { appendTicketFiles } from './ticketApi';
import type { ApiResponse } from '@/types/api';
import type { TicketDetail } from '@/types/ticket';
import type {
    TicketReopenRequest,
    TicketHistoryEntry,
} from '@/types/ticketWorkflow';
import type { TicketCommand } from '@/utils/ticket-workflow';
export async function executeTicketCommand(
    command: TicketCommand
): Promise<TicketDetail> {
    let body: unknown = command.body;
    if (command.multipart) {
        const form = new FormData();
        form.append('data', JSON.stringify(command.body));
        await appendTicketFiles(form, command.files ?? []);
        body = form;
    }
    const { data } = await axiosClient.request<ApiResponse<TicketDetail>>({
        url: command.path,
        method: command.method,
        data: body,
        headers: { 'Idempotency-Key': command.key },
    });
    return data.result;
}
export async function getTicketReopens(id: string, reporter: boolean) {
    const { data } = await axiosClient.get<ApiResponse<TicketReopenRequest[]>>(
        `${reporter ? '/api/users/me/tickets' : '/api/tickets'}/${encodeURIComponent(id)}/reopen-requests`
    );
    return data.result;
}
export async function getTicketHistory(
    id: string,
    reporter: boolean,
    page: number
) {
    const { data } = await axiosClient.get<
        ApiResponse<{
            content: TicketHistoryEntry[];
            last: boolean;
            number: number;
        }>
    >(
        `${reporter ? '/api/users/me/tickets' : '/api/tickets'}/${encodeURIComponent(id)}/history`,
        { params: { page, size: 20 } }
    );
    return data.result;
}
