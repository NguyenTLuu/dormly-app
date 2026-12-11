import { LabeledButton, IconButton } from '@/components/ui/ActionButton';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import SectionCard from '@/components/ui/SectionCard';
import type { StudentRoomOverview } from '@/features/rooms/room.types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

export default function HomeRoomCard({
    query,
    occupancy,
    occupancyLoading = false,
}: {
    query: HomeQuery<StudentRoomOverview>;
    occupancy?: number;
    occupancyLoading?: boolean;
}) {
    const router = useRouter();
    return (
        <SectionCard variant="grouped">
            <View className="mb-dormly-12 flex-row items-center justify-between gap-dormly-12">
                <Text
                    accessibilityRole="header"
                    className="min-w-0 flex-1 text-dormly-body font-bold text-dormly-text-primary"
                >
                    Your room
                </Text>
                <IconButton
                    colorStyle="ghost"
                    colorFamily="blue"
                    accessibilityLabel="View room details"
                    onPress={() => router.push('/student/room')}
                    icon={(color) => <Ionicons name="arrow-forward" size={20} color={color} />}
                />
            </View>
            {query.isError || query.isPending || !query.data ? (
                <HomeQueryFeedback
                    variant="everyday"
                    error={query.isError}
                    label="room details"
                    retry={query.refetch}
                />
            ) : query.data.hasCurrentRoom ? (
                <>
                    <View className="flex-row items-center gap-dormly-12">
                        <View className="h-12 w-12 items-center justify-center rounded-dormly-control bg-blue-600">
                            <Ionicons
                                name="bed-outline"
                                size={25}
                                color="white"
                            />
                        </View>
                        <View className="flex-1 gap-dormly-4">
                            <Text
                                style={[
                                    DormlyTypography.detailTitle,
                                    { color: colors.text.primary },
                                ]}
                            >
                                {query.data.roomName}
                            </Text>
                            <Text className="text-dormly-caption text-dormly-text-secondary">
                                Block {query.data.block} · Floor{' '}
                                {query.data.floor}
                            </Text>
                        </View>
                    </View>
                    <View className="mt-dormly-16 flex-row flex-wrap items-center justify-between gap-dormly-12 border-t border-dormly-border-decorative pt-dormly-12">
                        <View className="flex-row items-center gap-dormly-8">
                            <Ionicons
                                name="people-outline"
                                size={17}
                                color={colors.text.muted}
                            />
                            <Text className="text-dormly-supporting text-dormly-text-secondary">
                                {occupancy === undefined
                                    ? occupancyLoading
                                        ? 'Loading occupancy…'
                                        : 'Occupancy unavailable'
                                    : `${occupancy} ${occupancy === 1 ? 'resident' : 'residents'}`}
                            </Text>
                        </View>
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="standard"
                            accessibilityRole="button"
                            onPress={() => router.push('/student/requests/contract')}
                            className="justify-center"
                        >
                            {({ label: renderLabel }) => (
                                <>
                                    {renderLabel({
                                        className: 'text-dormly-supporting',
                                        children: <>Stay & contract</>,
                                    })}
                                </>
                            )}
                        </LabeledButton>
                    </View>
                </>
            ) : (
                <View className="gap-dormly-8 pb-2">
                    <Text className="text-dormly-section font-semibold text-dormly-text-primary">
                        No room assigned
                    </Text>
                    <Text className="text-dormly-supporting text-dormly-text-secondary">
                        Your room will appear here after management assigns your
                        stay.
                    </Text>
                </View>
            )}
        </SectionCard>
    );
}
