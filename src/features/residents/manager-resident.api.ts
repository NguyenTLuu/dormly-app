import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import { getAdminUsers, toggleAdminUserStatus } from '@/features/users/admin-user.api';
import { getSystemRoles } from '@/features/users/system-administration.api';

import type { ApiResponse } from '@/services/api/api.types';
import type {
    ResidentDirectoryEntry,
    ResidentDocument,
    ResidentDocumentItem,
    ResidentDocumentStatus,
    ResidentUser,
} from '@/features/residents/manager-resident.types';

export interface ResidentAccountRole {
    id: string;
    name: string;
}

export interface CreateResidentAccountInput {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    roles: string[];
}

export function getResidentAccountRoles(): Promise<ResidentAccountRole[]> {
    return getSystemRoles();
}

export async function createResidentAccount(
    input: CreateResidentAccountInput
): Promise<ResidentUser> {
    const response = await axiosClient.post<ApiResponse<ResidentUser>>(
        '/api/users',
        input
    );
    return apiResult(response.data);
}

export async function updateResidentAccountRoles(
    id: string,
    roles: string[]
): Promise<ResidentUser> {
    // Role membership only: do not send profile/password/activation fields.
    const response = await axiosClient.put<ApiResponse<ResidentUser>>(
        `/api/users/${id}`,
        { roles }
    );
    return apiResult(response.data);
}

export function getAccountUsers(): Promise<ResidentUser[]> {
    return getAdminUsers();
}

export async function getResidentDirectory(): Promise<ResidentDirectoryEntry[]> {
    const response = await axiosClient.get<ApiResponse<ResidentDirectoryEntry[]>>(
        '/api/residents'
    );
    return apiResult(response.data);
}

// The directory is restricted to residents. Adapt that membership for
// existing screens that use the same account card and room data model.
export async function getResidentUsers() {
    return (await getResidentDirectory()).map((resident) => ({
        ...resident,
        roles: ['USER'],
    }));
}

export function toggleResidentAccount(id: string): Promise<ResidentUser> {
    return toggleAdminUserStatus(id);
}

export async function getResidentDocuments(): Promise<ResidentDocumentItem[]> {
    const [users, documents] = await Promise.all([
        getResidentDirectory(),
        axiosClient.get<ApiResponse<Record<string, ResidentDocument[]>>>(
            '/api/users/me/documents/grouped-by-user-id'
        ),
    ]);
    const userById = new Map(users.map((user) => [user.id, user]));

    return Object.entries(apiResult(documents.data)).flatMap(
        ([userId, userDocuments]) => {
            const user = userById.get(userId);

            return userDocuments.map((document) => ({
                ...document,
                userId,
                residentName: user?.fullName || 'Dorm resident',
                residentEmail: user?.email || 'No email available',
            }));
        }
    );
}

export async function updateResidentDocumentStatus(input: {
    id: string;
    status: ResidentDocumentStatus;
    rejectReason?: string;
}): Promise<ResidentDocument> {
    const response = await axiosClient.patch<ApiResponse<ResidentDocument>>(
        `/api/users/me/documents/${input.id}/status`,
        {
            status: input.status,
            rejectReason: input.rejectReason,
        }
    );
    return apiResult(response.data);
}
