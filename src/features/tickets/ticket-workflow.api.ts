import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import { appendTicketFiles } from '@/features/tickets/ticket-attachment.api';
import type { ApiResponse } from '@/services/api/api.types';
import type { TicketDetail } from '@/features/tickets/ticket.types';
import type {
    TicketReopenRequest,
    TicketHistoryEntry,
} from '@/features/tickets/ticket-workflow.types';
import type { TicketCommand } from '@/features/tickets/ticket-workflow.utils';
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
    return apiResult(data);
}
export async function getTicketReopens(id: string, reporter: boolean) {
    const { data } = await axiosClient.get<ApiResponse<TicketReopenRequest[]>>(
        `${reporter ? '/api/users/me/tickets' : '/api/tickets'}/${encodeURIComponent(id)}/reopen-requests`
    );
    return apiResult(data);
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
    return apiResult(data);
}
