import { axiosClient } from './axiosClient';

import type { ApiResponse } from '@/types/api';
import { parsePersonalInboxItem } from '@/utils/app-notifications';

const inboxPath = '/api/users/me/notifications';

export async function getMyNotifications(page: number, signal?: AbortSignal) {
    const { data } = await axiosClient.get<
        ApiResponse<{
            content: unknown[];
            number: number;
            last: boolean;
        }>
    >(inboxPath, { params: { page, size: 20 }, signal });
    return {
        number: data.result.number,
        last: data.result.last,
        items: data.result.content.flatMap((row) => {
            const item = parsePersonalInboxItem(row);
            return item ? [item] : [];
        }),
    };
}

export async function getMyIncidentUnreadCount(signal?: AbortSignal) {
    const { data } = await axiosClient.get<ApiResponse<{ count: number }>>(
        inboxPath + '/unread-count',
        { signal }
    );
    return data.result.count;
}

export async function markMyIncidentNoticeRead(id: string) {
    const { data } = await axiosClient.post<ApiResponse<unknown>>(
        `${inboxPath}/${encodeURIComponent(id)}/read`
    );
    const updated = parsePersonalInboxItem(data.result);
    if (updated?.id !== id || !updated.incident?.readAt) {
        throw new Error('The server did not confirm read status.');
    }
    return updated;
}
