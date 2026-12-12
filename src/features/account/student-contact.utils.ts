export function birthDateInput(value: string, today = new Date()) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
    if (!match) throw new Error('Enter your birth date as DD/MM/YYYY.');
    const [, dd, mm, yyyy] = match;
    const day = Number(dd),
        month = Number(mm),
        year = Number(yyyy);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > days[month - 1])
        throw new Error('Enter a valid calendar date for your birth date.');
    const iso = `${yyyy}-${mm}-${dd}`;
    const current = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (iso > current) throw new Error('Birth date cannot be in the future.');
    return `${iso}T00:00:00`;
}

export function emailRequiresSignIn(previous: string, updated: string) {
    return previous.trim() !== updated.trim();
}
