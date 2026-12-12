export interface CreateTransferRequest {
    reason: string;
}

export type TransferStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type TransferExecutionStatus = 'WAITING' | 'MOVED' | 'FAILED';

export interface TransferExecution {
    toRoomId?: string | null;
    executionStatus?: TransferExecutionStatus | null;
    failureCode?: string | null;
    failureReason?: string | null;
    executedAt?: string | null;
    resultingAssignmentId?: string | null;
}

export interface StudentTransfer extends TransferExecution {
    id: string;
    userId: string;
    fromRoomId?: string | null;
    reason: string;
    status: TransferStatus;
    createdAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
    reviewNote?: string | null;
}
