import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import type { StudentRoomOverview } from '@/features/rooms/room.types';
import {
    DormlyColors as colors,
    DormlyPrimitives,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useId } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import HomeQueryFeedback, { type HomeQuery } from './HomeQueryFeedback';

function RoomCardBackground() {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const surfaceGradient = `home-room-surface-${id}`;
    const waveGradient = `home-room-wave-${id}`;
    const blue = DormlyPrimitives.color.blue;

    return (
        <View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute inset-0 overflow-hidden rounded-dormly-grouped-surface"
        >
            <Svg
                width="100%"
                height="100%"
                viewBox="0 0 360 240"
                preserveAspectRatio="none"
            >
                <Defs>
                    <LinearGradient
                        id={surfaceGradient}
                        x1="1"
                        y1="0"
                        x2="0.65"
                        y2="1"
                    >
                        <Stop offset={0} stopColor={blue[100]} />
                        <Stop offset={0.55} stopColor={blue[50]} />
                        <Stop offset={1} stopColor={colors.surface.default} />
                    </LinearGradient>
                    <LinearGradient
                        id={waveGradient}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <Stop
                            offset={0}
                            stopColor={blue[300]}
                            stopOpacity={0.62}
                        />
                        <Stop
                            offset={0.7}
                            stopColor={blue[200]}
                            stopOpacity={0.24}
                        />
                        <Stop
                            offset={1}
                            stopColor={blue[100]}
                            stopOpacity={0}
                        />
                    </LinearGradient>
                </Defs>
                <Rect
                    width={360}
                    height={240}
                    fill={`url(#${surfaceGradient})`}
                />
                <Path
                    d="M 0 168 C 74 156 115 145 151 125 C 230 109 280 -4 360 10 V 195 H 0 Z"
                    fill={`url(#${waveGradient})`}
                />
                <Path
                    d="M 0 190 C 90 171 143 163 190 132 C 253 99 303 29 360 47 V 208 H 0 Z"
                    fill={`url(#${waveGradient})`}
                    opacity={0.48}
                />
            </Svg>
        </View>
    );
}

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
    const { width, fontScale } = useWindowDimensions();
    const stacked = width < 360 || fontScale > 1.3;
    const room = query.data;
    const hasRoom = !query.isError && !query.isPending && room?.hasCurrentRoom;
    const occupancyLabel =
        occupancy === undefined
            ? occupancyLoading
                ? 'Loading occupancy…'
                : 'Occupancy unavailable'
            : `${occupancy} ${occupancy === 1 ? 'resident' : 'residents'}`;
    const facts = hasRoom
        ? ([
              ['location-outline', `Block ${room.block}`],
              ['layers-outline', `Floor ${room.floor}`],
              ['people-outline', occupancyLabel],
          ] as const)
        : [];
    const actionStyle = hasRoom && !stacked ? { flex: 1 } : undefined;

    return (
        <SectionCard
            variant="grouped"
            className="gap-dormly-12"
            style={{
                borderWidth: 1,
                borderColor: DormlyPrimitives.color.blue[200],
            }}
        >
            <RoomCardBackground />
            <View className="flex-row items-center gap-dormly-12">
                <View className="min-w-0 flex-1 gap-dormly-8">
                    <View className="flex-row items-center gap-dormly-8">
                        <Ionicons
                            name="home-outline"
                            size={18}
                            color={colors.action.primary}
                            accessible={false}
                        />
                        <Text
                            className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-dormly-action-on-secondary"
                            accessibilityRole="header"
                        >
                            Your room
                        </Text>
                    </View>
                    {hasRoom && (
                        <>
                            <View className="h-[3px] w-5 rounded-full bg-dormly-action-primary" />
                            <Text
                                style={[
                                    DormlyTypography.pageTitle,
                                    { color: colors.status.onInfo },
                                ]}
                            >
                                {room.roomName}
                            </Text>
                        </>
                    )}
                </View>
                <View className="h-12 w-12 items-center justify-center rounded-dormly-card bg-dormly-status-info">
                    <Ionicons
                        name="bed-outline"
                        size={26}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
            </View>

            {query.isError || query.isPending || !room ? (
                <HomeQueryFeedback
                    variant="everyday"
                    error={query.isError}
                    label="room details"
                    retry={query.refetch}
                />
            ) : !room.hasCurrentRoom ? (
                <View className="gap-dormly-4 rounded-dormly-control bg-dormly-surface-subtle p-dormly-12">
                    <Text className="text-[14px] leading-5 font-semibold text-dormly-text-primary">
                        No room assigned
                    </Text>
                    <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                        Your room will appear here after management assigns your
                        stay.
                    </Text>
                </View>
            ) : (
                <View className="border-y border-dormly-border-decorative py-dormly-4">
                    <View
                        className="rounded-dormly-control bg-dormly-status-info py-dormly-4"
                        style={{ flexDirection: stacked ? 'column' : 'row' }}
                    >
                        {facts.map(([icon, label], index) => (
                            <View
                                key={icon}
                                className="min-w-0 flex-row items-center gap-dormly-8 border-dormly-border-decorative p-dormly-8"
                                style={
                                    stacked
                                        ? { borderTopWidth: index ? 1 : 0 }
                                        : {
                                              flex: 1,
                                              justifyContent: 'center',
                                              borderLeftWidth: index ? 1 : 0,
                                          }
                                }
                            >
                                <Ionicons
                                    name={icon}
                                    size={16}
                                    color={colors.status.onInfo}
                                    accessible={false}
                                />
                                <Text className="shrink text-[13px] leading-[18px] font-semibold text-dormly-text-primary">
                                    {label}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            <View
                className={
                    hasRoom && !stacked
                        ? 'flex-row gap-dormly-8'
                        : 'gap-dormly-4'
                }
            >
                {hasRoom && (
                    <ActionButton
                        label="Stay & contract"
                        colorStyle="outline"
                        colorFamily="blue"
                        size="standard"
                        style={actionStyle}
                        icon={(color) => (
                            <Ionicons
                                name="document-text-outline"
                                size={18}
                                color={color}
                            />
                        )}
                        onPress={() =>
                            router.push('/student/requests/contract')
                        }
                    />
                )}
                <ActionButton
                    label="View room"
                    accessibilityLabel="View room details"
                    colorStyle="primary"
                    colorFamily="blue"
                    size="standard"
                    style={actionStyle}
                    icon={(color) => (
                        <Ionicons
                            name="arrow-forward"
                            size={18}
                            color={color}
                        />
                    )}
                    onPress={() => router.push('/student/room')}
                />
            </View>
        </SectionCard>
    );
}
