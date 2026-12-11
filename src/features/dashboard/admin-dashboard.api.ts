import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import { getAdminUsers } from '@/features/users/admin-user.api';
import { getAdminAnnouncements } from '@/features/announcements/announcement.api';
import { getAdminInvoices } from '@/features/invoices/invoice.api';
import type { AdminTicket, PageResponse } from '@/features/tickets/operator-ticket.types';
import type { AdminDashboardData } from './admin-dashboard.types';

export async function getAdminDashboard(): Promise<AdminDashboardData> {
    const [users, invoices, announcements, openTickets, inProgressTickets] =
        await Promise.all([
            getAdminUsers(),
            getAdminInvoices(),
            getAdminAnnouncements(),
            axiosClient.get<ApiResponse<PageResponse<AdminTicket>>>(
                '/api/tickets',
                {
                    params: { status: 'OPEN', page: 0, size: 1 },
                }
            ),
            axiosClient.get<ApiResponse<PageResponse<AdminTicket>>>(
                '/api/tickets',
                {
                    params: { status: 'IN_PROGRESS', page: 0, size: 1 },
                }
            ),
        ]);

    return {
        users: users.length,
        activeUsers: users.filter((user) => user.isActive).length,
        openTickets:
            apiResult(openTickets.data).totalElements +
            apiResult(inProgressTickets.data).totalElements,
        invoices: invoices.length,
        unpaidInvoices: invoices.filter((invoice) => invoice.status !== 'PAID')
            .length,
        announcements: announcements.length,
    };
}
