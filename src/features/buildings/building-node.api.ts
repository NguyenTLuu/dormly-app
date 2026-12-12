import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { ManagedNode, ManagedNodeType, SaveManagedNode } from './building-node.types';

export async function getBuildingNodes(): Promise<ManagedNode[]> {
    const { data } = await axiosClient.get<ApiResponse<ManagedNode[]>>(
        '/api/building-nodes'
    );
    return apiResult(data);
}

export async function getBuildingNodeTypes(): Promise<ManagedNodeType[]> {
    const { data } = await axiosClient.get<ApiResponse<ManagedNodeType[]>>(
        '/api/node-types'
    );
    return apiResult(data);
}

export async function saveManagedNode(
    input: SaveManagedNode,
    id?: string
): Promise<ManagedNode> {
    const response = id
        ? await axiosClient.put<ApiResponse<ManagedNode>>(
              `/api/building-nodes/${id}`,
              input
          )
        : await axiosClient.post<ApiResponse<ManagedNode>>(
              '/api/building-nodes',
              input
          );
    return apiResult(response.data);
}

export async function deleteManagedNode(id: string): Promise<void> {
    await axiosClient.delete(`/api/building-nodes/${id}`);
}
