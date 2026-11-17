import { useQuery } from '@tanstack/react-query';

import { getStudentRoomOverview } from '../api/roomApi';
import { useAuth } from '../auth/AuthContext';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

export function useStudentRoomOverview() {
    const { session } = useAuth();

    const query = useQuery({
        queryKey: ['student-room-overview', session?.userId],
        queryFn: () => getStudentRoomOverview(session!.userId),
        enabled: Boolean(session?.userId),
        staleTime: 30_000,
    });
    const refetch = query.refetch;
    useFocusEffect(useCallback(() => { if (session?.userId) void refetch(); }, [session?.userId, refetch]));
    return query;
}
