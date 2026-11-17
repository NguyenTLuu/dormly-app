import type { StudentRoomOverview } from '@/types/room';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeRoomCard({
    query,
}: {
    query: HomeQuery<StudentRoomOverview>;
}) {
    const router = useRouter();
    return (
        <View className="rounded-2xl border border-blue-100 bg-white p-4">
            <View className="mb-3 flex-row items-center justify-between gap-3">
                <Text className="text-base font-bold text-slate-900">
                    Your room
                </Text>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="View room details"
                    onPress={() => router.push('/room')}
                    className="h-11 w-11 items-center justify-center rounded-xl bg-blue-50"
                >
                    <Ionicons name="arrow-forward" size={20} color="#2563EB" />
                </TouchableOpacity>
            </View>
            {query.isError || query.isPending || !query.data ? (
                <HomeQueryFeedback
                    error={query.isError}
                    label="room details"
                    retry={query.refetch}
                />
            ) : query.data.hasCurrentRoom ? (
                <>
                    <View className="flex-row items-center gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-xl bg-blue-600">
                            <Ionicons
                                name="bed-outline"
                                size={25}
                                color="white"
                            />
                        </View>
                        <View className="flex-1 gap-1">
                            <Text className="text-xl font-bold text-slate-900">
                                {query.data.roomName}
                            </Text>
                            <Text className="text-xs text-slate-600">
                                Block {query.data.block} · Floor{' '}
                                {query.data.floor}
                            </Text>
                        </View>
                    </View>
                    <View className="mt-4 flex-row flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <View className="flex-row items-center gap-2">
                            <Ionicons
                                name="people-outline"
                                size={17}
                                color="#64748B"
                            />
                            <Text className="text-sm text-slate-700">
                                {query.data.occupancy}{' '}
                                {query.data.occupancy === 1
                                    ? 'resident'
                                    : 'residents'}
                            </Text>
                        </View>
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() =>
                                router.push('/student-request-details/contract')
                            }
                            className="min-h-11 justify-center"
                        >
                            <Text className="text-sm font-semibold text-blue-700">
                                Stay & contract
                            </Text>
                        </TouchableOpacity>
                    </View>
                </>
            ) : (
                <View className="gap-2 pb-2">
                    <Text className="text-lg font-semibold text-slate-900">
                        No room assigned
                    </Text>
                    <Text className="text-sm text-slate-600">
                        Your room will appear here after management assigns your
                        stay.
                    </Text>
                </View>
            )}
        </View>
    );
}
