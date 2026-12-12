import type { ManagerTicket } from '@/features/tickets/manager-ticket.api';
import type { ManagerTransfer } from '@/features/transfers/manager-transfer.api';

function normalize(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .trim();
}
function matches(
    query: string,
    fields: (string | null | undefined)[]
): boolean {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const text = normalize(
        fields
            .filter((value): value is string => typeof value === 'string')
            .join(' ')
    );
    return terms.every((term) => text.includes(term));
}
export function matchesTicketSearch(
    ticket: ManagerTicket,
    query: string
): boolean {
    return matches(query, [
        ticket.code,
        ticket.id,
        ticket.title,
        ticket.reporterName,
    ]);
}
export function matchesTransferSearch(
    transfer: ManagerTransfer,
    query: string
): boolean {
    return matches(query, [
        transfer.id,
        transfer.reason,
        transfer.userId,
        transfer.fromRoomId,
        transfer.toRoomId,
        transfer.reviewNote,
    ]);
}
