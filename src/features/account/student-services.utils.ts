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
