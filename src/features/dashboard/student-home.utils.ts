import type { StudentInvoice } from '@/features/invoices/student-invoice.types';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';

export function homeGreeting(hour: number) {
    return hour < 12
        ? 'Good morning,'
        : hour < 18
          ? 'Good afternoon,'
          : 'Good evening,';
}
export function homeTicketCounts(tickets: readonly { status: string }[]) {
    const counts = {
        total: tickets.length,
        active: 0,
        awaiting: 0,
        closed: 0,
        rejected: 0,
        other: 0,
    };
    for (const ticket of tickets) {
        switch (ticket.status.trim().toUpperCase()) {
            case 'OPEN':
            case 'IN_PROGRESS':
                counts.active++;
                break;
            case 'RESOLVED':
                counts.awaiting++;
                break;
            case 'CLOSED':
                counts.closed++;
                break;
            case 'REJECTED':
                counts.rejected++;
                break;
            default:
                counts.other++;
        }
    }
    return counts;
}
export function homeInvoiceSummary(
    invoices: readonly StudentInvoice[],
    now = Date.now()
) {
    const unpaid = invoices.filter((invoice) =>
        ['UNPAID', 'OVERDUE'].includes(invoiceStatus(invoice, now))
    );
    const due = (invoice: StudentInvoice) =>
        invoice.dueDate && Number.isFinite(Date.parse(invoice.dueDate))
            ? Date.parse(invoice.dueDate)
            : Infinity;
    const sorted = [...unpaid].sort(
        (a, b) => due(a) - due(b) || a.id.localeCompare(b.id)
    );
    return {
        count: unpaid.length,
        overdue: unpaid.filter(
            (invoice) => invoiceStatus(invoice, now) === 'OVERDUE'
        ).length,
        total: unpaid.reduce(
            (sum, invoice) =>
                sum +
                (Number.isFinite(Number(invoice.amount))
                    ? Number(invoice.amount)
                    : 0),
            0
        ),
        next: sorted[0] ?? null,
    };
}
