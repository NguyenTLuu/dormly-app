import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { TransferExecution, TransferStatus } from './transfer.types';

export type ManagerTransferStatus = TransferStatus;

export interface ManagerTransfer extends TransferExecution {
    id: string;
    userId?: string | null;
    fromRoomId?: string | null;
    reason: string;
    status: ManagerTransferStatus;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
    reviewNote?: string | null;
    createdAt?: string | null;
}

export async function getManagerTransfer(id: string): Promise<ManagerTransfer> {
    const response = await axiosClient.get<ApiResponse<ManagerTransfer>>(
        `/api/transfer-request/${id}`
    );
    return apiResult(response.data);
}

export async function reviewManagerTransfer(
    id: string,
    status: 'APPROVED' | 'REJECTED',
    reviewNote: string,
    toRoomId?: string
): Promise<ManagerTransfer> {
    const response = await axiosClient.patch<ApiResponse<ManagerTransfer>>(
        `/api/transfer-request/${id}/status`,
        {
            status,
            reviewNote: reviewNote || null,
            ...(status === 'APPROVED' && toRoomId ? { toRoomId } : {}),
        }
    );
    return apiResult(response.data);
}

export async function executeManagerTransfer(
    id: string,
    toRoomId?: string
): Promise<ManagerTransfer> {
    const response = await axiosClient.post<ApiResponse<ManagerTransfer>>(
        `/api/transfer-request/${id}/execute`,
        toRoomId ? { toRoomId } : undefined
    );
    return apiResult(response.data);
}

export async function getManagerTransfers(): Promise<ManagerTransfer[]> {
    const response = await axiosClient.get<ApiResponse<ManagerTransfer[]>>(
        '/api/transfer-request'
    );
    return apiResult(response.data);
}
