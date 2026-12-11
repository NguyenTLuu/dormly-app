import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { useQuery } from '@tanstack/react-query';

import { getMyRoommates, getStudentRoomOverview } from '@/features/rooms/room.api';
import { useAuth } from '@/providers/AuthProvider';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

export function useStudentRoomOverview() {
    const { session } = useAuth();

    const query = useQuery({
        queryKey: roomAssignmentKeys.studentOverview(session?.userId),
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
        queryKey: roomAssignmentKeys.studentRoommates(session?.userId, assignmentId),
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
