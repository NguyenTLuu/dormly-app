import { DormlyColors, DormlyLayout, DormlySpacing } from '@/theme/theme';
import OperationalSearchField from '@/components/OperationalSearchField';
import { useAuth } from '@/providers/AuthProvider';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderLayout } from '@/components/layout/header/HeaderMotion';
import ListRefreshButton from '@/components/manager-management/ListRefreshButton';
import ScrollHeaderFilters from '@/components/layout/header/ScrollHeaderFilters';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { ManagerHeader } from '@/components/manager-dashboard';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import type { ManagedNode } from '@/features/rooms/room-management.types';
import {
    isResidentRole,
    isRoom,
    nodeAncestors,
    nodePath,
    nodeTypeKind,
} from '@/features/rooms/room-management.utils';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import BuildingNodeEditor from '@/features/buildings/components/BuildingNodeEditor';
import { ManagementResults, type ManagementView } from '@/features/rooms/components/ManagementResults';
import { accessError } from '@/features/rooms/components/managementError';
import { ManagementQueryState } from '@/components/manager-management/ManagementFormControls';
import ManagementFilters from '@/features/rooms/components/ManagementFilters';
import { ManagementListTabs } from '@/components/manager-management/ManagementListControls';
import RoomAssignmentEditor from '@/features/room-assignments/components/RoomAssignmentEditor';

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
                            paddingHorizontal: DormlyLayout.screen,
                            paddingTop: DormlySpacing[8],
                            paddingBottom: DormlySpacing[8],
                            gap: 8,
                            backgroundColor: DormlyColors.background.screen,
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
                            style={{ backgroundColor: DormlyColors.background.screen }}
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
                        <ManagementResults
                            data={data}
                            view={view}
                            visibleRooms={visibleRooms}
                            residents={residents}
                            searchTerm={searchTerm}
                            isAdmin={isAdmin}
                            router={router}
                            setEditor={setEditor}
                        />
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
