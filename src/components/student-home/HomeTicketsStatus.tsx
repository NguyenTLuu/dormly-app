import { DormlyColors as colors, DormlyTypography } from '@/constants/theme';
import type { StudentTicketSummary } from '@/types/ticket';
import { homeTicketCounts } from '@/utils/student-home';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeTicketsStatus({
    query,
}: {
    query: HomeQuery<StudentTicketSummary[]>;
}) {
    const router = useRouter();
    const { width, fontScale } = useWindowDimensions();
    const counts =
        query.data && !query.isError ? homeTicketCounts(query.data) : null;
    return (
        <View className="gap-dormly-12">
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <Text
                    accessibilityRole="header"
                    className="text-dormly-body font-bold text-dormly-text-primary"
                >
                    Tickets{counts ? ` · ${counts.total}` : ''}
                </Text>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="View my tickets"
                    onPress={() =>
                        router.push('/student-request-details/tickets')
                    }
                    className="min-h-[48px] justify-center"
                >
                    <Text className="text-dormly-supporting font-semibold text-dormly-action-on-secondary">
                        My tickets
                    </Text>
                </TouchableOpacity>
            </View>
            {query.isError || query.isPending || !counts ? (
                <HomeQueryFeedback
                    variant="everyday"
                    error={query.isError}
                    label="ticket status"
                    retry={query.refetch}
                />
            ) : counts.total === 0 ? (
                <View className="flex-row items-center gap-dormly-12 py-3">
                    <Ionicons
                        name="ticket-outline"
                        size={26}
                        color={colors.text.muted}
                    />
                    <Text className="text-dormly-supporting text-dormly-text-secondary">
                        No tickets yet.
                    </Text>
                </View>
            ) : (
                <>
                    <View className="flex-row flex-wrap">
                        {(
                            [
                                ['Active', counts.active, colors.status.onInfo],
                                [
                                    'Awaiting confirmation',
                                    counts.awaiting,
                                    colors.status.onWarning,
                                ],
                                [
                                    'Closed',
                                    counts.closed,
                                    colors.status.onSuccess,
                                ],
                                [
                                    'Rejected',
                                    counts.rejected,
                                    colors.status.onDanger,
                                ],
                            ] as const
                        ).map(([label, value, color]) => (
                            <View
                                key={label}
                                className="min-w-0 gap-dormly-4 py-dormly-8 pr-dormly-12"
                                style={{
                                    width:
                                        fontScale > 1.3 || width < 360
                                            ? '100%'
                                            : '50%',
                                }}
                            >
                                <Text
                                    className="text-dormly-page-title font-bold"
                                    style={[
                                        DormlyTypography.numeric,
                                        { color },
                                    ]}
                                >
                                    {value}
                                </Text>
                                <Text className="text-dormly-caption text-dormly-text-secondary">
                                    {label}
                                </Text>
                            </View>
                        ))}
                    </View>
                    {counts.other > 0 && (
                        <Text className="text-dormly-caption text-dormly-text-secondary">
                            {counts.other} with another status
                        </Text>
                    )}
                    {counts.awaiting > 0 && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() =>
                                router.push('/student-request-details/tickets')
                            }
                            className="min-h-[48px] flex-row items-center gap-dormly-8 rounded-dormly-control bg-dormly-status-info p-3"
                        >
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={20}
                                color={colors.action.primary}
                            />
                            <Text className="flex-1 text-dormly-supporting font-semibold text-dormly-action-on-secondary">
                                Check the completed work
                            </Text>
                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color={colors.action.primary}
                            />
                        </TouchableOpacity>
                    )}
                </>
            )}
        </View>
    );
}
