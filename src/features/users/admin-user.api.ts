import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AdminUser } from '@/features/users/admin-user.types';

export async function getAdminUsers(): Promise<AdminUser[]> {
    const response =
        await axiosClient.get<ApiResponse<AdminUser[]>>('/api/users');
    return apiResult(response.data);
}

export async function toggleAdminUserStatus(id: string): Promise<AdminUser> {
    const response = await axiosClient.patch<ApiResponse<AdminUser>>(
        `/api/users/toggle/${id}`
    );
    return apiResult(response.data);
}

export async function deleteAdminUser(id: string): Promise<void> {
    await axiosClient.delete<ApiResponse<void>>(`/api/users/${id}`);
}
