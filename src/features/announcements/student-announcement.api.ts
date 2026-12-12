import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { StudentAnnouncement } from '@/features/announcements/student-announcement.types';

export async function getPublicAnnouncements(): Promise<StudentAnnouncement[]> {
    const { data } =
        await axiosClient.get<ApiResponse<StudentAnnouncement[]>>(
            '/api/announcements'
        );
    return apiResult(data);
}

export async function getPublicAnnouncement(
    id: string
): Promise<StudentAnnouncement> {
    const { data } = await axiosClient.get<ApiResponse<StudentAnnouncement>>(
        `/api/announcements/${encodeURIComponent(id)}`
    );
    return apiResult(data);
}
