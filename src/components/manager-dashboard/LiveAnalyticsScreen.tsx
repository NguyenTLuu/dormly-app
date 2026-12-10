import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { getOperationalInsights } from '@/api/operationalInsightsApi';
import { ManagerHeader } from '@/components/manager-dashboard';
import ReportSummaryContent from './ReportSummaryContent';
import RoomStatisticsContent from './RoomStatisticsContent';
import TicketStatisticsContent from './TicketStatisticsContent';
import { roomInsights } from '@/utils/operational-insights';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';

type ViewMode = 'report' | 'rooms' | 'operations';

export default function LiveAnalyticsScreen({ mode }: { mode: ViewMode }) {
    const router = useRouter();
    const query = useQuery({
        queryKey: ['operational-insights'],
        queryFn: getOperationalInsights,
    });
    const data = query.data;
    const rooms = data ? roomInsights(data.rooms) : null;
    const title =
        mode === 'report'
            ? 'Report Summary'
            : mode === 'rooms'
              ? 'Room Statistics'
              : 'Ticket Statistics';
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title={title}
                        subtitle={
                            mode === 'report'
                                ? 'Occupancy and ticket activity'
                                : mode === 'rooms'
                                  ? 'Bed occupancy by building and floor'
                                  : 'Ticket status, categories and monthly activity'
                        }
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 40, gap: 14 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={query.isRefetching}
                            onRefresh={() => void query.refetch()}
                        />
                    }
                >
                    {query.isLoading ? (
                        <StateCard text="Loading statistics..." />
                    ) : null}
                    {query.isError ? (
                        <TouchableOpacity onPress={() => void query.refetch()}>
                            <StateCard
                                text="Could not load statistics. Tap to retry."
                                error
                            />
                        </TouchableOpacity>
                    ) : null}
                    {mode === 'report' && data && rooms ? (
                        <ReportSummaryContent
                            data={data}
                            rooms={rooms}
                            stale={query.isError}
                            onOpenSla={() =>
                                router.push('/admin-details/ticket-metrics')
                            }
                        />
                    ) : null}
                    {mode === 'rooms' && rooms ? (
                        <RoomStatisticsContent
                            rooms={rooms}
                            stale={query.isError}
                        />
                    ) : null}
                    {mode === 'operations' && data ? (
                        <TicketStatisticsContent
                            data={data}
                            stale={query.isError}
                            onOpenSla={() =>
                                router.push('/admin-details/ticket-metrics')
                            }
                        />
                    ) : null}
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function StateCard({ text, error = false }: { text: string; error?: boolean }) {
    return (
        <View className={`rounded-2xl p-5 ${error ? 'bg-red-50' : 'bg-white'}`}>
            <Text className={error ? 'text-red-700' : 'text-slate-500'}>
                {text}
            </Text>
        </View>
    );
}
