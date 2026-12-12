export const ticketStatuses = [
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'REJECTED',
    'CLOSED',
] as const;
export const ticketFileTypes = [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'application/pdf',
];
export const maxTicketFiles = 5;
export const maxTicketFileBytes = 10 * 1024 * 1024;

export function ticketUploadError(
    files: { name: string; size?: number; mimeType?: string | null }[]
) {
    if (files.length > maxTicketFiles)
        return 'Attach up to 5 files per message.';
    for (const file of files) {
        if (!file.mimeType || !ticketFileTypes.includes(file.mimeType))
            return `${file.name}: choose a PNG, JPEG, GIF, WebP or PDF file.`;
        if (
            file.size === undefined ||
            !Number.isFinite(file.size) ||
            file.size <= 0
        )
            return `${file.name}: file size could not be verified. Choose the file again.`;
        if (file.size > maxTicketFileBytes)
            return `${file.name}: maximum file size is 10 MB.`;
    }
    return null;
}

export function ownsTicketFile(
    file: { uploadedById?: string | null },
    userId?: string
) {
    return Boolean(userId && file.uploadedById === userId);
}

export function ticketLabel(value: string) {
    return value
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function ticketTone(value: string) {
    switch (value) {
        case 'OPEN':
        case 'MEDIUM':
            return { bg: '#FEF3C7', color: '#92400E' };
        case 'IN_PROGRESS':
            return { bg: '#DBEAFE', color: '#1D4ED8' };
        case 'RESOLVED':
            return { bg: '#DCFCE7', color: '#166534' };
        case 'REJECTED':
        case 'URGENT':
            return { bg: '#FEE2E2', color: '#B91C1C' };
        case 'HIGH':
            return { bg: '#FFEDD5', color: '#9A3412' };
        case 'LOW':
            return { bg: '#CCFBF1', color: '#115E59' };
        default:
            return { bg: '#F1F5F9', color: '#475569' };
    }
}

export function ticketTime(value?: string | null) {
    return value && Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleString()
        : 'Not recorded';
}
