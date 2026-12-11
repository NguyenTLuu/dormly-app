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

export interface AdminInvoice extends PaymentEvidence {
    id: string;
    roomAssignmentId: string;
    roomName?: string | null;
    blockName?: string | null;
    studentName?: string | null;
    feeCategory: FeeCategory;
    amount: number;
    status: string;
    month: string;
    dueDate?: string | null;
    notes?: string | null;
    paidAt?: string | null;
    paymentQrCodeUrl?: string | null;
}

export type FeeCategory =
    'ROOM_RENT' | 'ELECTRICITY' | 'WATER' | 'SERVICE' | 'OTHER';
