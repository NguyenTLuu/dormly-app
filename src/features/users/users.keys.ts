import type { QueryScope } from '@/providers/queryScope';

export const userKeys = {
    adminRegistryRoot: ['admin-users'] as const,
    adminRegistry: (scope: QueryScope) =>
        [...userKeys.adminRegistryRoot, scope] as const,
    activationsRoot: ['inactive-resident-accounts'] as const,
    activations: (scope: QueryScope) =>
        [...userKeys.activationsRoot, scope] as const,
    systemAdministrationRoot: ['system-administration'] as const,
    systemAdministration: (scope: QueryScope) =>
        [...userKeys.systemAdministrationRoot, scope] as const,
    auditFilters: (scope: QueryScope) =>
        ['audit-log-filter-options', scope] as const,
    auditPage: (action: string, entity: string, page: number, pageSize: number, scope: QueryScope) =>
        ['audit-logs', 'page', action, entity, page, pageSize, scope] as const,
};
