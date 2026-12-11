import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { notificationKeys } from '@/features/notifications/notifications.keys';
import { reportKeys } from '@/features/reports/reports.keys';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { getMyTickets } from '@/features/tickets/ticket.api';
import { useAuth } from '@/providers/AuthProvider';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';

export function useMyTickets() {
    const { session } = useAuth();
    const focused = useIsFocused();
    const query = useQuery({
        queryKey: ticketKeys.studentList(session?.userId),
        queryFn: getMyTickets,
        enabled: Boolean(session?.userId) && focused,
        refetchInterval: focused ? 30000 : false,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            void refetch();
        }, [refetch])
    );
    return query;
}

export function useRefreshTicketQueries() {
    const client = useQueryClient();
    return () => {
        void client.invalidateQueries({ queryKey: ticketKeys.studentLists });
        void client.invalidateQueries({ queryKey: ticketKeys.studentDetails });
        void client.invalidateQueries({ queryKey: ticketKeys.adminLists });
        void client.invalidateQueries({ queryKey: ticketKeys.adminDetails });
        void client.invalidateQueries({ queryKey: ticketKeys.managerLists });
        void client.invalidateQueries({ queryKey: ticketKeys.historyRoot });
        void client.invalidateQueries({ queryKey: ticketKeys.reopensRoot });
        void client.invalidateQueries({ queryKey: dashboardKeys.adminRoot });
        void client.invalidateQueries({ queryKey: reportKeys.operationalRoot });
        void client.invalidateQueries({ queryKey: ticketKeys.metricsRoot });
        void client.invalidateQueries({ queryKey: ticketKeys.metricRecordsRoot });
        void client.invalidateQueries({ queryKey: notificationKeys.personalHistoryRoot });
    };
}
