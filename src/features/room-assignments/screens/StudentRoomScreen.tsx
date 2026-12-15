import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import DormlyHeader from '@/components/layout/header/DormlyHeader';
import {
    View,
    Text,
    StatusBar,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import React from 'react';
import AsyncState from '@/components/feedback/AsyncState';
import SectionCard from '@/components/ui/SectionCard';
import { DormlySpacing } from '@/theme/theme';

import Ionicons from '@expo/vector-icons/Ionicons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import Octicons from '@expo/vector-icons/Octicons';
import StudentCurrentRoomCard from '@/features/room-assignments/components/StudentCurrentRoomCard';
import RoomHistoryItem from '@/features/room-assignments/components/RoomHistoryItem';
import RoommateItem from '@/features/room-assignments/components/RoommateItem';
import { useRouter } from 'expo-router';
import { useStudentRoommates, useStudentRoomOverview } from '@/features/room-assignments/hooks/useStudentRoomOverview';

const roomActionTones = {
    orange: { border: '#FED7AA', tile: 'bg-orange-100', icon: '#C2410C' },
    blue: { border: '#DBEAFE', tile: 'bg-blue-100', icon: '#2563EB' },
};

function RoomActionCard({
    title, description, icon, tone, onPress,
}: {
    title: string;
    description: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    tone: keyof typeof roomActionTones;
    onPress: () => void;
}) {
    const colors = roomActionTones[tone];
    return (
        <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.75}
            onPress={onPress}
            className="mx-4 mt-4 flex-row items-center rounded-2xl border bg-white p-4 shadow-dormly-card"
            style={{ borderColor: colors.border }}
        >
            <View className={`h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${colors.tile}`}>
                <Ionicons name={icon} size={23} color={colors.icon} accessible={false} />
            </View>
            <View className="ml-3 flex-1">
                <Text className="font-bold text-slate-800">{title}</Text>
                <Text className="mt-1 text-xs font-medium text-dormly-text-muted">{description}</Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={27} color={colors.icon} accessible={false} />
        </TouchableOpacity>
    );
}

export default function RoomScreen() {
    const router = useRouter();
    const { data: roomOverview, isError, isLoading } = useStudentRoomOverview();
    const roommateQuery = useStudentRoommates(
        isError ? undefined : roomOverview?.assignmentId
    );
    const roommates = roommateQuery.isSuccess ? roommateQuery.data : undefined;
    const occupancy = roommates && roomOverview?.hasCurrentRoom
        ? roommates.length + 1
        : undefined;
    const capacity = roomOverview?.capacity;
    const unoccupiedBeds = capacity != null && occupancy !== undefined
        ? Math.max(capacity - occupancy, 0)
        : 0;
    return (
        <ScrollHeaderScope>
            <>
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <DormlyHeader
                        title="Room"
                        subtitle="Manage your room and stays"
                        canvasColor="#FFFFFF"
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="bg-white flex-1 relative"
                    contentContainerStyle={{ paddingBottom: DormlySpacing[24] }}
                >
                    <StudentCurrentRoomCard
                        room={roomOverview}
                        occupancy={occupancy}
                        loading={isLoading}
                        error={isError}
                        onOpenStay={() => router.push('/student/requests/contract')}
                    />

                    <RoomActionCard
                        title="Create issue ticket"
                        description="Select a category and send details to dormitory management."
                        icon="construct-outline"
                        tone="orange"
                        onPress={() => router.push('/student/requests/issue')}
                    />

                    <RoomActionCard
                        title="My transfer requests"
                        description="Track requests or submit a new room change."
                        icon="swap-horizontal"
                        tone="blue"
                        onPress={() => router.push('/student/requests/transfers')}
                    />

                    <SectionCard className="mx-4 mt-4">
                        <View className="flex-row items-center">
                            <View className="rounded-full w-8 h-8 bg-blue-50 justify-center items-center">
                                <Octicons
                                    name="history"
                                    size={18}
                                    color="#2365E7"
                                />
                            </View>
                            <Text className="font-bold mx-2">Room History</Text>
                        </View>
                        {isLoading ? (
                            <View className="py-6 items-center">
                                <ActivityIndicator color="#2563EB" />
                            </View>
                        ) : isError ? (
                            <Text className="text-[#64748B] text-sm py-5">
                                Room history is unavailable right now.
                            </Text>
                        ) : roomOverview?.history.length ? (
                            <View>
                                {roomOverview.history.map((item, index) => (
                                    <RoomHistoryItem
                                        key={item.id}
                                        roomName={item.roomName}
                                        floor={item.floor}
                                        block={item.block}
                                        dateRange={item.dateRange}
                                        isLast={
                                            index ===
                                            roomOverview.history.length - 1
                                        }
                                    />
                                ))}
                            </View>
                        ) : (
                            <Text className="text-[#64748B] text-sm py-5">
                                No room history is available yet.
                            </Text>
                        )}
                        <View className="hidden">
                            <RoomHistoryItem
                                roomName="Room B210"
                                floor="1"
                                block="2"
                                dateRange="Feb 2024 – Jul 2024"
                            />
                            <RoomHistoryItem
                                roomName="Room C305"
                                floor="3"
                                block="3"
                                dateRange="Sep 2023 – Jan 2024"
                            />
                            <RoomHistoryItem
                                roomName="Room D112"
                                floor="1"
                                block="1"
                                dateRange="Sep 2022 – Aug 2023"
                                isLast={true}
                            />
                        </View>
                        <View className="hidden border border-gray-100 mt-3.5" />
                    </SectionCard>

                    <SectionCard className="mx-4 mt-4">
                        <View className="flex-row items-center">
                            <View className="rounded-full w-8 h-8 bg-blue-50 justify-center items-center">
                                <FontAwesome5
                                    name="user-friends"
                                    size={14}
                                    color="#2365E7"
                                />
                            </View>
                            <Text className="font-bold mx-2">Roommates</Text>
                        </View>
                        {isLoading ? (
                            <View className="py-6 items-center">
                                <ActivityIndicator color="#2563EB" />
                            </View>
                        ) : isError ? (
                            <Text className="text-[#64748B] text-sm py-5">
                                Room information is unavailable right now.
                            </Text>
                        ) : !roomOverview?.hasCurrentRoom ? (
                            <Text className="text-[#64748B] text-sm py-5">
                                No current room assignment is available.
                            </Text>
                        ) : roommateQuery.isPending ? (
                            <AsyncState
                                kind="loading"
                                title="Loading roommates…"
                                className="mt-4"
                            />
                        ) : roommateQuery.isError ? (
                            <AsyncState
                                kind="error"
                                title="Could not load roommates"
                                className="mt-4"
                                action={{
                                    label: 'Try again',
                                    onPress: () => void roommateQuery.refetch(),
                                    busy: roommateQuery.isFetching,
                                }}
                            />
                        ) : (
                            <View className="mt-4">
                                {roommates?.length === 0 ? (
                                    <Text className="text-[#64748B] text-sm mb-4">
                                        No roommates listed right now.
                                    </Text>
                                ) : null}
                                <View className="flex-row flex-wrap justify-between">
                                    {roommates?.map((roommate, index) => (
                                        <View
                                            key={JSON.stringify([
                                                roommate.fullName,
                                                roommate.avatar,
                                                index,
                                            ])}
                                            className="w-[48%] mb-4"
                                        >
                                            <RoommateItem
                                                name={roommate.fullName}
                                                avatar={roommate.avatar}
                                            />
                                        </View>
                                    ))}
                                    {unoccupiedBeds > 0 ? (
                                        <View className="w-[48%] mb-4">
                                            <RoommateItem
                                                name="Vacant"
                                                subtext={`${unoccupiedBeds} ${unoccupiedBeds === 1 ? 'unoccupied bed' : 'unoccupied beds'}`}
                                                isVacant
                                            />
                                        </View>
                                    ) : null}
                                </View>
                            </View>
                        )}
                    </SectionCard>
                </HeaderScrollView>
            </>
        </ScrollHeaderScope>
    );
}
