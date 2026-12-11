import type { AdminInvoice } from '@/features/invoices/invoice.types';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
export type InvoiceFilter = 'ALL' | 'UNPAID' | 'PAID' | 'OVERDUE';
export type InvoiceSort = 'DUE_SOON' | 'NEWEST' | 'AMOUNT_DESC';
export const invoiceFilters: InvoiceFilter[] = [
    'ALL',
    'UNPAID',
    'PAID',
    'OVERDUE',
];
export const invoiceSortLabels: Record<InvoiceSort, string> = {
    DUE_SOON: 'Due soon',
    NEWEST: 'Billing month',
    AMOUNT_DESC: 'Highest amount',
};
export function billingMonth(value: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
        return value || 'Month unavailable';
    return new Date(
        Number(value.slice(0, 4)),
        Number(value.slice(5)) - 1,
        1
    ).toLocaleDateString('en', { month: 'short', year: 'numeric' });
}
export function invoiceDate(value?: string | null) {
    return value && Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleDateString('en', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : 'Not set';
}
export function localBillingMonth(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
export function invoiceOverview(items: AdminInvoice[], now = Date.now()) {
    const counts: Record<InvoiceFilter, number> = {
        ALL: items.length,
        UNPAID: 0,
        PAID: 0,
        OVERDUE: 0,
    };
    let outstanding = 0,
        collected = 0,
        overdue = 0;
    for (const item of items) {
        const status = invoiceStatus(item, now);
        const amount = Number.isFinite(Number(item.amount))
            ? Number(item.amount)
            : 0;
        if (status === 'PAID') {
            counts.PAID++;
            collected += amount;
        }
        if (status === 'UNPAID') {
            counts.UNPAID++;
            outstanding += amount;
        }
        if (status === 'OVERDUE') {
            counts.OVERDUE++;
            outstanding += amount;
            overdue += amount;
        }
    }
    return { counts, outstanding, collected, overdue };
}
export function selectInvoices(
    items: AdminInvoice[],
    filter: InvoiceFilter,
    search: string,
    sort: InvoiceSort,
    now = Date.now()
) {
    const query = search.trim().toLocaleLowerCase();
    return items
        .filter(
            (item) =>
                (filter === 'ALL' || invoiceStatus(item, now) === filter) &&
                (!query ||
                    [
                        item.studentName,
                        item.roomName,
                        item.blockName,
                        item.month,
                        billingMonth(item.month),
                        item.feeCategory.replaceAll('_', ' '),
                        item.id,
                        item.paymentReference,
                    ]
                        .filter(Boolean)
                        .join(' ')
                        .toLocaleLowerCase()
                        .includes(query))
        )
        .sort((a, b) => {
            if (sort === 'AMOUNT_DESC') {
                const diff = (Number(b.amount) || 0) - (Number(a.amount) || 0);
                if (diff) return diff;
            } else if (sort === 'NEWEST') {
                const diff = b.month.localeCompare(a.month);
                if (diff) return diff;
            } else {
                const outstanding = (item: AdminInvoice) =>
                    ['UNPAID', 'OVERDUE'].includes(invoiceStatus(item, now));
                if (outstanding(a) !== outstanding(b))
                    return outstanding(a) ? -1 : 1;
                const time = (value?: string | null) =>
                    value && Number.isFinite(Date.parse(value))
                        ? Date.parse(value)
                        : Infinity;
                const aDue = time(a.dueDate),
                    bDue = time(b.dueDate);
                if (aDue !== bDue) return aDue < bDue ? -1 : 1;
            }
            return a.id.localeCompare(b.id);
        });
}
