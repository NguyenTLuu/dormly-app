import { getAdminUsers } from '@/features/users/admin-user.api';
import { saveManagedNode } from '@/features/buildings/building-node.api';
import { useRefreshRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import type {
    ManagedNode,
    RoomGender,
    RoomManagementData,
} from '@/features/rooms/room-management.types';
import {
    effectiveGender,
    isRoom,
    nodeAncestors,
    nodePath,
    nodeTypeKind,
} from '@/features/rooms/room-management.utils';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from 'react-native';
import { toast } from 'sonner-native';
import {
    ManagementButton,
    ManagementChoice,
    ManagementInput,
    ManagementSheet,
} from '@/components/forms/ManagementFormControls';
import { managementError } from '@/features/rooms/components/managementError';
import {
    editorBody,
    editorInput,
    RoomEditorNote,
    RoomEditorSection,
    RoomEditorSheet,
} from '@/features/rooms/components/RoomEditorPresentation';

const roomStatusTones: Partial<Record<string, 'success' | 'info' | 'danger'>> =
    {
        ACTIVE: 'success',
        ENABLE: 'info',
        DISABLED: 'danger',
    };

export default function BuildingNodeEditor({
    data,
    node,
    roomDetail = false,
    locationSheet = false,
    onClose,
}: {
    data: RoomManagementData;
    node?: ManagedNode;
    roomDetail?: boolean;
    locationSheet?: boolean;
    onClose: () => void;
}) {
    const refresh = useRefreshRoomManagement();
    const [name, setName] = useState(node?.name || '');
    const [description, setDescription] = useState(node?.description || '');
    const [typeId, setTypeId] = useState(
        node?.nodeTypeId ||
            data.nodeTypes.find(
                (type) => nodeTypeKind(type, data.nodeTypes) === 'room'
            )?.id ||
            data.nodeTypes[0]?.id ||
            ''
    );
    const [parentId, setParentId] = useState(node?.parentId || '');
    const [capacity, setCapacity] = useState(
        node?.maxCapacity?.toString() || ''
    );
    const [gender, setGender] = useState(node?.genderPolicy || 'INHERIT');
    const [status, setStatus] = useState(
        node?.status ||
            (data.nodeTypes.some(
                (item) =>
                    item.id === typeId &&
                    nodeTypeKind(item, data.nodeTypes) === 'room'
            )
                ? 'ACTIVE'
                : 'ENABLE')
    );
    const type = data.nodeTypes.find((item) => item.id === typeId);
    const room = type ? nodeTypeKind(type, data.nodeTypes) === 'room' : false;
    const parentLevel = Math.max(
        ...data.nodeTypes
            .filter((item) => item.level < (type?.level ?? 0))
            .map((item) => item.level)
    );
    const needsParent = Number.isFinite(parentLevel);
    const parents = data.nodes.filter(
        (item) =>
            item.id !== node?.id &&
            !nodeAncestors(item, data.nodes).some(
                (ancestor) => ancestor.id === node?.id
            ) &&
            data.nodeTypes.find((candidate) => candidate.id === item.nodeTypeId)
                ?.level === parentLevel
    );
    const mutation = useMutation({
        mutationFn: async () => {
            if (node && gender !== (node.genderPolicy || 'INHERIT')) {
                const users = await getAdminUsers();
                const nextData = {
                    ...data,
                    nodes: data.nodes.map((item) =>
                        item.id === node.id
                            ? {
                                  ...item,
                                  genderPolicy:
                                      gender === 'INHERIT'
                                          ? null
                                          : (gender as RoomGender),
                              }
                            : item
                    ),
                };
                const incompatible = data.assignments.some((assignment) => {
                    if (
                        assignment.endDate &&
                        new Date(assignment.endDate).getTime() <= data.asOf
                    )
                        return false;
                    const assignedRoom = nextData.nodes.find(
                        (item) => item.id === assignment.roomNodeId
                    );
                    const resident = users.find(
                        (item) => item.id === assignment.userId
                    );
                    const policy = assignedRoom
                        ? effectiveGender(assignedRoom, nextData)
                        : null;
                    const affected =
                        assignedRoom &&
                        (assignedRoom.id === node.id ||
                            nodeAncestors(assignedRoom, nextData.nodes).some(
                                (ancestor) => ancestor.id === node.id
                            ));
                    return (
                        affected &&
                        policy &&
                        policy !== 'MIXED' &&
                        resident?.gender &&
                        resident.gender !== policy
                    );
                });
                if (incompatible) {
                    throw new Error(
                        'This policy conflicts with current or scheduled residents'
                    );
                }
            }
            return saveManagedNode(
                {
                    name: name.trim(),
                    description: description.trim(),
                    nodeTypeId: typeId,
                    parentId: parentId || null,
                    maxCapacity: capacity.trim() ? Number(capacity) : null,
                    genderPolicy:
                        gender === 'INHERIT' ? null : (gender as RoomGender),
                    status,
                },
                node?.id
            );
        },
        onSuccess: async () => {
            await refresh();
            toast.success(node ? 'Location updated' : 'Location created');
            onClose();
        },
        onError: (error) =>
            toast.error(
                error instanceof Error && !('response' in error)
                    ? error.message
                    : managementError(error, 'Could not save this location')
            ),
    });
    const submit = () => {
        if (
            !name.trim() ||
            !typeId ||
            (needsParent && !parents.some((item) => item.id === parentId))
        ) {
            toast.error('Enter a name, type, and valid parent location');
            return;
        }
        const parsedCapacity = Number(capacity);
        if (
            (room || capacity.trim()) &&
            (!Number.isSafeInteger(parsedCapacity) || parsedCapacity <= 0)
        ) {
            toast.error('Capacity must be a positive whole number');
            return;
        }
        const occupied = node
            ? data.assignments.filter(
                  (item) =>
                      item.roomNodeId === node.id &&
                      (!item.endDate ||
                          new Date(item.endDate).getTime() > data.asOf)
              ).length
            : 0;
        if (
            room &&
            parsedCapacity < Math.max(occupied, node?.currentOccupancy ?? 0)
        ) {
            toast.error(
                'Capacity cannot be lower than existing or reserved occupancy'
            );
            return;
        }
        mutation.mutate();
    };
    const detailSheet = roomDetail || locationSheet;
    const inputPresentation = detailSheet
        ? {
              variant: 'everyday' as const,
              focusAppearance: 'border' as const,
              disabled: mutation.isPending,
              labelStyle: editorBody,
              style: editorInput,
          }
        : {};
    const nameField = (
        <ManagementInput
            {...inputPresentation}
            label="Name"
            value={name}
            onChangeText={setName}
            maxLength={255}
        />
    );
    const capacityField = (
        <ManagementInput
            {...inputPresentation}
            label={room ? 'Room capacity' : 'Capacity (optional)'}
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="number-pad"
        />
    );
    const descriptionField = (
        <ManagementInput
            {...inputPresentation}
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={5000}
        />
    );
    const genderField = (
        <ManagementChoice
            variant={detailSheet ? 'everyday' : 'legacy'}
            textStyle={detailSheet ? editorBody : undefined}
            disabled={detailSheet && mutation.isPending}
            columns={detailSheet ? 2 : undefined}
            label="Gender policy"
            value={gender}
            onChange={setGender}
            options={[
                { value: 'INHERIT', label: 'Inherit from parent' },
                { value: 'MALE', label: 'Male' },
                { value: 'FEMALE', label: 'Female' },
                { value: 'MIXED', label: 'Mixed' },
            ]}
        />
    );
    const statusField = (
        <ManagementChoice
            variant={detailSheet ? 'everyday' : 'legacy'}
            textStyle={detailSheet ? editorBody : undefined}
            disabled={detailSheet && mutation.isPending}
            columns={detailSheet ? 3 : undefined}
            label="Status"
            value={status}
            onChange={setStatus}
            options={Array.from(
                new Set([
                    room ? 'ACTIVE' : 'ENABLE',
                    'DISABLED',
                    ...(node?.status ? [node.status] : []),
                ])
            ).map((value) => ({
                value,
                label: value,
                tone: detailSheet
                    ? roomStatusTones[value.toUpperCase()]
                    : undefined,
            }))}
        />
    );
    const typeField = (
        <ManagementChoice
            variant={detailSheet ? 'everyday' : 'legacy'}
            columns={detailSheet && data.nodeTypes.length <= 4 ? 2 : undefined}
            textStyle={detailSheet ? editorBody : undefined}
            label="Location type"
            value={typeId}
            options={data.nodeTypes.map((item) => ({
                value: item.id,
                label: item.name,
            }))}
            disabled={Boolean(node) || mutation.isPending}
            onChange={(value) => {
                setTypeId(value);
                setParentId('');
                const selected = data.nodeTypes.find(
                    (item) => item.id === value
                );
                setStatus(
                    selected &&
                        nodeTypeKind(selected, data.nodeTypes) === 'room'
                        ? 'ACTIVE'
                        : 'ENABLE'
                );
            }}
        />
    );
    const parentField = needsParent ? (
        <ManagementChoice
            variant={detailSheet ? 'everyday' : 'legacy'}
            textStyle={detailSheet ? editorBody : undefined}
            label="Parent location"
            value={parentId}
            options={parents.map((item) => ({
                value: item.id,
                label: nodePath(item, data),
            }))}
            disabled={Boolean(node) || mutation.isPending}
            onChange={setParentId}
        />
    ) : null;
    if (detailSheet) {
        return (
            <RoomEditorSheet
                title={
                    roomDetail
                        ? 'Edit room'
                        : node
                          ? 'Edit location'
                          : 'Add location'
                }
                icon={node ? 'create-outline' : 'add-outline'}
                useButtonPalette={!roomDetail}
                onClose={onClose}
                busy={mutation.isPending}
                action={{
                    label: mutation.isPending
                        ? 'Saving…'
                        : roomDetail
                          ? 'Save room'
                          : node
                            ? 'Save location'
                            : 'Add location',
                    onPress: submit,
                    disabled: !data.nodeTypes.length,
                }}
            >
                {node ? (
                    <RoomEditorNote>
                        {nodePath(node, data)}
                        {type ? ` · ${type.name}` : ''}
                    </RoomEditorNote>
                ) : (
                    <RoomEditorSection
                        title="Location hierarchy"
                        icon="layers-outline"
                    >
                        {typeField}
                        {parentField}
                    </RoomEditorSection>
                )}
                <RoomEditorSection
                    title={roomDetail ? 'Room details' : 'Location details'}
                    icon={roomDetail ? 'bed-outline' : 'location-outline'}
                >
                    {nameField}
                    {capacityField}
                    {descriptionField}
                </RoomEditorSection>
                <RoomEditorSection
                    title={roomDetail ? 'Room policies' : 'Location policies'}
                    icon="options-outline"
                >
                    {genderField}
                    {statusField}
                </RoomEditorSection>
            </RoomEditorSheet>
        );
    }
    return (
        <ManagementSheet
            title={node ? `Edit ${node.name}` : 'Add building, floor, or room'}
            onClose={onClose}
            busy={mutation.isPending}
        >
            {nameField}
            {typeField}
            {parentField}
            {capacityField}
            {genderField}
            {statusField}
            {descriptionField}
            {node && isRoom(node, data) ? (
                <Text className="text-slate-500 text-sm">
                    Occupancy is maintained by room assignments.
                </Text>
            ) : null}
            <ManagementButton
                colorFamily="blue"
                label={mutation.isPending ? 'Saving...' : 'Save location'}
                onPress={submit}
                disabled={mutation.isPending || !data.nodeTypes.length}
            />
        </ManagementSheet>
    );
}
