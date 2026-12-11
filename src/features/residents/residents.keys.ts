import type { QueryScope } from '@/providers/queryScope';

export const residentKeys = {
    directoryRoot: ['manager-resident-users'] as const,
    directory: (isAdmin: boolean, userId: string | undefined) =>
        [...residentKeys.directoryRoot, isAdmin, userId] as const,
    documentsRoot: ['manager-resident-documents'] as const,
    documents: (scope: QueryScope) =>
        [...residentKeys.documentsRoot, scope] as const,
    accountRoles: (scope: QueryScope) =>
        ['resident-account-roles', scope] as const,
    profiles: ['resident-profile'] as const,
    profileResource: (id: string) =>
        [...residentKeys.profiles, id] as const,
    profile: (id: string, scope: QueryScope) =>
        [...residentKeys.profiles, id, scope] as const,
};
