import { axiosClient } from './axiosClient';
import type { ApiResponse } from '@/types/api';
import type {
    BuildingNode,
    CurrentRoomAssignment,
    RoomHistoryAssignment,
} from '@/types/room';
import { isAxiosError } from 'axios';

export async function getMyCurrentStay(): Promise<CurrentRoomAssignment | null> {
    try {
        const { data } = await axiosClient.get<
            ApiResponse<CurrentRoomAssignment>
        >('/api/users/me/current-room');
        return data.result;
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
    }
}

export async function getMyStayHistory(): Promise<RoomHistoryAssignment[]> {
    const { data } = await axiosClient.get<
        ApiResponse<RoomHistoryAssignment[]>
    >('/api/users/me/room-history');
    return data.result;
}

export async function getStayLocations(): Promise<BuildingNode[]> {
    const { data } = await axiosClient.get<ApiResponse<BuildingNode[]>>(
        '/api/building-nodes'
    );
    return data.result;
}
