import type { TicketAction, TicketWorkflowState } from '@/features/tickets/ticket-workflow.types';
export function allowsTicket(
    ticket: TicketWorkflowState,
    action: TicketAction
) {
    return ticket.allowedActions?.includes(action) === true;
}
export function ticketReason(value: string) {
    const reason = value.trim();
    if (reason.length < 10 || reason.length > 4000)
        throw new Error(
            'Enter a reason or resolution note between 10 and 4000 characters.'
        );
    return reason;
}
export function ticketVersion(ticket: TicketWorkflowState) {
    if (!Number.isSafeInteger(ticket.version) || ticket.version! < 0)
        throw new Error('Reload this ticket before making changes.');
    return ticket.version!;
}
export function deadlineInput(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))
        throw new Error('Enter both date (DD/MM/YYYY) and time (HH:mm) in your local time.');
    const date = new Date(value);
    if (
        !Number.isFinite(date.getTime()) ||
        date.getFullYear() !== Number(value.slice(0, 4)) ||
        date.getMonth() + 1 !== Number(value.slice(5, 7)) ||
        date.getDate() !== Number(value.slice(8, 10)) ||
        date.getHours() !== Number(value.slice(11, 13)) ||
        date.getMinutes() !== Number(value.slice(14, 16))
    )
        throw new Error('Enter a valid local date and time.');
    return date.toISOString();
}
export interface TicketCommand {
    path: string;
    method: 'post' | 'patch' | 'put';
    body: Record<string, unknown>;
    files?: {
        id: string;
        name: string;
        uri: string;
        size?: number;
        mimeType?: string | null;
    }[];
    multipart?: boolean;
    key: string;
}
export type TicketCommandDraft = Omit<TicketCommand, 'key'>;
export function prepareTicketCommand(
    draft: TicketCommandDraft,
    previous?: TicketCommand | null
): TicketCommand {
    const signature = (value: TicketCommandDraft) =>
        JSON.stringify([
            value.path,
            value.method,
            value.body,
            value.files,
            value.multipart,
        ]);
    if (previous && signature(previous) === signature(draft)) return previous;
    return {
        ...draft,
        key:
            'ticket-' +
            Date.now().toString(36) +
            '-' +
            Math.random().toString(36).slice(2) +
            '-' +
            Math.random().toString(36).slice(2),
    };
}
