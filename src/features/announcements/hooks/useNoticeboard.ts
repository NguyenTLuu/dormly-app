import { matchesStudentService } from '@/features/account/account.keys';
import { announcementKeys } from '@/features/announcements/announcements.keys';
import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { getAdminAnnouncements } from '@/features/announcements/announcement.api';
import { useAuth } from '@/providers/AuthProvider';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';

export function useNoticeboard() {
    const { session } = useAuth();
    const focused = useIsFocused();
    const query = useQuery({
        queryKey: announcementKeys.operatorList(session?.userId),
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
        void client.invalidateQueries({ queryKey: announcementKeys.operatorLists });
        void client.invalidateQueries({ queryKey: dashboardKeys.adminRoot });
        void client.invalidateQueries({ queryKey: announcementKeys.operatorDetails });
        void client.invalidateQueries({
            predicate: (query) =>
                matchesStudentService(query.queryKey, announcementKeys.studentList) ||
                matchesStudentService(query.queryKey, announcementKeys.studentDetailRoot),
        });
    };
}
