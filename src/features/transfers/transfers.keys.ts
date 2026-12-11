import type { QueryScope } from '@/providers/queryScope';

export const transferKeys = {
    managerLists: ['manager-transfers'] as const,
    managerList: (scope: QueryScope) =>
        [...transferKeys.managerLists, scope] as const,
    managerDetailResource: (id: string) =>
        ['manager-transfer', id] as const,
    managerDetail: (id: string, scope: QueryScope) =>
        ['manager-transfer', id, scope] as const,
    studentList: ['transfers'] as const,
    studentDetailRoot: ['transfer'] as const,
    studentDetail: (id: string) =>
        [...transferKeys.studentDetailRoot, id] as const,
};
