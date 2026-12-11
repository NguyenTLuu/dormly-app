import type { QueryScope } from '@/providers/queryScope';

export const dashboardKeys = {
    adminRoot: ['admin-dashboard'] as const,
    admin: (scope: QueryScope) =>
        [...dashboardKeys.adminRoot, scope] as const,
};
