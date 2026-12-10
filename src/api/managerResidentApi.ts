import { axiosClient } from './axiosClient';

import type { ApiResponse } from '@/types/api';
import type {
    ResidentDirectoryEntry,
    ResidentDocument,
    ResidentDocumentItem,
    ResidentDocumentStatus,
    ResidentUser,
} from '@/types/managerResident';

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

export async function getResidentAccountRoles(): Promise<
    ResidentAccountRole[]
> {
    const response =
        await axiosClient.get<ApiResponse<ResidentAccountRole[]>>('/api/roles');
    return response.data.result;
}

export async function createResidentAccount(
    input: CreateResidentAccountInput
): Promise<ResidentUser> {
    const response = await axiosClient.post<ApiResponse<ResidentUser>>(
        '/api/users',
        input
    );
    return response.data.result;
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
    return response.data.result;
}

export async function getAccountUsers(): Promise<ResidentUser[]> {
    const response =
        await axiosClient.get<ApiResponse<ResidentUser[]>>('/api/users');
    return response.data.result;
}

export async function getResidentDirectory(): Promise<ResidentDirectoryEntry[]> {
    const response = await axiosClient.get<ApiResponse<ResidentDirectoryEntry[]>>(
        '/api/residents'
    );
    return response.data.result;
}

// The directory is restricted to residents. Adapt that membership for
// existing screens that use the same account card and room data model.
export async function getResidentUsers() {
    return (await getResidentDirectory()).map((resident) => ({
        ...resident,
        roles: ['USER'],
    }));
}

export async function toggleResidentAccount(id: string): Promise<ResidentUser> {
    const response = await axiosClient.patch<ApiResponse<ResidentUser>>(
        `/api/users/toggle/${id}`
    );
    return response.data.result;
}

export async function getResidentDocuments(): Promise<ResidentDocumentItem[]> {
    const [users, documents] = await Promise.all([
        getResidentDirectory(),
        axiosClient.get<ApiResponse<Record<string, ResidentDocument[]>>>(
            '/api/users/me/documents/grouped-by-user-id'
        ),
    ]);
    const userById = new Map(users.map((user) => [user.id, user]));

    return Object.entries(documents.data.result).flatMap(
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
    return response.data.result;
}
