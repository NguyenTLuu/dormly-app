export type RoomGender = 'MALE' | 'FEMALE' | 'MIXED';

export interface ManagedNode {
    id: string;
    name: string;
    nodeTypeId: string;
    parentId?: string | null;
    description?: string | null;
    maxCapacity?: number | null;
    currentOccupancy?: number | null;
    genderPolicy?: RoomGender | null;
    status?: string | null;
}

export interface ManagedNodeType {
    id: string;
    name: string;
    level: number;
}

export interface SaveManagedNode {
    name: string;
    nodeTypeId: string;
    parentId: string | null;
    description: string;
    maxCapacity: number | null;
    genderPolicy: RoomGender | null;
    status: string;
}
