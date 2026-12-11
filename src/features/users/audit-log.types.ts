export interface AuditLogEntry {
    id: string;
    userId?: string | null;
    userEmail?: string | null;
    userFullName?: string | null;
    action: string;
    entityType?: string | null;
    entityId?: string | null;
    createdAt: string;
}

export interface AuditLogPage {
    content: AuditLogEntry[];
    number: number;
    totalPages: number;
    totalElements: number;
    last: boolean;
}
