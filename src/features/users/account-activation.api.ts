import type { ApiResponse } from '@/services/api/api.types';
import { apiResult } from '@/services/api/apiResult';
import type { ResidentAcademicProfile } from '@/features/residents/resident-profile.types';
import { getResidentDirectory, toggleResidentAccount } from '@/features/residents/manager-resident.api';
import { axiosClient } from '@/services/api/axiosClient';

export interface InactiveResidentAccount {
    id: string;
    name: string;
    email: string;
    studentId: string | null;
    major: string | null;
    createdAt: string | null;
}

export async function getInactiveResidentAccounts(): Promise<InactiveResidentAccount[]> {
    const [users, profilesResponse] = await Promise.all([
        getResidentDirectory(),
        axiosClient.get<ApiResponse<ResidentAcademicProfile[]>>(
            '/api/users/profile/student-profiles'
        ),
    ]);
    const profiles = new Map(
        apiResult(profilesResponse.data).map((profile) => [profile.id, profile])
    );

    return users
        .filter((user) => !user.isActive)
        .filter((user) => profiles.has(user.id))
        .map((user) => {
            const profile = profiles.get(user.id);
            return {
                id: user.id,
                name: user.fullName,
                email: user.email,
                studentId: profile?.studentCode ?? null,
                major: profile?.major ?? null,
                createdAt: user.createdAt ?? null,
            };
        })
        .sort((a, b) =>
            (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
        );
}

export async function activateResidentAccount(id: string): Promise<void> {
    // The backend only has a toggle endpoint, so check the latest state first.
    const user = (await getResidentDirectory()).find((item) => item.id === id);
    if (!user || user.isActive) {
        throw new Error('This account is no longer eligible for activation. Refresh the list.');
    }
    const updated = await toggleResidentAccount(id);
    if (!updated.isActive) {
        throw new Error('The account was not activated. Refresh the list.');
    }
}
