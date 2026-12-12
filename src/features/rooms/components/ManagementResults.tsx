import type { ManagedNode, RoomManagementData } from '@/features/rooms/room-management.types';
import { activeAssignment, effectiveGender, nodeAncestors, nodePath, nodeTypeKind } from '@/features/rooms/room-management.utils';
import type { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { ManagementLocationCard, ManagementResidentCard, ManagementRoomCard } from './ManagementCards';

export type ManagementView = 'rooms' | 'residents' | 'locations';

export function ManagementResults({
    data,
    view,
    visibleRooms,
    residents,
    searchTerm,
    isAdmin,
    router,
    setEditor,
}: {
    data: RoomManagementData;
    view: ManagementView;
    visibleRooms: ManagedNode[];
    residents: RoomManagementData['users'];
    searchTerm: string;
    isAdmin: boolean;
    router: ReturnType<typeof useRouter>;
    setEditor: (node: ManagedNode) => void;
}) {
    return (
        <>
            {view === 'rooms' ? (
                <>
                    <View className="flex-row flex-wrap justify-between gap-y-3">
                        {visibleRooms.map((room) => {
                            const occupied =
                                data.assignments.filter(
                                    (assignment) =>
                                        assignment.roomNodeId ===
                                            room.id &&
                                        activeAssignment(
                                            assignment,
                                            data.asOf
                                        )
                                ).length;
                            return (
                                <ManagementRoomCard
                                    key={room.id}
                                    name={room.name}
                                    location={
                                        nodeAncestors(
                                            room,
                                            data.nodes
                                        )
                                            .reverse()
                                            .map(
                                                (item) =>
                                                    item.name
                                            )
                                            .join(' / ') ||
                                        'No parent'
                                    }
                                    occupied={occupied}
                                    capacity={room.maxCapacity}
                                    gender={
                                        effectiveGender(
                                            room,
                                            data
                                        ) || 'Any gender'
                                    }
                                    status={
                                        room.status ||
                                        'No status'
                                    }
                                    onPress={() =>
                                        router.push({
                                            pathname:
                                                '/operations/details/room/[code]',
                                            params: {
                                                code: room.id,
                                            },
                                        })
                                    }
                                />
                            );
                        })}
                    </View>
                    {!visibleRooms.length ? (
                        <EmptyText text="No rooms match these filters. Add a building, floor, and room to get started." />
                    ) : null}
                </>
            ) : view === 'residents' ? (
                <>
                    {residents.map((user) => {
                        const assignment =
                            data.assignments.find(
                                (item) =>
                                    item.userId === user.id &&
                                    activeAssignment(
                                        item,
                                        data.asOf
                                    )
                            );
                        const room = data.nodes.find(
                            (item) =>
                                item.id ===
                                assignment?.roomNodeId
                        );
                        return (
                            <ManagementResidentCard
                                key={user.id}
                                name={user.fullName}
                                email={user.email}
                                active={user.isActive}
                                room={room?.name}
                                location={
                                    room
                                        ? nodeAncestors(
                                              room,
                                              data.nodes
                                          )
                                              .reverse()
                                              .map(
                                                  (item) =>
                                                      item.name
                                              )
                                              .join(' / ')
                                        : undefined
                                }
                                onPress={() =>
                                    router.push({
                                        pathname:
                                            '/operations/details/student/[id]',
                                        params: { id: user.id },
                                    })
                                }
                            />
                        );
                    })}
                    {!residents.length ? (
                        <EmptyText text="No residents match this search." />
                    ) : null}
                </>
            ) : (
                <>
                    {data.nodes
                        .filter((item) =>
                            nodePath(item, data)
                                .toLowerCase()
                                .includes(searchTerm)
                        )
                        .map((node) => {
                            const type = data.nodeTypes.find(
                                (item) =>
                                    item.id === node.nodeTypeId
                            );
                            const kind = type
                                ? nodeTypeKind(
                                      type,
                                      data.nodeTypes
                                  )
                                : 'other';
                            return (
                                <ManagementLocationCard
                                    key={node.id}
                                    name={node.name}
                                    location={
                                        nodeAncestors(
                                            node,
                                            data.nodes
                                        )
                                            .reverse()
                                            .map(
                                                (item) =>
                                                    item.name
                                            )
                                            .join(' / ') ||
                                        'Top-level location'
                                    }
                                    type={
                                        type?.name ||
                                        'Unknown type'
                                    }
                                    status={
                                        node.status ||
                                        'No status'
                                    }
                                    icon={
                                        kind === 'room'
                                            ? 'bed-outline'
                                            : kind === 'floor'
                                              ? 'layers-outline'
                                              : kind ===
                                                  'building'
                                                ? 'business-outline'
                                                : 'location-outline'
                                    }
                                    onEdit={
                                        isAdmin
                                            ? () =>
                                                  setEditor(
                                                      node
                                                  )
                                            : undefined
                                    }
                                    onDetails={() =>
                                        router.push({
                                            pathname:
                                                '/operations/details/room/[code]',
                                            params: {
                                                code: node.id,
                                            },
                                        })
                                    }
                                />
                            );
                        })}
                    {!data.nodes.length ? (
                        <EmptyText text="No locations yet. Add a building first, then its floors and rooms." />
                    ) : null}
                </>
            )}
        </>
    );
}

function EmptyText({ text }: { text: string }) {
    return (
        <Text className="bg-white rounded-2xl p-5 text-slate-500">{text}</Text>
    );
}
