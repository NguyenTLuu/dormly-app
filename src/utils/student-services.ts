export function invoiceStatus(
    item: { status: string; dueDate?: string | null },
    now = Date.now()
) {
    const status = item.status.trim().toUpperCase();
    if (
        status === 'UNPAID' &&
        item.dueDate &&
        Number.isFinite(Date.parse(item.dueDate)) &&
        Date.parse(item.dueDate) < now
    )
        return 'OVERDUE';
    return status || 'UNKNOWN';
}

export function invoiceTotal(items: { amount: number; status: string }[]) {
    return items
        .filter((item) => item.status === 'UNPAID' || item.status === 'OVERDUE')
        .reduce(
            (sum, item) =>
                sum +
                (Number.isFinite(Number(item.amount))
                    ? Number(item.amount)
                    : 0),
            0
        );
}

export function formatVnd(amount: number) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function serviceLabel(value: string) {
    return value
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function serviceTime(value?: string | null) {
    return value && Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleString()
        : 'Not recorded';
}

export function newestFirst(a?: string | null, b?: string | null) {
    const time = (value?: string | null) =>
        value && Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0;
    return time(b) - time(a);
}
