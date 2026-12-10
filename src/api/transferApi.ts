import { axiosClient } from './axiosClient';

import type { ApiResponse } from '../types/api';
import type { CreateTransferRequest, StudentTransfer } from '../types/transfer';

export async function createTransferRequestApi(
    request: CreateTransferRequest
): Promise<void> {
    await axiosClient.post<ApiResponse<void>>('/api/transfer-request', request);
}

export async function getMyTransfers(
    userId: string
): Promise<StudentTransfer[]> {
    if (!userId) throw new Error('Sign in to view transfer requests.');
    // Backend scopes this collection to the signed-in student. Keep the ownership check before caching.
    const { data } = await axiosClient.get<ApiResponse<StudentTransfer[]>>(
        '/api/transfer-request'
    );
    return data.result
        .filter((item) => item.userId === userId)
        .sort(
            (a, b) =>
                (Date.parse(b.createdAt ?? '') || 0) -
                (Date.parse(a.createdAt ?? '') || 0)
        );
}

export async function getMyTransfer(
    id: string,
    userId: string
): Promise<StudentTransfer | null> {
    return (
        (await getMyTransfers(userId)).find((item) => item.id === id) ?? null
    );
}
