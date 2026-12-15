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

export function roomBillingTotal(
    items: { roomAssignmentId: string; month: string; amount: number | string }[],
    assignmentId: string,
    month: string
) {
    const invoices = items.filter((item) =>
        item.roomAssignmentId === assignmentId && item.month === month
    );
    if (!invoices.length) return null;
    return invoices.reduce((total, item) => total + Number(item.amount), 0);
}
