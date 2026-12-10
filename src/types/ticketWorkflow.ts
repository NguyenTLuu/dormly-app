import type { LinkedIncident } from './incident';

export type TicketAction =
    | 'VIEW'
    | 'COMMENT'
    | 'CLAIM'
    | 'ASSIGN'
    | 'START'
    | 'RESOLVE'
    | 'REJECT'
    | 'CONFIRM'
    | 'REQUEST_REWORK'
    | 'ADMIN_CLOSE'
    | 'REQUEST_REOPEN'
    | 'REVIEW_REOPEN'
    | 'UPDATE_PRIORITY'
    | 'UPDATE_DEADLINES';
export interface TicketReopenRequest {
    id: string;
    ticketId: string;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    requesterName?: string | null;
    requestedAt?: string | null;
    reviewerName?: string | null;
    reviewedAt?: string | null;
    decisionReason?: string | null;
}
export interface TicketWorkflowState {
    version?: number;
    linkedIncident?: LinkedIncident | null;
    allowedActions?: TicketAction[];
    phase3EnabledAt?: string | null;
    cycleNo?: number | null;
    responseDueAt?: string | null;
    resolutionDueAt?: string | null;
    confirmationDueAt?: string | null;
    confirmationRemindedAt?: string | null;
    closeReason?: string | null;
    reopenEligibleUntil?: string | null;
    pendingReopenRequest?: boolean;
    needsReassignment?: boolean;
    reopenRequest?: TicketReopenRequest | null;
    replayed?: boolean;
}
export interface TicketHistoryEntry {
    id: string;
    sequence: number;
    type: string;
    actorName?: string | null;
    occurredAt?: string | null;
    note?: string | null;
    fromStatus?: string | null;
    toStatus?: string | null;
    visibility?: string;
}
export interface PaymentEvidence {
    paymentMethod?: 'BANK_TRANSFER' | 'CASH' | null;
    paymentReference?: string | null;
    paymentNote?: string | null;
    confirmedByName?: string | null;
}
export interface PaymentConfirmation {
    method: 'BANK_TRANSFER' | 'CASH';
    reference: string;
    note: string;
}
