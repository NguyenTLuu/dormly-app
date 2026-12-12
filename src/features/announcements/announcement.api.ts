import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AdminAnnouncement } from './announcement.types';

export async function getAdminAnnouncements(): Promise<AdminAnnouncement[]> {
    const response =
        await axiosClient.get<ApiResponse<AdminAnnouncement[]>>(
            '/api/announcements'
        );
    return apiResult(response.data);
}

export async function createAdminAnnouncement(input: {
    title: string;
    content: string;
    priority: string;
    author: string;
}): Promise<AdminAnnouncement> {
    const response = await axiosClient.post<ApiResponse<AdminAnnouncement>>(
        '/api/announcements',
        input
    );
    return apiResult(response.data);
}

export async function deleteAdminAnnouncement(id: string): Promise<void> {
    await axiosClient.delete(`/api/announcements/${id}`);
}
