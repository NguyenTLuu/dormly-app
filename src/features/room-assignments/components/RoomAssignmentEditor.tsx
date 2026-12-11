import { assignResident } from '@/features/room-assignments/room-assignment.api';
import { useAuth } from '@/providers/AuthProvider';
import { useRefreshRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import type {
    AssignResidentInput,
    RoomManagementData,
} from '@/features/rooms/room-management.types';
import {
    activeAssignment,
    effectiveGender,
    hasAssignmentCapacity,
    isResidentRole,
    isRoom,
    localDateTime,
    nodePath,
    parseAssignmentDate,
    roomAllowsAssignment,
} from '@/features/rooms/room-management.utils';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { toast } from 'sonner-native';
import {
    ManagementButton,
    ManagementChoice,
    ManagementInput,
    ManagementSheet,
} from '@/components/forms/ManagementFormControls';
import { roomAssignmentFailure } from '@/features/rooms/components/managementError';
import {
    editorBody,
    editorCaption,
    editorInput,
    RoomEditorNote,
    RoomEditorSection,
    RoomEditorSheet,
} from '@/features/rooms/components/RoomEditorPresentation';

export default function RoomAssignmentEditor({
    data,
    initialUserId,
    initialRoomId,
    roomDetail = false,
    residentDetail = false,
    manageSheet = false,
    onClose,
}: {
    data: RoomManagementData;
    initialUserId?: string;
    initialRoomId?: string;
    roomDetail?: boolean;
    residentDetail?: boolean;
    manageSheet?: boolean;
    onClose: () => void;
}) {
    const { session } = useAuth();
    const refresh = useRefreshRoomManagement();
    const [userId, setUserId] = useState(initialUserId || '');
    const [roomId, setRoomId] = useState(initialRoomId || '');
    const [mode, setMode] = useState('MANUAL');
    const [start, setStart] = useState(localDateTime().slice(0, 16));
    const [end, setEnd] = useState('');
    const [notes, setNotes] = useState('');
    const [contractUrl, setContractUrl] = useState('');
    const resident = data.users.find((item) => item.id === userId);
    const current = data.assignments.find(
        (item) => item.userId === userId && activeAssignment(item, data.asOf)
    );
    const currentRoom = data.nodes.find(
        (item) => item.id === current?.roomNodeId
    );
    const rooms = data.nodes.filter(
        (item) => isRoom(item, data) && roomAllowsAssignment(item)
    );
    const destinationId = roomDetail ? initialRoomId : roomId;
    const automatic = !roomDetail && mode === 'AUTO';
    const selectedRoom = rooms.find((item) => item.id === destinationId);
    const destination = roomDetail
        ? data.nodes.find((item) => item.id === destinationId)
        : undefined;
    const [failure, setFailure] = useState<ReturnType<
        typeof roomAssignmentFailure
    > | null>(null);
    const sending = useRef(false);
    const mutation = useMutation({
        mutationFn: (input: AssignResidentInput) =>
            assignResident(input, automatic),
        retry: false,
        onSuccess: async (assignment) => {
            await refresh();
            const room = data.nodes.find(
                (item) => item.id === assignment.roomNodeId
            );
            const scheduled = Date.parse(assignment.startDate) > Date.now();
            toast.success(
                scheduled
                    ? `Stay scheduled for ${room?.name || 'the selected room'}`
                    : `Assigned to ${room?.name || 'room'}`
            );
            onClose();
        },
        onError: async (error) => {
            const issue = roomAssignmentFailure(
                error,
                'Could not assign this resident'
            );
            setFailure(issue);
            toast.error(issue.message);
            await refresh();
        },
        onSettled: () => {
            sending.current = false;
        },
    });
    const startDate = automatic ? null : parseAssignmentDate(start);
    const endDate = end.trim() ? parseAssignmentDate(end) : undefined;
    let placementHint: string | undefined;
    if (
        selectedRoom &&
        resident &&
        selectedRoom.maxCapacity &&
        startDate &&
        endDate !== null &&
        (!endDate || endDate > startDate)
    ) {
        const policy = effectiveGender(selectedRoom, data);
        if (
            !hasAssignmentCapacity(
                data.assignments,
                selectedRoom.id,
                userId,
                startDate,
                endDate,
                selectedRoom.maxCapacity
            )
        ) {
            placementHint =
                'This room appears full for these dates. The server will verify availability.';
        } else if (
            policy &&
            policy !== 'MIXED' &&
            resident.gender &&
            resident.gender !== policy
        ) {
            placementHint =
                'The recorded gender may not match this room. The server will verify the placement.';
        }
    }

    const submit = () => {
        if (sending.current || mutation.isPending || failure?.outcomeUnknown)
            return;
        const effectiveStart = automatic ? localDateTime() : startDate;
        if (!resident?.isActive || !isResidentRole(resident.roles)) {
            toast.error('Choose an active resident account');
            return;
        }
        if (
            !effectiveStart ||
            endDate === null ||
            (endDate && endDate <= effectiveStart)
        ) {
            toast.error('Enter valid dates; end must be after start');
            return;
        }
        if (endDate && endDate <= localDateTime()) {
            toast.error('The assignment end must be in the future');
            return;
        }
        if (!automatic) {
            if (!selectedRoom) {
                toast.error(
                    roomDetail
                        ? 'This room is unavailable for assignments'
                        : 'Choose an available room'
                );
                return;
            }
            if (!selectedRoom.maxCapacity || selectedRoom.maxCapacity <= 0) {
                toast.error('Set the room capacity before assigning residents');
                return;
            }
            if (current?.roomNodeId === selectedRoom.id) {
                toast.error(
                    roomDetail
                        ? 'This resident already occupies this room.'
                        : 'This resident already occupies this room. Choose another room to move them.'
                );
                return;
            }
        }
        if (
            contractUrl.trim() &&
            !/^https?:\/\/\S+$/i.test(contractUrl.trim())
        ) {
            toast.error('Enter an http or https contract URL');
            return;
        }
        sending.current = true;
        setFailure(null);
        mutation.mutate({
            userId,
            ...(automatic ? {} : { roomNodeId: selectedRoom?.id }),
            startDate: effectiveStart,
            endDate: endDate || undefined,
            assignedBy: session?.email,
            notes: notes.trim() || undefined,
            contractUrl: contractUrl.trim() || undefined,
        });
    };

    const detailSheet = roomDetail || residentDetail || manageSheet;
    const variant = detailSheet ? 'everyday' : 'legacy';
    const inputPresentation = detailSheet
        ? {
              variant: 'everyday' as const,
              focusAppearance: 'border' as const,
              disabled: mutation.isPending,
              labelStyle: editorBody,
              helperTextStyle: editorCaption,
              style: editorInput,
          }
        : {};
    const residentField = (
        <ManagementChoice
            variant={variant}
            textStyle={detailSheet ? editorBody : undefined}
            label="Resident"
            value={userId}
            disabled={mutation.isPending || Boolean(initialUserId)}
            options={data.users
                .filter((item) => item.isActive && isResidentRole(item.roles))
                .map((item) => ({
                    value: item.id,
                    label: `${item.fullName} · ${item.email}`,
                }))}
            onChange={setUserId}
        />
    );
    const currentRoomNote = currentRoom ? (
        detailSheet ? (
            <RoomEditorNote warning>
                {currentRoom.id === destinationId
                    ? 'This resident already occupies this room.'
                    : `Current room: ${nodePath(currentRoom, data)}. Overlapping stays may end or be cancelled when the new stay is saved.`}
            </RoomEditorNote>
        ) : (
            <Text className="text-amber-700 bg-amber-50 p-3 rounded-xl">
                Current room: {nodePath(currentRoom, data)}. Overlapping stays
                may end or be cancelled when the new stay is saved.
            </Text>
        )
    ) : null;
    const methodField = (
        <ManagementChoice
            variant={variant}
            textStyle={detailSheet ? editorBody : undefined}
            columns={detailSheet ? 2 : undefined}
            label="Assignment method"
            value={mode}
            disabled={mutation.isPending}
            onChange={setMode}
            options={[
                { value: 'MANUAL', label: 'Choose a room' },
                { value: 'AUTO', label: 'Automatically assign' },
            ]}
        />
    );
    const roomField = !automatic ? (
        <ManagementChoice
            variant={variant}
            textStyle={detailSheet ? editorBody : undefined}
            label="Room"
            value={roomId}
            disabled={mutation.isPending}
            onChange={setRoomId}
            options={rooms.map((item) => ({
                value: item.id,
                label: `${nodePath(item, data)} · ${data.assignments.filter((assignment) => assignment.roomNodeId === item.id && activeAssignment(assignment, data.asOf)).length}/${item.maxCapacity ?? '—'} · ${effectiveGender(item, data) || 'Any gender'}`,
            }))}
        />
    ) : detailSheet ? (
        <RoomEditorNote>
            A compatible room is selected automatically. The assignment starts
            immediately.
        </RoomEditorNote>
    ) : (
        <Text className="text-slate-600">
            A compatible room is selected automatically using resident
            preferences. The assignment starts immediately.
        </Text>
    );
    const dateFields = (
        <>
            {!automatic ? (
                <ManagementInput
                    {...inputPresentation}
                    label={
                        detailSheet
                            ? 'Start date'
                            : 'Start (YYYY-MM-DD or YYYY-MM-DDTHH:mm)'
                    }
                    helperText={
                        detailSheet
                            ? 'YYYY-MM-DD or YYYY-MM-DDTHH:mm'
                            : undefined
                    }
                    value={start}
                    onChangeText={setStart}
                    autoCapitalize="none"
                />
            ) : null}
            <ManagementInput
                {...inputPresentation}
                label={
                    detailSheet
                        ? 'End date (optional)'
                        : 'End (optional, same format)'
                }
                helperText={
                    detailSheet && automatic
                        ? 'YYYY-MM-DD or YYYY-MM-DDTHH:mm'
                        : undefined
                }
                value={end}
                onChangeText={setEnd}
                autoCapitalize="none"
            />
        </>
    );
    const optionalFields = (
        <>
            <ManagementInput
                {...inputPresentation}
                label="Contract URL (optional)"
                value={contractUrl}
                onChangeText={setContractUrl}
                autoCapitalize="none"
                keyboardType="url"
            />
            <ManagementInput
                {...inputPresentation}
                label="Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                multiline
            />
        </>
    );

    const feedback = (
        <>
            {placementHint && !failure ? (
                <RoomEditorNote warning>{placementHint}</RoomEditorNote>
            ) : null}
            {failure ? (
                <RoomEditorNote warning>{failure.message}</RoomEditorNote>
            ) : null}
        </>
    );

    if (detailSheet) {
        return (
            <RoomEditorSheet
                title={
                    residentDetail ? 'Assign / change room' : 'Assign resident'
                }
                icon="person-add-outline"
                useButtonPalette={!residentDetail}
                onClose={onClose}
                busy={mutation.isPending}
                action={{
                    label: mutation.isPending
                        ? 'Assigning…'
                        : automatic
                          ? 'Auto assign'
                          : 'Assign resident',
                    onPress: submit,
                    disabled:
                        Boolean(failure?.outcomeUnknown) ||
                        (roomDetail && !selectedRoom),
                }}
            >
                {roomDetail ? (
                    <>
                        <RoomEditorNote warning={!selectedRoom}>
                            {destination
                                ? nodePath(destination, data)
                                : 'Room unavailable'}
                            {!selectedRoom
                                ? '\nThis room is unavailable for assignments.'
                                : null}
                        </RoomEditorNote>
                        <RoomEditorSection
                            title="Resident selection"
                            icon="person-outline"
                        >
                            {residentField}
                            {currentRoomNote}
                        </RoomEditorSection>
                    </>
                ) : (
                    <>
                        {residentDetail ? (
                            <>
                                <RoomEditorNote>
                                    {resident?.fullName || 'Resident'}
                                    {resident?.email
                                        ? ` · ${resident.email}`
                                        : ''}
                                </RoomEditorNote>
                                {currentRoomNote}
                            </>
                        ) : (
                            <RoomEditorSection
                                title="Resident selection"
                                icon="person-outline"
                            >
                                {residentField}
                                {currentRoomNote}
                            </RoomEditorSection>
                        )}
                        <RoomEditorSection
                            title="Room selection"
                            icon="bed-outline"
                        >
                            {methodField}
                            {roomField}
                        </RoomEditorSection>
                    </>
                )}
                <RoomEditorSection title="Stay dates" icon="calendar-outline">
                    {dateFields}
                    {feedback}
                </RoomEditorSection>
                <RoomEditorSection
                    title="Assignment details"
                    icon="document-text-outline"
                >
                    {optionalFields}
                </RoomEditorSection>
            </RoomEditorSheet>
        );
    }
    return (
        <ManagementSheet
            title="Assign resident to room"
            onClose={onClose}
            busy={mutation.isPending}
        >
            {residentField}
            {currentRoomNote}
            {methodField}
            {roomField}
            {dateFields}
            {feedback}
            {optionalFields}
            <ManagementButton
                colorFamily="blue"
                label={
                    mutation.isPending
                        ? 'Assigning...'
                        : mode === 'AUTO'
                          ? 'Automatically assign and save'
                          : 'Assign and save'
                }
                onPress={submit}
                disabled={
                    mutation.isPending || Boolean(failure?.outcomeUnknown)
                }
            />
        </ManagementSheet>
    );
}
