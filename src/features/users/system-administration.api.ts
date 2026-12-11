import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';

export type SystemResourceKind = 'roles' | 'permissions';

export interface SystemAdministrationRecord {
    id: string;
    [key: string]: unknown;
}

interface SystemRoleRecord extends SystemAdministrationRecord {
    name: string;
}

export async function getSystemRoles(): Promise<SystemRoleRecord[]> {
    const { data } = await axiosClient.get<ApiResponse<SystemRoleRecord[]>>(
        '/api/roles'
    );
    return apiResult(data);
}

async function getSystemPermissions(): Promise<SystemAdministrationRecord[]> {
    const { data } = await axiosClient.get<ApiResponse<SystemAdministrationRecord[]>>(
        '/api/permissions'
    );
    return apiResult(data);
}

export async function getSystemAdministration(): Promise<
    Record<SystemResourceKind, SystemAdministrationRecord[]>
> {
    const [roles, permissions] = await Promise.all([
        getSystemRoles(),
        getSystemPermissions(),
    ]);
    return { roles, permissions };
}

export async function createSystemRecord(
    kind: SystemResourceKind,
    payload: Record<string, unknown>
) {
    await axiosClient.post('/api/' + kind, payload);
}

export async function updateSystemRecord(
    kind: SystemResourceKind,
    id: string,
    payload: Record<string, unknown>
) {
    await axiosClient.put('/api/' + kind + '/' + id, payload);
}

export async function deleteSystemRecord(kind: SystemResourceKind, id: string) {
    await axiosClient.delete('/api/' + kind + '/' + id);
}
