const vietnamOffset = 7 * 60 * 60 * 1000;

export function vietnamDateTime(value: string): string {
    const input = value.trim();
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input))
        throw new Error('Enter a date (DD/MM/YYYY) and time (HH:mm) in Vietnam time.');
    const date = new Date(input + ':00+07:00');
    if (
        !Number.isFinite(date.getTime()) ||
        vietnamTimeInput(date.toISOString()) !== input
    )
        throw new Error('Enter a valid date and time.');
    return date.toISOString();
}

export function vietnamTimeInput(instant?: string | null) {
    if (!instant) return '';
    const shifted = new Date(Date.parse(instant) + vietnamOffset);
    return Number.isFinite(shifted.getTime())
        ? shifted.toISOString().slice(0, 16)
        : '';
}

export function reportDate(value: string, inclusiveEnd = false) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim()))
        throw new Error('Enter a complete date (DD/MM/YYYY).');
    const start = vietnamDateTime(value.trim() + 'T00:00');
    return inclusiveEnd
        ? new Date(Date.parse(start) + 86_400_000).toISOString()
        : start;
}
