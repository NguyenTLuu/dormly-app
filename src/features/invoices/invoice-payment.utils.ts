import type { PaymentConfirmation } from './invoice.types';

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
