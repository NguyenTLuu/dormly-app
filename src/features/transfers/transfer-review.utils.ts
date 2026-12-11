import type { TransferExecution, TransferStatus } from '@/features/transfers/transfer.types';

export function transferExecutionLabel(
    request: Pick<TransferExecution, 'executionStatus'> & {
        status: TransferStatus;
    }
): string | undefined {
    if (request.status !== 'APPROVED') return undefined;
    switch (request.executionStatus) {
        case 'MOVED':
            return 'Room transfer completed';
        case 'WAITING':
            return 'Waiting for room transfer';
        case 'FAILED':
            return 'Room transfer failed';
        default:
            return 'Room transfer not recorded';
    }
}
