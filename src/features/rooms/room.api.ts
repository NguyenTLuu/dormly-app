import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import {
    getMyCurrentStay,
    getMyStayHistory,
    getStayLocations,
} from '@/features/room-assignments/student-stay.api';

import type { ApiResponse } from '@/services/api/api.types';
import type {
    BuildingNode,
    CurrentRoomAssignment,
    StudentRoommate,
    StudentRoomOverview,
} from '@/features/rooms/room.types';

export async function getStudentRoomOverview(): Promise<StudentRoomOverview> {
    const [reportedCurrent, history, nodes] = await Promise.all([
        getMyCurrentStay(),
        getMyStayHistory(),
        getStayLocations(),
    ]);
    const now = Date.now();
    // The backend current-room lookup can include reservations that start later.
    // Use the personal history if it contains a stay already in progress.
    const currentRoom =
        reportedCurrent && isCurrentStay(reportedCurrent, now)
            ? reportedCurrent
            : history.find((stay) => isCurrentStay(stay, now));
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const roomDetails = currentRoom
        ? getRoomDetails(currentRoom.roomNodeId, nodeById)
        : { roomName: 'No room assigned', floor: '-', block: '-' };

    return {
        ...roomDetails,
        hasCurrentRoom: Boolean(currentRoom),
        assignmentId: currentRoom?.roomAssignmentId,
        capacity: currentRoom
            ? nodeById.get(currentRoom.roomNodeId)?.maxCapacity ?? null
            : null,
        history: history.map((assignment) => ({
            id: assignment.roomAssignmentId,
            ...getRoomDetails(assignment.roomNodeId, nodeById),
            dateRange: formatDateRange(assignment.startDate, assignment.endDate),
        })),
    };
}

export async function getMyRoommates(): Promise<StudentRoommate[]> {
    const { data } = await axiosClient.get<ApiResponse<StudentRoommate[]>>(
        '/api/users/me/roommates'
    );
    return apiResult(data);
}

function isCurrentStay(stay: CurrentRoomAssignment, now: number) {
    return (
        Date.parse(stay.startDate) <= now &&
        (!stay.endDate || Date.parse(stay.endDate) > now)
    );
}

function getRoomDetails(
    roomNodeId: string,
    nodeById: Map<string, BuildingNode>
) {
    const room = nodeById.get(roomNodeId);
    const ancestors = getAncestors(room, nodeById);
    const floorName = ancestors.find((node) =>
        /^floor\b/i.test(node.name)
    )?.name;
    const buildingName = ancestors.find((node) =>
        /^(building|block)\b/i.test(node.name)
    )?.name;

    return {
        roomName: room?.name || 'Unknown room',
        floor: toDisplayValue(floorName, 'Floor'),
        block: buildingName?.replace(/^(Building|Block)\s+/i, '') || '-',
    };
}

function getAncestors(
    node: BuildingNode | undefined,
    nodeById: Map<string, BuildingNode>
) {
    const ancestors: BuildingNode[] = [];
    const visited = new Set<string>();
    let parentId = node?.parentId;

    while (parentId && !visited.has(parentId)) {
        visited.add(parentId);
        const parent = nodeById.get(parentId);
        if (!parent) break;
        ancestors.push(parent);
        parentId = parent.parentId;
    }

    return ancestors;
}

function toDisplayValue(value: string | undefined, prefix: string) {
    if (!value) return '-';
    return value.replace(new RegExp(`^${prefix}\\s*`, 'i'), '') || value;
}

function formatDateRange(startDate: string, endDate?: string | null) {
    const formatter = new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
    });
    const start = formatter.format(new Date(startDate));

    return endDate
        ? `${start} – ${formatter.format(new Date(endDate))}`
        : `Since ${start}`;
}
