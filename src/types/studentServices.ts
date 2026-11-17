import type { PaymentEvidence } from './ticketWorkflow';
export interface StudentInvoice extends PaymentEvidence {
    id: string;
    roomAssignmentId: string;
    studentId: string;
    studentName?: string | null;
    roomId?: string | null;
    roomName?: string | null;
    blockName?: string | null;
    feeCategory: string;
    amount: number;
    status: string;
    month: string;
    dueDate?: string | null;
    paidAt?: string | null;
    notes?: string | null;
}

export interface StudentAnnouncement {
    id: string;
    title: string;
    content: string;
    priority: string;
    author?: string | null;
    createdAt?: string | null;
}
