import ActionButton, { LabeledButton } from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import type { StudentTicketSummary } from '@/features/tickets/ticket.types';
import { homeTicketCounts } from '@/features/dashboard/student-home.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, View, useWindowDimensions } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeTicketsStatus({
    query,
}: {
    query: HomeQuery<StudentTicketSummary[]>;
}) {
    const router = useRouter();
    const { width, fontScale } = useWindowDimensions();
    const stacked = fontScale > 1.3 || width < 360;
    const counts =
        query.data && !query.isError ? homeTicketCounts(query.data) : null;
    const summaries = counts
        ? ([
              [
                  'Active',
                  counts.active,
                  'time-outline',
                  colors.action.secondary,
                  colors.status.onInfo,
              ],
              [
                  'Awaiting confirmation',
                  counts.awaiting,
                  'hourglass-outline',
                  colors.status.warning,
                  colors.status.onWarning,
              ],
              [
                  'Closed',
                  counts.closed,
                  'checkmark-outline',
                  colors.status.success,
                  colors.status.onSuccess,
              ],
              [
                  'Rejected',
                  counts.rejected,
                  'close-outline',
                  colors.status.danger,
                  colors.status.onDanger,
              ],
          ] as const)
        : [];
    const openTickets = () => router.push('/student/requests/tickets');

    return (
        <SectionCard
            variant="grouped"
            className="gap-dormly-8"
            style={{ padding: 12 }}
        >
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <View className="min-w-0 flex-1 flex-row items-center gap-dormly-8">
                    <View className="h-8 w-8 items-center justify-center rounded-lg bg-dormly-status-info">
                        <Ionicons
                            name="ticket-outline"
                            size={18}
                            color={colors.action.onSecondary}
                            accessible={false}
                        />
                    </View>
                    <Text
                        accessibilityRole="header"
                        className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-dormly-text-primary"
                    >
                        Tickets
                        {counts && !query.isPending ? ` · ${counts.total}` : ''}
                    </Text>
                </View>
                <LabeledButton
                    accessibilityLabel="View my tickets"
                    colorStyle="ghost"
                    colorFamily="blue"
                    size="compact"
                    className="flex-row gap-dormly-4"
                    onPress={openTickets}
                >
                    {({ label, icon }) => (
                        <>
                            {label({ children: 'My tickets' })}
                            {icon((color) => (
                                <Ionicons
                                    name="chevron-forward"
                                    size={14}
                                    color={color}
                                />
                            ))}
                        </>
                    )}
                </LabeledButton>
            </View>
            {query.isError || query.isPending || !counts ? (
                <HomeQueryFeedback
                    variant="everyday"
                    error={query.isError}
                    label="ticket status"
                    retry={query.refetch}
                />
            ) : counts.total === 0 ? (
                <View className="rounded-dormly-control bg-dormly-surface-subtle p-dormly-12">
                    <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                        No tickets yet.
                    </Text>
                </View>
            ) : (
                <>
                    <View className="flex-row flex-wrap justify-between gap-y-dormly-8">
                        {summaries.map(
                            ([label, value, icon, backgroundColor, color]) => (
                                <View
                                    key={label}
                                    className="min-w-0 gap-dormly-4 rounded-dormly-control p-dormly-12"
                                    style={{
                                        width: stacked ? '100%' : '48.5%',
                                        backgroundColor: `${backgroundColor}99`,
                                    }}
                                >
                                    <View className="flex-row items-center justify-between gap-dormly-8">
                                        <Text
                                            className="shrink"
                                            style={[
                                                DormlyTypography.numeric,
                                                {
                                                    fontSize: 20,
                                                    lineHeight: 26,
                                                    fontWeight: '700',
                                                    color,
                                                },
                                            ]}
                                        >
                                            {value}
                                        </Text>
                                        <View
                                            className="h-6 w-6 items-center justify-center rounded-full"
                                            style={{ backgroundColor }}
                                        >
                                            <Ionicons
                                                name={icon}
                                                size={15}
                                                color={color}
                                                accessible={false}
                                            />
                                        </View>
                                    </View>
                                    <Text className="text-[12px] leading-4 font-medium text-dormly-text-secondary">
                                        {label}
                                    </Text>
                                </View>
                            )
                        )}
                    </View>
                    {counts.other > 0 && (
                        <Text className="text-[12px] leading-4 text-dormly-text-secondary">
                            {counts.other} with another status
                        </Text>
                    )}
                    {counts.awaiting > 0 && (
                        <ActionButton
                            label="Check the completed work"
                            colorStyle="saturated"
                            colorFamily="blue"
                            size="standard"
                            icon={(color) => (
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={18}
                                    color={color}
                                />
                            )}
                            onPress={openTickets}
                        />
                    )}
                </>
            )}
        </SectionCard>
    );
}
