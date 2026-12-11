export interface RoomAssignmentRecord {
    id: string;
    userId: string;
    roomNodeId: string;
    startDate: string;
    endDate?: string | null;
    residentName?: string;
    roomName?: string;
}

export interface ManagedAssignment extends RoomAssignmentRecord {
    assignedBy?: string | null;
    contractUrl?: string | null;
    notes?: string | null;
}

export interface AssignResidentInput {
    userId: string;
    roomNodeId?: string;
    startDate: string;
    endDate?: string;
    assignedBy?: string;
    contractUrl?: string;
    notes?: string;
}
