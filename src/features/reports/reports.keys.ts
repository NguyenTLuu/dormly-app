import type { QueryScope } from '@/providers/queryScope';

export const reportKeys = {
    operationalRoot: ['operational-insights'] as const,
    operational: (scope: QueryScope) =>
        [...reportKeys.operationalRoot, scope] as const,
};
