import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';

import type { ApiResponse } from '@/services/api/api.types';
import { parsePersonalInboxItem } from '@/features/notifications/app-notifications.utils';

const inboxPath = '/api/users/me/notifications';

export async function getMyNotifications(page: number, signal?: AbortSignal) {
    const { data } = await axiosClient.get<
        ApiResponse<{
            content: unknown[];
            number: number;
            last: boolean;
        }>
    >(inboxPath, { params: { page, size: 20 }, signal });
    const { number, last, content } = apiResult(data);
    return {
        number,
        last,
        items: content.flatMap((row) => {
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
    return apiResult(data).count;
}

export async function markMyIncidentNoticeRead(id: string) {
    const { data } = await axiosClient.post<ApiResponse<unknown>>(
        `${inboxPath}/${encodeURIComponent(id)}/read`
    );
    const updated = parsePersonalInboxItem(apiResult(data));
    if (updated?.id !== id || !updated.incident?.readAt) {
        throw new Error('The server did not confirm read status.');
    }
    return updated;
}
