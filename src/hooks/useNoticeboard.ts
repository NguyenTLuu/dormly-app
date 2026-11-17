import { getAdminAnnouncements } from '@/api/adminApi';
import { useAuth } from '@/auth/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';

export function useNoticeboard() {
    const { session } = useAuth();
    const focused = useIsFocused();
    const query = useQuery({
        queryKey: ['admin-announcements', session?.userId],
        queryFn: getAdminAnnouncements,
        enabled: Boolean(session?.userId) && focused,
        refetchInterval: focused ? 30000 : false,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (session?.userId) void refetch();
        }, [session?.userId, refetch])
    );
    return query;
}

export function useRefreshNoticeboard() {
    const client = useQueryClient();
    return () => {
        void client.invalidateQueries({ queryKey: ['admin-announcements'] });
        void client.invalidateQueries({ queryKey: ['admin-dashboard'] });
        void client.invalidateQueries({ queryKey: ['noticeboard'] });
        void client.invalidateQueries({
            predicate: (query) =>
                query.queryKey[0] === 'student-service' &&
                ['announcements', 'announcement'].includes(
                    String(query.queryKey[2])
                ),
        });
    };
}
