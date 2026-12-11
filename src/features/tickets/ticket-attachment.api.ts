import { axiosClient } from '@/services/api/axiosClient';
import { ticketUploadError } from '@/features/tickets/student-tickets.utils';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import { Platform } from 'react-native';

const attachmentPath = /^\/api\/ticket-attachments\/[A-Za-z0-9._-]+$/;

export function isTicketAttachmentUrl(
    url: string | null | undefined
): url is string {
    return Boolean(url && attachmentPath.test(url));
}

export async function getTicketAttachmentDataUrl(fileUrl: string): Promise<string> {
    if (!isTicketAttachmentUrl(fileUrl)) throw new Error('File URL is unavailable');

    const response = await axiosClient.get<Blob>(fileUrl, { responseType: 'blob' });
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
            typeof reader.result === 'string'
                ? resolve(reader.result)
                : reject(new Error());
        reader.onerror = reject;
        reader.readAsDataURL(response.data);
    });
}

export async function deleteTicketAttachment(id: string): Promise<void> {
    await axiosClient.delete('/api/ticket-attachments/' + id);
}

export async function appendTicketFiles(
    form: FormData,
    files: TicketAttachment[]
) {
    const error = ticketUploadError(files);
    if (error) throw new Error(error);
    for (const file of files) {
        if (Platform.OS === 'web') {
            const response = await fetch(file.uri);
            if (!response.ok)
                throw new Error('Could not read the selected file.');
            form.append('files', await response.blob(), file.name);
        } else {
            form.append('files', {
                uri: file.uri,
                name: file.name,
                type: file.mimeType,
            } as unknown as Blob);
        }
    }
}
