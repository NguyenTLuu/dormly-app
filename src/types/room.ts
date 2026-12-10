export interface CurrentRoomAssignment {
    roomAssignmentId: string;
    roomNodeId: string;
    startDate: string;
    endDate?: string | null;
    assignedBy?: string | null;
    contractUrl?: string | null;
    notes?: string | null;
}

export type RoomHistoryAssignment = CurrentRoomAssignment;

export interface BuildingNode {
    id: string;
    parentId?: string | null;
    name: string;
    maxCapacity?: number | null;
}

export interface StudentRoomHistoryItem {
    id: string;
    roomName: string;
    floor: string;
    block: string;
    dateRange: string;
}

export interface StudentRoommate {
    fullName: string;
    avatar: string | null;
}

export interface StudentRoomOverview {
    hasCurrentRoom: boolean;
    roomName: string;
    floor: string;
    block: string;
    assignmentId?: string;
    capacity: number | null;
    history: StudentRoomHistoryItem[];
}
