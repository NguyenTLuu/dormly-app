import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import { getBuildingNodes } from '@/features/buildings/building-node.api';
import type { ApiResponse } from '@/services/api/api.types';
import type {
    BuildingNode,
    CurrentRoomAssignment,
    RoomHistoryAssignment,
} from '@/features/rooms/room.types';
import { isAxiosError } from 'axios';

export async function getMyCurrentStay(): Promise<CurrentRoomAssignment | null> {
    try {
        const { data } = await axiosClient.get<
            ApiResponse<CurrentRoomAssignment>
        >('/api/users/me/current-room');
        return apiResult(data);
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
    }
}

export async function getMyStayHistory(): Promise<RoomHistoryAssignment[]> {
    const { data } = await axiosClient.get<
        ApiResponse<RoomHistoryAssignment[]>
    >('/api/users/me/room-history');
    return apiResult(data);
}

export function getStayLocations(): Promise<BuildingNode[]> {
    return getBuildingNodes();
}
