import type {
    TicketAction,
    TicketWorkflowState,
    PaymentConfirmation,
} from '../types/ticketWorkflow';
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
        throw new Error('Use YYYY-MM-DDTHH:mm in your local time.');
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
export function paymentInput(input: PaymentConfirmation) {
    if (!['CASH', 'BANK_TRANSFER'].includes(input.method))
        throw new Error('Select cash or bank transfer.');
    const reference = input.reference.trim(),
        note = input.note.trim();
    if (input.method === 'BANK_TRANSFER' && !reference)
        throw new Error('Enter the bank transaction reference.');
    if (reference.length > 100)
        throw new Error('Reference must be at most 100 characters.');
    if (note.length > 500)
        throw new Error('Note must be at most 500 characters.');
    return {
        method: input.method,
        reference: reference || null,
        note: note || null,
    };
}
// New confirmations use UTC without a suffix; legacy rows have unknown server-local semantics.
export function invoicePaidTime(value?: string | null, method?: string | null) {
    if (!value) return 'Not recorded';
    const zoned =
        method && !/(Z|[+-]\d{2}:\d{2})$/i.test(value) ? value + 'Z' : value;
    return Number.isFinite(Date.parse(zoned))
        ? new Date(zoned).toLocaleString()
        : 'Not recorded';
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
