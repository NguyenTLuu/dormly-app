import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AssignResidentInput, ManagedAssignment } from './room-assignment.types';

// Allow the backend's 15-second allocation lock to return its 409 response.
const allocationTimeout = 25_000;

export async function getRoomAssignments(): Promise<ManagedAssignment[]> {
    const { data } = await axiosClient.get<ApiResponse<ManagedAssignment[]>>(
        '/api/room-assignments'
    );
    return apiResult(data);
}

export async function assignResident(
    input: AssignResidentInput,
    automatic: boolean
): Promise<ManagedAssignment> {
    if (automatic) {
        const { userId, startDate, endDate, assignedBy, contractUrl, notes } =
            input;
        const params = {
            userId,
            startDate,
            endDate,
            assignedBy,
            contractUrl,
            notes,
        };
        const response = await axiosClient.post<ApiResponse<ManagedAssignment>>(
            '/api/room-assignments/assign-auto',
            null,
            { params, timeout: allocationTimeout }
        );
        return apiResult(response.data);
    }
    const response = await axiosClient.post<ApiResponse<ManagedAssignment>>(
        '/api/room-assignments/assign-manual',
        input,
        { timeout: allocationTimeout }
    );
    return apiResult(response.data);
}

export async function moveOutResident(userId: string): Promise<void> {
    await axiosClient.post('/api/room-assignments/move-out', null, {
        params: { userId },
        timeout: allocationTimeout,
    });
}
