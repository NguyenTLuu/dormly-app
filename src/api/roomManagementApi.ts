import { axiosClient } from './axiosClient';
import type { ApiResponse } from '@/types/api';
import { getResidentUsers } from './managerResidentApi';
import type {
    AssignResidentInput,
    ManagedAssignment,
    ManagedNode,
    ManagedNodeType,
    RoomManagementData,
    SaveManagedNode,
} from '@/types/roomManagement';

// Allow the backend's 15-second allocation lock to return its 409 response.
const allocationTimeout = 25_000;

export async function getRoomManagementData(): Promise<RoomManagementData> {
    const [nodes, nodeTypes, users, assignments] = await Promise.all([
        axiosClient.get<ApiResponse<ManagedNode[]>>('/api/building-nodes'),
        axiosClient.get<ApiResponse<ManagedNodeType[]>>('/api/node-types'),
        getResidentUsers(),
        axiosClient.get<ApiResponse<ManagedAssignment[]>>(
            '/api/room-assignments'
        ),
    ]);
    return {
        asOf: Date.now(),
        nodes: nodes.data.result,
        nodeTypes: nodeTypes.data.result,
        users,
        assignments: assignments.data.result,
    };
}

export async function saveManagedNode(
    input: SaveManagedNode,
    id?: string
): Promise<ManagedNode> {
    const response = id
        ? await axiosClient.put<ApiResponse<ManagedNode>>(
              `/api/building-nodes/${id}`,
              input
          )
        : await axiosClient.post<ApiResponse<ManagedNode>>(
              '/api/building-nodes',
              input
          );
    return response.data.result;
}

export async function deleteManagedNode(id: string): Promise<void> {
    await axiosClient.delete(`/api/building-nodes/${id}`);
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
        return response.data.result;
    }
    const response = await axiosClient.post<ApiResponse<ManagedAssignment>>(
        '/api/room-assignments/assign-manual',
        input,
        { timeout: allocationTimeout }
    );
    return response.data.result;
}

export async function moveOutResident(userId: string): Promise<void> {
    await axiosClient.post('/api/room-assignments/move-out', null, {
        params: { userId },
        timeout: allocationTimeout,
    });
}
