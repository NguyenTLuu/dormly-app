import { getTicketHistory, getTicketReopens } from '@/api/ticketWorkflowApi';
import { useAuth } from '@/auth/AuthContext';
import { ticketLabel, ticketTime } from '@/utils/student-tickets';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
export default function TicketHistory({
    id,
    reporter = false,
}: {
    id: string;
    reporter?: boolean;
}) {
    const { session } = useAuth();
    const focused = useIsFocused();
    const [expanded, setExpanded] = useState(false);
    const history = useInfiniteQuery({
        queryKey: ['ticket-history', session?.userId, reporter, id],
        queryFn: ({ pageParam }) => getTicketHistory(id, reporter, pageParam),
        initialPageParam: 0,
        getNextPageParam: (last) => (last.last ? undefined : last.number + 1),
        enabled: focused && expanded,
    });
    const reopens = useQuery({
        queryKey: ['ticket-reopens', session?.userId, reporter, id],
        queryFn: () => getTicketReopens(id, reporter),
        enabled: focused && expanded,
    });
    return (
        <View className="bg-white rounded-2xl p-4 gap-3 mb-4 border border-slate-200">
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((value) => !value)}
            >
                <Text className="text-blue-700 font-bold">
                    {expanded ? 'Hide' : 'View'} ticket history and reopening
                    reviews
                </Text>
            </TouchableOpacity>
            {expanded && (
                <>
                    {(history.isPending || reopens.isPending) && (
                        <Text>Loading history…</Text>
                    )}
                    {(history.isError || reopens.isError) && (
                        <TouchableOpacity
                            onPress={() => {
                                void history.refetch();
                                void reopens.refetch();
                            }}
                        >
                            <Text className="text-red-700">
                                Could not refresh history. Tap to retry.
                            </Text>
                        </TouchableOpacity>
                    )}
                    {history.data?.pages
                        .flatMap((page) => page.content)
                        .filter(
                            (entry) =>
                                !reporter || entry.visibility === 'PUBLIC'
                        )
                        .map((entry) => (
                            <View
                                key={entry.id}
                                className="border-t border-slate-100 pt-3 gap-1"
                            >
                                <Text className="text-slate-800 font-bold">
                                    {ticketLabel(entry.type)}
                                </Text>
                                <Text className="text-slate-600">
                                    {entry.actorName || 'System'} ·{' '}
                                    {ticketTime(entry.occurredAt)}
                                </Text>
                                {entry.toStatus && (
                                    <Text className="text-slate-600">
                                        {entry.fromStatus
                                            ? ticketLabel(entry.fromStatus) +
                                              ' → '
                                            : ''}
                                        {ticketLabel(entry.toStatus)}
                                    </Text>
                                )}
                                {entry.note && (
                                    <Text selectable className="text-slate-700">
                                        {entry.note}
                                    </Text>
                                )}
                            </View>
                        ))}
                    {history.data &&
                        history.data.pages.every(
                            (page) => page.content.length === 0
                        ) && (
                            <Text className="text-slate-500">
                                No recorded history. Legacy activity is not
                                fabricated.
                            </Text>
                        )}
                    {history.hasNextPage && (
                        <TouchableOpacity
                            disabled={history.isFetchingNextPage}
                            onPress={() => void history.fetchNextPage()}
                        >
                            <Text className="text-blue-700 font-bold">
                                {history.isFetchingNextPage
                                    ? 'Loading…'
                                    : 'Load more history'}
                            </Text>
                        </TouchableOpacity>
                    )}
                    {reopens.data?.map((request) => (
                        <View
                            key={request.id}
                            className="bg-slate-50 rounded-xl p-3 gap-1"
                        >
                            <Text className="text-slate-800 font-bold">
                                Reopening: {ticketLabel(request.status)}
                            </Text>
                            <Text selectable className="text-slate-700">
                                {request.reason}
                            </Text>
                            <Text className="text-slate-500">
                                Requested: {ticketTime(request.requestedAt)}
                            </Text>
                            {request.decisionReason && (
                                <Text selectable className="text-slate-700">
                                    Review: {request.decisionReason}
                                </Text>
                            )}
                            {request.reviewedAt && (
                                <Text className="text-slate-500">
                                    {request.reviewerName || 'Management'} ·{' '}
                                    {ticketTime(request.reviewedAt)}
                                </Text>
                            )}
                        </View>
                    ))}
                </>
            )}
        </View>
    );
}
