import type { ManagerTicket } from '@/features/tickets/manager-ticket.api';
import type { ManagerTransfer } from '@/features/transfers/manager-transfer.api';
import type { RoomManagementData } from '@/features/rooms/room-management.types';

export interface AnalyticsOverview {
    kpis?: { label: string; value: number | string | null; change: number | null; trend: string | null }[];
    totalStudents: number;
    activeTickets: number;
    ticketVolume: { month: string; created: number; resolved: number }[];
}

export interface AnalyticsResidents {
    byBlock: { block: string; students: number }[];
    registrationTrends: { month: string; count: number }[];
}

export interface AnalyticsOperations {
    statusDistribution: { name: string; value: number }[];
    resolutionTrends: { month: string; created: number; resolved: number; days?: number | null }[];
}

export interface OperationalInsights {
    rooms: RoomManagementData;
    tickets: ManagerTicket[];
    transfers: ManagerTransfer[];
    overview?: AnalyticsOverview;
    residents?: AnalyticsResidents;
    operations?: AnalyticsOperations;
}
