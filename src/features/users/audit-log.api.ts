import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AuditLogPage } from '@/features/users/audit-log.types';

export async function getAuditLogPage(
    page: number,
    action?: string,
    entityType?: string,
    size = 20
): Promise<AuditLogPage> {
    const response = await axiosClient.get<ApiResponse<AuditLogPage>>(
        '/api/audit-logs',
        {
            params: {
                page,
                size,
                ...(action ? { action } : {}),
                ...(entityType ? { entityType } : {}),
            },
        }
    );
    return apiResult(response.data);
}

export async function getAuditLogFilterOptions(): Promise<{
    actions: string[];
    entityTypes: string[];
}> {
    const actions = new Set<string>();
    const entityTypes = new Set<string>();
    const collect = (page: AuditLogPage) => {
        for (const entry of page.content) {
            if (entry.action) actions.add(entry.action);
            if (entry.entityType) entityTypes.add(entry.entityType);
        }
    };

    // The backend has no distinct-values endpoint. Read its unfiltered pages
    // so the selects include codes outside the currently visible log page.
    const first = await getAuditLogPage(0, undefined, undefined, 100);
    collect(first);
    for (let start = 1; start < first.totalPages; start += 4) {
        const indices = Array.from(
            { length: Math.min(4, first.totalPages - start) },
            (_, index) => start + index
        );
        const pages = await Promise.all(
            indices.map((page) =>
                getAuditLogPage(page, undefined, undefined, 100)
            )
        );
        pages.forEach(collect);
    }

    return {
        actions: [...actions].sort(),
        entityTypes: [...entityTypes].sort(),
    };
}
