

export function priorityPalette(priority: string) {
    switch (priority) {
        case 'URGENT':
            return {
                background: '#FEE2E2',
                border: '#FCA5A5',
                text: '#B91C1C',
            };
        case 'HIGH':
            return {
                background: '#FFEDD5',
                border: '#FDBA74',
                text: '#C2410C',
            };
        case 'LOW':
            return {
                background: '#CCFBF1',
                border: '#5EEAD4',
                text: '#0F766E',
            };
        default:
            return {
                background: '#FEF3C7',
                border: '#FCD34D',
                text: '#A16207',
            };
    }
}

export function statusPalette(status: string) {
    switch (status) {
        case 'OPEN':
        case 'PENDING':
            return {
                background: '#FEF3C7',
                border: '#FCD34D',
                text: '#A16207',
                solid: '#D97706',
            };
        case 'IN_PROGRESS':
            return {
                background: '#DBEAFE',
                border: '#93C5FD',
                text: '#1D4ED8',
                solid: '#2563EB',
            };
        case 'RESOLVED':
        case 'APPROVED':
            return {
                background: '#DCFCE7',
                border: '#86EFAC',
                text: '#15803D',
                solid: '#16A34A',
            };
        case 'REJECTED':
            return {
                background: '#FEE2E2',
                border: '#FCA5A5',
                text: '#B91C1C',
                solid: '#DC2626',
            };
        default:
            return {
                background: '#E2E8F0',
                border: '#CBD5E1',
                text: '#475569',
                solid: '#64748B',
            };
    }
}

export function formatLabel(value: string) {
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
