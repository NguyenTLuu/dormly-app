import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import { getManagerTickets } from '@/features/tickets/manager-ticket.api';
import { getManagerTransfers } from '@/features/transfers/manager-transfer.api';
import { getRoomManagementData } from '@/features/rooms/room-management.api';
import type {
    AnalyticsOperations,
    AnalyticsOverview,
    AnalyticsResidents,
    OperationalInsights,
} from './operational-insights.types';

export async function getOperationalInsights(): Promise<OperationalInsights> {
    const [rooms, tickets, transfers] = await Promise.all([
        getRoomManagementData(),
        getManagerTickets(),
        getManagerTransfers(),
    ]);
    const [overview, residents, operations] = await Promise.allSettled([
        axiosClient.get<ApiResponse<AnalyticsOverview>>(
            '/api/analytics/overview'
        ),
        axiosClient.get<ApiResponse<AnalyticsResidents>>(
            '/api/analytics/residents'
        ),
        axiosClient.get<ApiResponse<AnalyticsOperations>>(
            '/api/analytics/operations'
        ),
    ]);
    return {
        rooms,
        tickets,
        transfers,
        overview:
            overview.status === 'fulfilled'
                ? apiResult(overview.value.data)
                : undefined,
        residents:
            residents.status === 'fulfilled'
                ? apiResult(residents.value.data)
                : undefined,
        operations:
            operations.status === 'fulfilled'
                ? apiResult(operations.value.data)
                : undefined,
    };
}
