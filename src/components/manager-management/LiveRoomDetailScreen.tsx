import { useAuth } from '@/auth/AuthContext';
import HeaderChrome from '@/components/HeaderChrome';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { deleteManagedNode } from '@/api/roomManagementApi';
import { ManagerHeader } from '@/components/manager-dashboard';
import {
    useRefreshRoomManagement,
    useRoomManagement,
} from '@/hooks/useRoomManagement';
import {
    activeAssignment,
    isRoom,
    nodeTypeKind,
} from '@/utils/room-management';
import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import BuildingNodeEditor from './BuildingNodeEditor';
import RoomAssignmentEditor from './RoomAssignmentEditor';
import ResidentAssignments from './ResidentAssignments';
import {
    ManagementConfirm,
    ManagementQueryState,
} from './ManagementFormControls';
import { accessError, managementError } from './managementError';
import {
    RoomSummary,
    RoomActions,
    RoomResidentsHeader,
} from './RoomDetailPresentation';

import LocationDetailContent from './LocationDetailContent';

export default function LiveRoomDetailScreen() {
    const { code } = useLocalSearchParams<{ code: string }>();
    const router = useRouter();
    const isAdmin = useAuth().hasRole('ADMIN');
    const query = useRoomManagement();
    const refresh = useRefreshRoomManagement();
    const data = query.data;
    const node = data?.nodes.find((item) => item.id === code);
    const room = Boolean(node && data && isRoom(node, data));
    const nodeType = data?.nodeTypes.find(
        (type) => type.id === node?.nodeTypeId
    );
    const kind =
        nodeType && data ? nodeTypeKind(nodeType, data.nodeTypes) : undefined;
    const subtitle = room
        ? 'Room information and assignments'
        : kind === 'building'
          ? 'Building details and floors'
          : kind === 'floor'
            ? 'Floor details and rooms'
            : 'Location details';
    const [editing, setEditing] = useState(false);
    const [assigning, setAssigning] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [history, setHistory] = useState(false);
    const assignments =
        data?.assignments.filter((item) => item.roomNodeId === node?.id) ?? [];
    const current = assignments.filter((item) =>
        activeAssignment(item, data?.asOf)
    );
    const children =
        data?.nodes.filter((item) => item.parentId === node?.id) ?? [];
    const canDelete =
        !children.length &&
        !assignments.length &&
        !(node?.currentOccupancy && node.currentOccupancy > 0);
    const remove = useMutation({
        mutationFn: () => {
            if (!isAdmin || !node || !canDelete)
                throw new Error('You cannot delete this location.');
            return deleteManagedNode(node.id);
        },
        onSuccess: async () => {
            setDeleting(false);
            await refresh();
            toast.success('Location deleted');
            router.back();
        },
        onError: (error) =>
            toast.error(
                managementError(error, 'Could not delete this location')
            ),
    });
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title={node?.name || 'Location Detail'}
                        subtitle={subtitle}
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 36, gap: 14 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={query.isRefetching}
                            onRefresh={() => void query.refetch()}
                            tintColor="#2563EB"
                        />
                    }
                >
                    <ManagementQueryState
                        loading={query.isLoading}
                        error={query.isError}
                        errorMessage={accessError(query.error)}
                        retry={() => void query.refetch()}
                    />
                    {!query.isLoading && !query.isError && !node ? (
                        <Text className="text-slate-600 bg-white p-5 rounded-2xl">
                            Location not found.
                        </Text>
                    ) : null}
                    {node && data ? (
                        <>
                            {room ? (
                                <>
                                    <RoomSummary
                                        node={node}
                                        data={data}
                                        occupied={current.length}
                                    />
                                    <RoomActions
                                        canDelete={canDelete}
                                        onEdit={
                                            isAdmin
                                                ? () => setEditing(true)
                                                : undefined
                                        }
                                        onAssign={() => setAssigning(true)}
                                        onDelete={
                                            isAdmin
                                                ? () => setDeleting(true)
                                                : undefined
                                        }
                                    />
                                </>
                            ) : (
                                <LocationDetailContent
                                    node={node}
                                    data={data}
                                    locations={children}
                                    canDelete={canDelete}
                                    onEdit={
                                        isAdmin
                                            ? () => setEditing(true)
                                            : undefined
                                    }
                                    onDelete={
                                        isAdmin
                                            ? () => setDeleting(true)
                                            : undefined
                                    }
                                    onOpenChild={(id) =>
                                        router.push({
                                            pathname:
                                                '/manager-details/room/[code]',
                                            params: { code: id },
                                        })
                                    }
                                />
                            )}
                            {room && children.length ? (
                                <View className="bg-white rounded-2xl p-4 gap-3">
                                    <Text className="text-slate-800 font-bold">
                                        Child locations
                                    </Text>
                                    {children.map((child) => (
                                        <TouchableOpacity
                                            key={child.id}
                                            onPress={() =>
                                                router.push({
                                                    pathname:
                                                        '/manager-details/room/[code]',
                                                    params: { code: child.id },
                                                })
                                            }
                                        >
                                            <Text className="text-blue-600 font-semibold">
                                                {child.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ) : null}
                            {room ? (
                                <>
                                    <RoomResidentsHeader
                                        history={history}
                                        count={
                                            history
                                                ? assignments.length
                                                : current.length
                                        }
                                        onToggle={() => setHistory(!history)}
                                    />
                                    <ResidentAssignments
                                        presentation="compact"
                                        groupedCards
                                        historyCards
                                        currentRoomId={node.id}
                                        data={data}
                                        assignments={
                                            history ? assignments : current
                                        }
                                    />
                                </>
                            ) : null}
                        </>
                    ) : null}
                </HeaderScrollView>
                {isAdmin && node && data && editing ? (
                    <BuildingNodeEditor
                        data={data}
                        node={node}
                        roomDetail={room}
                        locationSheet={!room}
                        onClose={() => setEditing(false)}
                    />
                ) : null}
                {node && data && assigning ? (
                    <RoomAssignmentEditor
                        data={data}
                        initialRoomId={node.id}
                        roomDetail={room}
                        onClose={() => setAssigning(false)}
                    />
                ) : null}
                {isAdmin && node && deleting ? (
                    <ManagementConfirm
                        title="Delete location?"
                        message={`Delete ${node.name}? This action removes the location from the database.`}
                        destructive
                        busy={remove.isPending}
                        onConfirm={() => remove.mutate()}
                        onCancel={() => setDeleting(false)}
                    />
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}
