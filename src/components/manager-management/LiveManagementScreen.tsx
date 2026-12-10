import OperationalSearchField from '@/components/OperationalSearchField';
import { useAuth } from '@/auth/AuthContext';
import HeaderChrome from '@/components/HeaderChrome';
import { HeaderLayout } from '@/components/HeaderMotion';
import ListRefreshButton from '@/components/manager-management/ListRefreshButton';
import ScrollHeaderFilters from '@/components/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';

import { ManagerHeader } from '@/components/manager-dashboard';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useRoomManagement } from '@/hooks/useRoomManagement';
import type { ManagedNode } from '@/types/roomManagement';
import {
    activeAssignment,
    effectiveGender,
    isResidentRole,
    isRoom,
    nodeAncestors,
    nodePath,
    nodeTypeKind,
} from '@/utils/room-management';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import BuildingNodeEditor from './BuildingNodeEditor';
import {
    ManagementLocationCard,
    ManagementResidentCard,
    ManagementRoomCard,
} from './ManagementCards';
import { accessError } from './managementError';
import { ManagementQueryState } from './ManagementFormControls';
import ManagementFilters from './ManagementFilters';
import { ManagementListTabs } from './ManagementListControls';
import RoomAssignmentEditor from './RoomAssignmentEditor';

type ManagementView = 'rooms' | 'residents' | 'locations';

export default function LiveManagementScreen() {
    const router = useRouter();
    const isAdmin = useAuth().hasRole('ADMIN');
    const query = useRoomManagement();
    const data = query.data;
    const [view, setView] = useState<ManagementView>('rooms');
    const [search, setSearch] = useState('');
    const searchTerm = useDebouncedValue(search, 300).trim().toLowerCase();
    const [blockId, setBlockId] = useState('');
    const [floorId, setFloorId] = useState('');
    const [editor, setEditor] = useState<ManagedNode | 'new' | null>(null);
    const [assigning, setAssigning] = useState(false);
    const rooms = data?.nodes.filter((node) => isRoom(node, data)) ?? [];
    const blocks =
        data?.nodes.filter((node) =>
            data.nodeTypes.some(
                (type) =>
                    type.id === node.nodeTypeId &&
                    nodeTypeKind(type, data.nodeTypes) === 'building'
            )
        ) ?? [];
    const floors =
        data?.nodes.filter(
            (node) =>
                data.nodeTypes.some(
                    (type) =>
                        type.id === node.nodeTypeId &&
                        nodeTypeKind(type, data.nodeTypes) === 'floor'
                ) &&
                (!blockId ||
                    nodeAncestors(node, data.nodes).some(
                        (ancestor) => ancestor.id === blockId
                    ))
        ) ?? [];
    const visibleRooms = data
        ? rooms.filter((node) => {
              const ancestors = nodeAncestors(node, data.nodes);
              return (
                  (!blockId || ancestors.some((item) => item.id === blockId)) &&
                  (!floorId || ancestors.some((item) => item.id === floorId)) &&
                  nodePath(node, data).toLowerCase().includes(searchTerm)
              );
          })
        : [];
    const residents =
        data?.users.filter(
            (user) =>
                isResidentRole(user.roles) &&
                `${user.fullName} ${user.email}`
                    .toLowerCase()
                    .includes(searchTerm)
        ) ?? [];
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Manage"
                        subtitle="Rooms, locations, and resident assignments"
                    />
                    <HeaderLayout
                        style={{
                            paddingHorizontal: 16,
                            paddingTop: 8,
                            paddingBottom: 8,
                            gap: 8,
                            backgroundColor: '#F4FAFD',
                        }}
                    >
                        <ManagementListTabs
                            value={view}
                            options={[
                                { value: 'rooms', label: 'Rooms' },
                                { value: 'residents', label: 'Residents' },
                                { value: 'locations', label: 'Locations' },
                            ]}
                            onChange={(item) => {
                                setView(item);
                                setSearch('');
                            }}
                        />
                        {data && !query.isError ? (
                            <OperationalSearchField
                                value={search}
                                onChangeText={setSearch}
                                placeholder={
                                    view === 'residents'
                                        ? 'Search resident name or email'
                                        : 'Search room or location'
                                }
                            />
                        ) : null}
                    </HeaderLayout>
                </HeaderChrome>
                <HeaderScrollView
                    stickyHeaderIndices={data && !query.isError ? [3] : []}
                    keyboardAware
                    className="px-4"
                    contentContainerStyle={{ paddingBottom: 36, gap: 14 }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View>
                        {data && !query.isError && view === 'rooms' ? (
                            <ScrollHeaderFilters>
                                <ManagementFilters
                                    blockId={blockId}
                                    floorId={floorId}
                                    blocks={blocks}
                                    floors={floors}
                                    onBlockChange={(id) => {
                                        setBlockId(id);
                                        setFloorId('');
                                    }}
                                    onFloorChange={setFloorId}
                                />
                            </ScrollHeaderFilters>
                        ) : null}
                    </View>
                    <ManagementQueryState
                        loading={query.isLoading}
                        error={query.isError}
                        errorMessage={accessError(query.error)}
                        retry={() => void query.refetch()}
                    />
                    {data && !query.isError ? (
                        <View className="flex-row gap-2">
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() => setAssigning(true)}
                                activeOpacity={0.7}
                                className="flex-1 min-h-12 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 items-center justify-center"
                            >
                                <View className="flex-row items-center justify-center gap-2">
                                    <Ionicons
                                        name="person-add-outline"
                                        size={18}
                                        color="#1D4ED8"
                                        accessible={false}
                                    />
                                    <Text
                                        className="text-sm font-bold text-blue-800 text-center shrink"
                                        style={{
                                            includeFontPadding: false,
                                        }}
                                    >
                                        Assign resident
                                    </Text>
                                </View>
                            </TouchableOpacity>
                            {isAdmin ? (
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    onPress={() => setEditor('new')}
                                    activeOpacity={0.7}
                                    className="flex-1 min-h-12 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 items-center justify-center"
                                >
                                    <View className="flex-row items-center justify-center gap-2">
                                        <Ionicons
                                            name="add-circle-outline"
                                            size={18}
                                            color="#1D4ED8"
                                            accessible={false}
                                        />
                                        <Text
                                            className="text-sm font-bold text-blue-800 text-center shrink"
                                            style={{
                                                includeFontPadding: false,
                                            }}
                                        >
                                            Add location
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    ) : null}
                    {data && !query.isError ? (
                        <View
                            nativeID="manage-refresh-row"
                            style={{ backgroundColor: '#F4FAFD' }}
                        >
                            <View className="flex-row items-center justify-between gap-2 py-1">
                                <Text className="font-bold text-lg text-slate-800 flex-1">
                                    {view === 'rooms'
                                        ? `Rooms (${visibleRooms.length})`
                                        : view === 'residents'
                                          ? `Residents (${residents.length})`
                                          : 'Buildings, floors, and rooms'}
                                </Text>
                                <ListRefreshButton
                                    busy={query.isFetching}
                                    onPress={() => void query.refetch()}
                                />
                            </View>
                        </View>
                    ) : null}
                    {data && !query.isError ? (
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
                                                                '/manager-details/room/[code]',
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
                                                            '/manager-details/student/[id]',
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
                                                                '/manager-details/room/[code]',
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
                    ) : null}
                </HeaderScrollView>
                {isAdmin && data && editor ? (
                    <BuildingNodeEditor
                        data={data}
                        node={editor === 'new' ? undefined : editor}
                        locationSheet
                        onClose={() => setEditor(null)}
                    />
                ) : null}
                {data && assigning ? (
                    <RoomAssignmentEditor
                        data={data}
                        manageSheet
                        onClose={() => setAssigning(false)}
                    />
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}

function EmptyText({ text }: { text: string }) {
    return (
        <Text className="bg-white rounded-2xl p-5 text-slate-500">{text}</Text>
    );
}
