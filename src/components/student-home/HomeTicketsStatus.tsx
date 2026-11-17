import type { StudentTicketSummary } from '@/types/ticket';
import { homeTicketCounts } from '@/utils/student-home';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeTicketsStatus({
    query,
}: {
    query: HomeQuery<StudentTicketSummary[]>;
}) {
    const router = useRouter();
    const counts =
        query.data && !query.isError ? homeTicketCounts(query.data) : null;
    return (
        <View className="gap-3">
            <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-base font-bold text-slate-900">
                    Tickets{counts ? ` · ${counts.total}` : ''}
                </Text>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="View my tickets"
                    onPress={() =>
                        router.push('/student-request-details/tickets')
                    }
                    className="min-h-11 justify-center"
                >
                    <Text className="text-sm font-semibold text-blue-700">
                        My tickets
                    </Text>
                </TouchableOpacity>
            </View>
            {query.isError || query.isPending || !counts ? (
                <HomeQueryFeedback
                    error={query.isError}
                    label="ticket status"
                    retry={query.refetch}
                />
            ) : counts.total === 0 ? (
                <View className="flex-row items-center gap-3 py-3">
                    <Ionicons name="ticket-outline" size={26} color="#64748B" />
                    <Text className="text-sm text-slate-600">
                        No tickets yet.
                    </Text>
                </View>
            ) : (
                <>
                    <View className="flex-row flex-wrap">
                        {(
                            [
                                ['Active', counts.active, '#B45309'],
                                [
                                    'Awaiting confirmation',
                                    counts.awaiting,
                                    '#2563EB',
                                ],
                                ['Closed', counts.closed, '#047857'],
                                ['Rejected', counts.rejected, '#64748B'],
                            ] as const
                        ).map(([label, value, color]) => (
                            <View key={label} className="w-1/2 gap-1 py-2 pr-3">
                                <Text
                                    className="text-2xl font-bold"
                                    style={{
                                        color,
                                        fontVariant: ['tabular-nums'],
                                    }}
                                >
                                    {value}
                                </Text>
                                <Text className="text-xs text-slate-600">
                                    {label}
                                </Text>
                            </View>
                        ))}
                    </View>
                    {counts.other > 0 && (
                        <Text className="text-xs text-slate-600">
                            {counts.other} with another status
                        </Text>
                    )}
                    {counts.awaiting > 0 && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() =>
                                router.push('/student-request-details/tickets')
                            }
                            className="min-h-11 flex-row items-center gap-2 rounded-xl bg-blue-50 p-3"
                        >
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={20}
                                color="#2563EB"
                            />
                            <Text className="flex-1 text-sm font-semibold text-blue-700">
                                Check the completed work
                            </Text>
                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#2563EB"
                            />
                        </TouchableOpacity>
                    )}
                </>
            )}
        </View>
    );
}
