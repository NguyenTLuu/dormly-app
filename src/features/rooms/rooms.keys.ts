import type { QueryScope } from '@/providers/queryScope';

export const roomKeys = {
    managementRoot: ['room-management'] as const,
    management: (scope: QueryScope) =>
        [...roomKeys.managementRoot, scope] as const,
    adminAssignmentsRoot: ['admin-room-assignments'] as const,
    analyticsRoot: ['room-analytics'] as const,
};
