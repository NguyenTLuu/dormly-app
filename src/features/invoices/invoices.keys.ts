import type { QueryScope } from '@/providers/queryScope';

export const invoiceKeys = {
    adminLists: ['admin-invoices'] as const,
    adminList: (scope: QueryScope) =>
        [...invoiceKeys.adminLists, scope] as const,
    adminDetail: (id: string, scope: QueryScope) =>
        ['admin-invoice', id, scope] as const,
    assignmentOptionsRoot: ['invoice-assignment-options'] as const,
    assignmentOptions: (scope: QueryScope) =>
        [...invoiceKeys.assignmentOptionsRoot, scope] as const,
    studentList: ['invoices'] as const,
    studentDetail: (id: string) =>
        ['invoice', id] as const,
};
