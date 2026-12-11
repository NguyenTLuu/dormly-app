import { LabeledButton } from '@/components/ui/ActionButton';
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
import { Image } from 'expo-image';

import { MaterialIcons } from '@expo/vector-icons';
import Foundation from '@expo/vector-icons/Foundation';
import Ionicons from '@expo/vector-icons/Ionicons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import Octicons from '@expo/vector-icons/Octicons';
import RoomHistoryItem from '@/features/room-assignments/components/RoomHistoryItem';
import RoommateItem from '@/features/room-assignments/components/RoommateItem';
import { useRouter } from 'expo-router';
import { useStudentRoommates, useStudentRoomOverview } from '@/features/room-assignments/hooks/useStudentRoomOverview';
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
                <HeaderScrollView className="bg-white flex-1 relative">
                    <SectionCard className="mt-2 mx-4">
                        <View className="flex-row border-b border-gray-100 pb-3">
                            <View className="h-20 w-20 rounded-full bg-blue-200 items-center justify-center">
                                <Image
                                    source={require('@/assets/icons/door-icon.png')}
                                    style={{ width: '70%', height: '70%' }}
                                    contentFit="cover"
                                />
                            </View>
                            <View className="flex-row flex-1">
                                <View className="flex-col ml-3 flex-1">
                                    <Text className="text-gray-500 font-medium">
                                        Current Room
                                    </Text>
                                    <Text className="font-bold text-xl">
                                        {roomOverview?.roomName ??
                                            (isLoading
                                                ? 'Loading...'
                                                : isError
                                                  ? 'Room unavailable'
                                                  : 'No room assigned')}
                                    </Text>
                                    <Text className="text-gray-400 font-medium">
                                        Floor {roomOverview?.floor ?? '-'}
                                        <Text className="font-bold">
                                            {' '}
                                            ·{' '}
                                        </Text>{' '}
                                        Block {roomOverview?.block ?? '-'}
                                    </Text>
                                </View>
                                <LabeledButton
                                    size="standard"
                                    layoutClassName="self-center"
                                    colorStyle="outline"
                                    colorFamily="blue"
                                    onPress={() => router.push('/student/requests/contract')}
                                    className="justify-center items-center flex-row"
                                >
                                    {({ label: renderLabel }) => (
                                        <>
                                            {renderLabel({
                                                children: <>Stay &amp; contract</>,
                                            })}
                                        </>
                                    )}
                                </LabeledButton>
                            </View>
                        </View>
                        <View className="flex-row pt-4">
                            <View className="flex-row w-1/2 items-center">
                                <View className="w-14 h-14 justify-center items-center bg-blue-50 rounded-full">
                                    <MaterialIcons
                                        name="groups"
                                        size={26}
                                        color="#2365E7"
                                    />
                                </View>
                                <View className="ml-3">
                                    <Text className="text-[#64748B] font-medium text-sm mb-0.5">
                                        Occupancy
                                    </Text>

                                    <Text className="text-xl">
                                        <Text className="text-blue-600 font-bold">
                                            {occupancy ?? '-'}
                                        </Text>
                                        <Text className="text-gray-400 font-medium">
                                            {' '}
                                            /{' '}
                                        </Text>
                                        <Text className="text-[#475569] font-bold">
                                            {capacity ?? '-'}
                                        </Text>
                                    </Text>
                                </View>
                            </View>
                            <View className="flex-row w-1/2 items-center">
                                <View className="w-14 h-14 justify-center items-center bg-green-50 rounded-full">
                                    <Foundation
                                        name="dollar"
                                        size={30}
                                        color="#5F9648"
                                    />
                                </View>
                                <View className="ml-3">
                                    <Text className="text-[#64748B] font-medium text-sm mb-0.5">
                                        Billing
                                    </Text>
                                    <LabeledButton
                                        colorStyle="outline"
                                        colorFamily="blue"
                                        size="standard"
                                        accessibilityRole="button"
                                        onPress={() =>
                                            router.push('/student/services/invoices')
                                        }
                                    >
                                        {({ label: renderLabel }) => (
                                            <>{renderLabel({ children: <>My invoices</> })}</>
                                        )}
                                    </LabeledButton>
                                </View>
                            </View>
                        </View>
                    </SectionCard>

                    <SectionCard className="mx-4 mt-4">
                        <View className="flex-row items-center">
                            <View className="rounded-xl w-10 h-10 bg-orange-100 justify-center items-center">
                                <Ionicons
                                    name="construct-outline"
                                    size={20}
                                    color="#EA580C"
                                />
                            </View>
                            <View className="ml-3 flex-1">
                                <Text className="font-bold text-[#1E293B]">
                                    Create issue ticket
                                </Text>
                                <Text className="text-[#64748B] text-xs font-medium mt-0.5">
                                    Select a category and send details to
                                    dormitory management.
                                </Text>
                            </View>
                        </View>
                        <LabeledButton
                            size="standard"
                            layoutClassName="mt-4"
                            colorStyle="outline"
                            colorFamily="amber"
                            onPress={() => router.push('/student/requests/issue')}
                            className="flex-row items-center justify-center"
                        >
                            {({ label: renderLabel, icon: renderIcon }) => (
                                <>
                                    {renderLabel({ children: <>Choose ticket category</> })}
                                    {renderIcon((color) => (
                                        <Ionicons
                                            name="arrow-forward"
                                            size={17}
                                            color={color}
                                            style={{ marginLeft: 8 }}
                                        />
                                    ))}
                                </>
                            )}
                        </LabeledButton>
                    </SectionCard>

                    <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() =>
                            router.push('/student/requests/transfers')
                        }
                        className="mx-4 mt-4 bg-white rounded-2xl p-4 border border-blue-100 flex-row items-center shadow-dormly-card"
                    >
                        <View className="rounded-2xl w-12 h-12 bg-blue-100 justify-center items-center">
                            <Ionicons
                                name="swap-horizontal"
                                size={23}
                                color="#2563EB"
                            />
                        </View>
                        <View className="ml-3 flex-1">
                            <Text className="font-bold text-[#1E293B]">
                                My transfer requests
                            </Text>
                            <Text className="text-[#64748B] text-xs font-medium mt-1">
                                Track requests or submit a new room change.
                            </Text>
                        </View>
                        <Ionicons
                            name="arrow-forward-circle"
                            size={27}
                            color="#2563EB"
                        />
                    </TouchableOpacity>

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
