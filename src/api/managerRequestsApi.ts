import { axiosClient } from './axiosClient';
import { getAdminTickets } from './adminApi';

import type { ApiResponse } from '@/types/api';
import type { TransferExecution, TransferStatus } from '@/types/transfer';

export type ManagerTicketStatus =
    'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED' | 'CLOSED';
export type ManagerTransferStatus = TransferStatus;

export interface ManagerTicket {
    id: string;
    code: string;
    title: string;
    category: string;
    status: ManagerTicketStatus;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    reporterName?: string | null;
    createdAt?: string | null;
}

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
    return response.data.result;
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
    return response.data.result;
}

export async function executeManagerTransfer(
    id: string,
    toRoomId?: string
): Promise<ManagerTransfer> {
    const response = await axiosClient.post<ApiResponse<ManagerTransfer>>(
        `/api/transfer-request/${id}/execute`,
        toRoomId ? { toRoomId } : undefined
    );
    return response.data.result;
}

export async function getManagerTickets(): Promise<ManagerTicket[]> {
    return getAdminTickets();
}

export async function getManagerTransfers(): Promise<ManagerTransfer[]> {
    const response = await axiosClient.get<ApiResponse<ManagerTransfer[]>>(
        '/api/transfer-request'
    );
    return response.data.result;
}
