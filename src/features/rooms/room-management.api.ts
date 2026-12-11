import { getResidentUsers } from '@/features/residents/manager-resident.api';
import { getBuildingNodes, getBuildingNodeTypes } from '@/features/buildings/building-node.api';
import { getRoomAssignments } from '@/features/room-assignments/room-assignment.api';
import type { RoomManagementData } from '@/features/rooms/room-management.types';

export async function getRoomManagementData(): Promise<RoomManagementData> {
    const [nodes, nodeTypes, users, assignments] = await Promise.all([
        getBuildingNodes(),
        getBuildingNodeTypes(),
        getResidentUsers(),
        getRoomAssignments(),
    ]);
    return {
        asOf: Date.now(),
        nodes,
        nodeTypes,
        users,
        assignments,
    };
}
