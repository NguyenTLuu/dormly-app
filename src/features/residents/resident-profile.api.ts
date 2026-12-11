import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AdminUser } from '@/features/users/admin-user.types';
import type { ResidentDocument } from '@/features/residents/manager-resident.types';
import type {
    ResidentAcademicProfile,
    ResidentContactInput,
    ResidentProfileData,
} from '@/features/residents/resident-profile.types';

export async function getResidentProfileData(
    userId: string
): Promise<ResidentProfileData> {
    // The single-profile endpoint resolves the authenticated user. In this DTO,
    // profile.id is the resident user ID, so staff can select from the list.
    const [profiles, documents] = await Promise.all([
        axiosClient.get<ApiResponse<ResidentAcademicProfile[]>>(
            '/api/users/profile/student-profiles'
        ),
        axiosClient.get<ApiResponse<ResidentDocument[]>>(
            `/api/users/me/documents/user/${userId}`
        ),
    ]);
    return {
        academic:
            apiResult(profiles.data).find((item) => item.id === userId) ?? null,
        documents: apiResult(documents.data),
    };
}

export async function updateResidentContact(
    userId: string,
    input: ResidentContactInput
): Promise<AdminUser> {
    const response = await axiosClient.put<ApiResponse<AdminUser>>(
        `/api/users/${userId}`,
        input
    );
    return apiResult(response.data);
}
