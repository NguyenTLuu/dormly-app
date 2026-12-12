import type { ApiResponse } from '@/services/api/api.types';
import { apiResult } from '@/services/api/apiResult';
import type { AdminUser } from '@/features/users/admin-user.types';
import { axiosClient } from '@/services/api/axiosClient';

export interface StaffProfileUpdate {
    fullName: string;
    phoneNumber?: string;
    dateOfBirth?: string;
}

export async function getStaffProfile(userId: string): Promise<AdminUser> {
    const response = await axiosClient.get<ApiResponse<AdminUser>>(
        `/api/users/${userId}`
    );
    return apiResult(response.data);
}

export async function updateStaffProfile(
    userId: string,
    input: StaffProfileUpdate
): Promise<AdminUser> {
    const response = await axiosClient.put<ApiResponse<AdminUser>>(
        `/api/users/${userId}`,
        input
    );
    return apiResult(response.data);
}
