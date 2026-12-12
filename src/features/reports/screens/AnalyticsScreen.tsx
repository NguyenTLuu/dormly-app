import { reportKeys } from '@/features/reports/reports.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { getOperationalInsights } from '@/features/reports/operational-insights.api';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import ReportSummaryContent from '@/features/reports/components/ReportSummaryContent';
import RoomStatisticsContent from '@/features/reports/components/RoomStatisticsContent';
import TicketStatisticsContent from '@/features/tickets/components/ticket-metrics/TicketStatisticsContent';
import { roomInsights } from '@/features/reports/operational-insights.utils';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';

type ViewMode = 'report' | 'rooms' | 'operations';

export default function AnalyticsScreen({ mode }: { mode: ViewMode }) {
    const scope = queryScope(useAuth().session);
    const router = useRouter();
    const query = useQuery({
        queryKey: reportKeys.operational(scope),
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
                                router.push('/operations/ticket-metrics')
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
                                router.push('/operations/ticket-metrics')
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
