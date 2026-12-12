import type { TicketWorkflowState } from '@/features/tickets/ticket-workflow.types';
export type TicketCategory =
    'MAINTENANCE' | 'FACILITY' | 'ROOMMATE' | 'SECURITY' | 'BILLING' | 'OTHER';

export interface TicketAttachment {
    id: string;
    name: string;
    size?: number;
    mimeType?: string | null;
    uri: string;
}

export interface CreateTicketRequest {
    category: TicketCategory;
    title: string;
    description: string;
    buildingNodeId?: string;
    files: TicketAttachment[];
}

export type TicketStatus =
    'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED' | 'CLOSED';

export interface StudentTicketSummary extends TicketWorkflowState {
    id: string;
    code: string;
    category: TicketCategory;
    title: string;
    status: TicketStatus;
    priority: string;
    reporterId: string;
    reporterName: string;
    dueDate?: string | null;
    createdAt?: string | null;
    assignees: { id: string; fullName: string }[];
}

export interface SavedTicketAttachment {
    id: string;
    originalFilename: string;
    contentType?: string | null;
    sizeBytes: number;
    url?: string | null;
    uploadedById?: string | null;
    createdAt?: string | null;
}

export interface StudentTicketComment {
    id: string;
    authorId: string;
    authorName: string;
    body: string;
    internal: boolean;
    createdAt?: string | null;
    attachments: SavedTicketAttachment[];
}

export interface TicketDetail extends StudentTicketSummary {
    description: string;
    buildingNodeId?: string | null;
    buildingNodeName?: string | null;
    resolutionNote?: string | null;
    resolvedAt?: string | null;
    closedAt?: string | null;
    attachments: SavedTicketAttachment[];
    comments: StudentTicketComment[];
}
