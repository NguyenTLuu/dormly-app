export interface CreateTransferRequest {
    reason: string;
}

export interface StudentTransfer {
    id: string;
    userId: string;
    fromRoomId?: string | null;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
    reviewNote?: string | null;
}
