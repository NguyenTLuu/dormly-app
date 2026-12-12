import { accountKeys } from '@/features/account/account.keys';
import { useAuth } from '@/providers/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';
import { isAxiosError } from 'axios';

export function useStudentServiceQuery<T>(
    key: readonly string[],
    queryFn: () => Promise<T>
) {
    const { session } = useAuth();
    const focused = useIsFocused();
    const query = useQuery({
        queryKey: accountKeys.studentService(session?.userId, ...key),
        queryFn,
        enabled: Boolean(session?.userId) && focused,
        refetchInterval: focused ? 30000 : false,
        retry: (count, error) =>
            !(
                isAxiosError(error) &&
                [403, 404].includes(error.response?.status ?? 0)
            ) && count < 2,
    });
    const refetch = query.refetch;
    useFocusEffect(
        useCallback(() => {
            if (session?.userId) void refetch();
        }, [session?.userId, refetch])
    );
    return query;
}
