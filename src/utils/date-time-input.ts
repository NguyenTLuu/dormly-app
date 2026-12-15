const digits = (value: string, limit: number) => value.replace(/\D/g, '').slice(0, limit);

export function formatDateInput(value: string) {
    const number = digits(value, 8);
    return [number.slice(0, 2), number.slice(2, 4), number.slice(4)].filter(Boolean).join('/');
}

export function formatTimeInput(value: string) {
    const number = digits(value, 4);
    return [number.slice(0, 2), number.slice(2)].filter(Boolean).join(':');
}

export function dateInputFromIso(value: string) {
    const [year = '', month = '', day = ''] = value.split('-');
    return [day, month, year].filter(Boolean).join('/');
}

// Retain incomplete fields in their canonical slots so controlled inputs can be edited.
export function dateInputToIso(value: string) {
    const number = digits(value, 8);
    return number ? `${number.slice(4)}-${number.slice(2, 4)}-${number.slice(0, 2)}` : '';
}

export function splitDateTimeInput(value: string) {
    const [date, time = ''] = value.split('T');
    return { date: dateInputFromIso(date), time: time.slice(0, 5) };
}

export function joinDateTimeInput(date: string, time: string) {
    const iso = dateInputToIso(date);
    return time ? `${iso}T${time}` : iso;
}

export function isCalendarDate(value: string) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match) return false;
    const [, day, month, year] = match;
    const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === `${year}-${month}-${day}`;
}

export function isClockTime(value: string) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export const dateInputError = (value: string) =>
    value.length === 10 && !isCalendarDate(value) ? 'Enter a valid calendar date.' : undefined;

export const timeInputError = (value: string) =>
    value.length === 5 && !isClockTime(value) ? 'Enter a time between 00:00 and 23:59.' : undefined;

export function isoDateInputProps(value: string, onChange: (value: string) => void) {
    return {
        value: dateInputFromIso(value),
        onChangeText: (next: string) => onChange(dateInputToIso(next)),
        placeholder: 'DD/MM/YYYY',
        keyboardType: 'number-pad' as const,
    };
}

export function monthInputFromIso(value: string) {
    const [year, month] = value.split('-');
    return [month, year].filter(Boolean).join('/');
}

export function monthInputToIso(value: string) {
    const number = digits(value, 6);
    return number ? `${number.slice(2)}-${number.slice(0, 2)}` : '';
}
