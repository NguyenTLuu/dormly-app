import { getAdminTickets } from './operator-ticket.api';

export type ManagerTicketStatus =
    'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED' | 'CLOSED';

export interface ManagerTicket {
    id: string;
    code: string;
    title: string;
    category: string;
    status: ManagerTicketStatus;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    reporterName?: string | null;
    createdAt?: string | null;
}

export async function getManagerTickets(): Promise<ManagerTicket[]> {
    return getAdminTickets();
}
