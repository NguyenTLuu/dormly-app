import { useQuery } from '@tanstack/react-query';

import { getMyRoommates, getStudentRoomOverview } from '../api/roomApi';
import { useAuth } from '../auth/AuthContext';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

export function useStudentRoomOverview() {
    const { session } = useAuth();

    const query = useQuery({
        queryKey: ['student-room-overview', session?.userId],
        queryFn: getStudentRoomOverview,
        enabled: Boolean(session?.userId),
        staleTime: 30_000,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (session?.userId) void refetch();
        }, [session?.userId, refetch])
    );
    return query;
}

export function useStudentRoommates(assignmentId?: string) {
    const { session } = useAuth();
    const enabled = Boolean(session?.userId && assignmentId);
    const query = useQuery({
        queryKey: ['student-roommates', session?.userId, assignmentId],
        queryFn: getMyRoommates,
        enabled,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (enabled) void refetch();
        }, [enabled, refetch])
    );
    return query;
}
