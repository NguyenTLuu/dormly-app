import { getMyTickets } from '@/api/ticketApi';
import { useAuth } from '@/auth/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';

export function useMyTickets() {
    const { session } = useAuth();
    const focused = useIsFocused();
    const query = useQuery({
        queryKey: ['student-tickets', session?.userId],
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
        void client.invalidateQueries({ queryKey: ['student-tickets'] });
        void client.invalidateQueries({ queryKey: ['student-ticket'] });
        void client.invalidateQueries({ queryKey: ['admin-tickets'] });
        void client.invalidateQueries({ queryKey: ['admin-ticket'] });
        void client.invalidateQueries({ queryKey: ['manager-tickets'] });
        void client.invalidateQueries({ queryKey: ['ticket-history'] });
        void client.invalidateQueries({ queryKey: ['ticket-reopens'] });
        void client.invalidateQueries({ queryKey: ['admin-dashboard'] });
        void client.invalidateQueries({ queryKey: ['operational-insights'] });
        void client.invalidateQueries({ queryKey: ['ticket-metrics'] });
        void client.invalidateQueries({ queryKey: ['ticket-metric-records'] });
        void client.invalidateQueries({ queryKey: ['personal-notifications'] });
    };
}
