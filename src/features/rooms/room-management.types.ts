import type {
    ManagedNode,
    ManagedNodeType,
} from '@/features/buildings/building-node.types';
import type { ManagedAssignment } from '@/features/room-assignments/room-assignment.types';
import type { AdminUser } from '@/features/users/admin-user.types';

export type {
    ManagedNode,
    ManagedNodeType,
    RoomGender,
    SaveManagedNode,
} from '@/features/buildings/building-node.types';
export type {
    AssignResidentInput,
    ManagedAssignment,
} from '@/features/room-assignments/room-assignment.types';

export interface RoomManagementData {
    asOf: number;
    nodes: ManagedNode[];
    nodeTypes: ManagedNodeType[];
    users: AdminUser[];
    assignments: ManagedAssignment[];
}
