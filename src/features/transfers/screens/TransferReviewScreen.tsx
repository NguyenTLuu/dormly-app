import { transferKeys } from '@/features/transfers/transfers.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { getManagerTransfer } from '@/features/transfers/manager-transfer.api';
import { useTransferReviewMutation, type TransferCommand } from '@/features/transfers/hooks/useTransferReviewMutation';
import ActionButton from '@/components/ui/ActionButton';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import FormField from '@/components/forms/FormField';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { DetailTextBlock } from '@/features/tickets/components/TicketDetailSections';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { ManagerHeader } from '@/components/manager-dashboard';
import {
    ManagementConfirm,
    ManagementQueryState,
} from '@/components/manager-management/ManagementFormControls';
import { accessError } from '@/features/rooms/components/managementError';
import { DormlyColors, DormlyTypography } from '@/theme/theme';
import {
    useRefreshRoomManagement,
    useRoomManagement,
} from '@/features/rooms/hooks/useRoomManagement';
import {
    activeAssignment,
    isRoom,
    nodePath,
    roomAllowsAssignment,
} from '@/features/rooms/room-management.utils';
import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { toast } from 'sonner-native';
import {
    DestinationRooms,
    ReviewActions,
    ReviewCard,
    ReviewFact,
    ReviewHeading,
} from '@/features/transfers/components/TransferReviewPresentation';

export default function TransferReviewScreen() {
    const scope = queryScope(useAuth().session);
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const queryClient = useQueryClient();
    const refreshRooms = useRefreshRoomManagement();
    const transfer = useQuery({
        queryKey: transferKeys.managerDetail(id, scope),
        queryFn: () => getManagerTransfer(id),
        enabled: Boolean(id),
    });
    const management = useRoomManagement();
    const [roomId, setRoomId] = useState('');
    const [note, setNote] = useState('');
    const [confirm, setConfirm] = useState<TransferCommand | null>(null);
    const sending = useRef(false);
    const data = management.data;
    const request = transfer.data;
    const resident = data?.users.find((item) => item.id === request?.userId);
    const fromRoom = data?.nodes.find(
        (item) => item.id === request?.fromRoomId
    );
    const current = data?.assignments.find(
        (item) =>
            item.userId === request?.userId && activeAssignment(item, data.asOf)
    );
    const currentRoom = data?.nodes.find(
        (item) => item.id === current?.roomNodeId
    );
    const selectedRoom = data?.nodes.find((item) => item.id === roomId);
    const destination = data?.nodes.find(
        (item) => item.id === request?.toRoomId
    );
    const executionLabel = request && transferExecutionLabel(request);
    const canMoveResident = Boolean(resident?.isActive);
    const canExecute =
        request?.status === 'APPROVED' &&
        (request.executionStatus == null ||
            request.executionStatus === 'WAITING' ||
            request.executionStatus === 'FAILED');
    const roomOptions =
        data?.nodes
            .filter(
                (item) =>
                    item.id !== request?.fromRoomId &&
                    isRoom(item, data) &&
                    roomAllowsAssignment(item)
            )
            .map((item) => ({
                value: item.id,
                label: `${nodePath(item, data)} · ${
                    data.assignments.filter(
                        (assignment) =>
                            assignment.roomNodeId === item.id &&
                            activeAssignment(assignment, data.asOf)
                    ).length
                }/${item.maxCapacity ?? '—'}`,
            })) ?? [];
    const selectedRoomIsAvailable = roomOptions.some(
        (room) => room.value === roomId
    );
    const refresh = async () => {
        await Promise.all([transfer.refetch(), management.refetch()]);
    };
    const mutation = useTransferReviewMutation({
        id,
        scope,
        queryClient,
        refreshRooms,
        setConfirm,
        setRoomId,
        releaseSending: () => {
            sending.current = false;
        },
    });
    const busy = mutation.isPending || transfer.isError || management.isError;

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="Transfer Review"
                        onBack={() => router.back()}
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    className="mt-2 px-4"
                    contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={
                                transfer.isRefetching || management.isRefetching
                            }
                            onRefresh={() => void refresh()}
                        />
                    }
                >
                    <ManagementQueryState
                        loading={transfer.isLoading || management.isLoading}
                        error={transfer.isError || management.isError}
                        errorMessage={accessError(
                            transfer.error ?? management.error
                        )}
                        retry={() => void refresh()}
                    />
                    {request && data ? (
                        <>
                            <ReviewCard>
                                <View className="flex-row items-start gap-dormly-8">
                                    <View
                                        style={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: 20,
                                            backgroundColor:
                                                DormlyColors.selection
                                                    .background,
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <Ionicons
                                            name="person-outline"
                                            size={24}
                                            color={DormlyColors.action.primary}
                                            accessible={false}
                                        />
                                    </View>
                                    <View className="min-w-0 flex-1 gap-dormly-4">
                                        <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                                            <Text
                                                style={[
                                                    DormlyTypography.body,
                                                    {
                                                        color: DormlyColors.text
                                                            .primary,
                                                        fontWeight: '700',
                                                        flexShrink: 1,
                                                    },
                                                ]}
                                            >
                                                {resident?.fullName ||
                                                    'Resident'}
                                            </Text>
                                            <DomainStatusBadge
                                                domain="transfer"
                                                value={request.status}
                                            />
                                        </View>
                                        <Text
                                            style={[
                                                DormlyTypography.caption,
                                                {
                                                    color: DormlyColors.text
                                                        .secondary,
                                                },
                                            ]}
                                        >
                                            {resident?.email || request.userId}
                                        </Text>
                                    </View>
                                </View>
                                <View
                                    style={{
                                        height: 1,
                                        backgroundColor:
                                            DormlyColors.border.decorative,
                                    }}
                                />
                                <View className="gap-dormly-8">
                                    <ReviewFact
                                        icon="business-outline"
                                        label="From room"
                                        value={
                                            fromRoom
                                                ? nodePath(fromRoom, data)
                                                : request.fromRoomId ||
                                                  'Unknown room'
                                        }
                                    />
                                    <ReviewFact
                                        icon="location-outline"
                                        label="Current room"
                                        value={
                                            currentRoom
                                                ? nodePath(currentRoom, data)
                                                : 'No current room'
                                        }
                                    />
                                    <ReviewFact
                                        icon="calendar-outline"
                                        label="Requested"
                                        value={formatDate(request.createdAt)}
                                    />
                                </View>
                            </ReviewCard>
                            <DetailTextBlock
                                title="Resident reason"
                                icon="chatbubble-outline"
                                text={request.reason || 'No reason provided'}
                                style={{ marginBottom: 0 }}
                            />
                            {request.status === 'PENDING' ? (
                                <ReviewCard>
                                    <ReviewHeading
                                        icon="checkbox-outline"
                                        title="Decision"
                                        subtitle="Choose a destination to move now, or approve and choose a room later."
                                    />
                                    <DestinationRooms
                                        value={roomId}
                                        onChange={setRoomId}
                                        disabled={busy || !canMoveResident}
                                        options={roomOptions}
                                    />
                                    {!canMoveResident ? (
                                        <Text className="text-slate-600">
                                            This request needs an active
                                            resident account before it can be
                                            approved.
                                        </Text>
                                    ) : null}
                                    {roomId ? (
                                        <ActionButton
                                            size="compact"
                                            variant="outline"
                                            label="Clear destination"
                                            disabled={busy}
                                            onPress={() => setRoomId('')}
                                        />
                                    ) : null}
                                    <FormField
                                        label="Review note (required for rejection)"
                                        focusAppearance="border"
                                        value={note}
                                        onChangeText={setNote}
                                        editable={!mutation.isPending}
                                        placeholder="Enter a reason for rejection..."
                                        labelStyle={{
                                            ...DormlyTypography.fieldLabel,
                                            fontWeight: '600',
                                        }}
                                        style={{
                                            ...DormlyTypography.supporting,
                                            minHeight: 72,
                                        }}
                                        multiline
                                    />
                                    <ReviewActions>
                                        <ActionButton
                                            size="standard"
                                            variant="secondary"
                                            style={{
                                                minHeight: 48,
                                                paddingVertical: 8,
                                                paddingHorizontal: 12,
                                            }}
                                            textStyle={{
                                                ...DormlyTypography.supporting,
                                                fontWeight: '600',
                                            }}
                                            icon={(color) => (
                                                <Ionicons
                                                    name="checkmark-outline"
                                                    size={20}
                                                    color={color}
                                                    accessible={false}
                                                />
                                            )}
                                            label={
                                                roomId
                                                    ? 'Approve & move'
                                                    : 'Approve for later'
                                            }
                                            disabled={
                                                busy ||
                                                !canMoveResident ||
                                                Boolean(
                                                    roomId &&
                                                    !selectedRoomIsAvailable
                                                )
                                            }
                                            onPress={() =>
                                                setConfirm({
                                                    action: 'approve',
                                                    note: note.trim(),
                                                    roomId: roomId || undefined,
                                                })
                                            }
                                        />
                                        <ActionButton
                                            size="standard"
                                            variant="outline"
                                            icon={() => (
                                                <Ionicons
                                                    name="close-outline"
                                                    size={20}
                                                    color={
                                                        mutation.isPending
                                                            ? DormlyColors
                                                                  .action
                                                                  .onDisabled
                                                            : DormlyColors
                                                                  .status
                                                                  .onDanger
                                                    }
                                                    accessible={false}
                                                />
                                            )}
                                            textStyle={{
                                                ...DormlyTypography.supporting,
                                                fontWeight: '600',
                                                color: mutation.isPending
                                                    ? DormlyColors.action
                                                          .onDisabled
                                                    : DormlyColors.status
                                                          .onDanger,
                                            }}
                                            style={({ pressed }) => ({
                                                minHeight: 48,
                                                paddingVertical: 8,
                                                paddingHorizontal: 12,
                                                borderWidth: 0,
                                                backgroundColor:
                                                    mutation.isPending
                                                        ? DormlyColors.action
                                                              .disabled
                                                        : pressed
                                                          ? '#FECACA'
                                                          : DormlyColors.status
                                                                .danger,
                                            })}
                                            label="Reject"
                                            disabled={busy}
                                            onPress={() => {
                                                if (!note.trim())
                                                    return toast.error(
                                                        'Enter a rejection reason.'
                                                    );
                                                setConfirm({
                                                    action: 'reject',
                                                    note: note.trim(),
                                                });
                                            }}
                                        />
                                    </ReviewActions>
                                </ReviewCard>
                            ) : (
                                <ReviewCard>
                                    <ReviewHeading
                                        icon="checkmark-done-outline"
                                        title="Review outcome"
                                    />
                                    <Text className="text-slate-600">
                                        Reviewed by{' '}
                                        {request.reviewedBy || 'Staff'} ·{' '}
                                        {formatDate(request.reviewedAt)}
                                    </Text>
                                    {request.reviewNote ? (
                                        <Text className="text-slate-700">
                                            {request.reviewNote}
                                        </Text>
                                    ) : null}
                                    {executionLabel ? (
                                        <>
                                            <ReviewFact
                                                icon="swap-horizontal-outline"
                                                label="Room transfer"
                                                value={executionLabel}
                                            />
                                            <ReviewFact
                                                icon="bed-outline"
                                                label="Destination"
                                                value={
                                                    destination
                                                        ? nodePath(
                                                              destination,
                                                              data
                                                          )
                                                        : request.toRoomId
                                                          ? 'Room name unavailable'
                                                          : 'Not selected'
                                                }
                                            />
                                            {request.executedAt ? (
                                                <ReviewFact
                                                    icon="time-outline"
                                                    label="Last attempt"
                                                    value={formatDate(
                                                        request.executedAt
                                                    )}
                                                />
                                            ) : null}
                                            {request.executionStatus ===
                                            'FAILED' ? (
                                                <DetailTextBlock
                                                    title="Why the transfer failed"
                                                    icon="alert-circle-outline"
                                                    text={
                                                        request.failureReason ||
                                                        request.failureCode ||
                                                        'The server did not report a reason.'
                                                    }
                                                />
                                            ) : null}
                                        </>
                                    ) : null}
                                    {canExecute ? (
                                        <>
                                            <DestinationRooms
                                                value={
                                                    roomId ||
                                                    request.toRoomId ||
                                                    ''
                                                }
                                                onChange={setRoomId}
                                                disabled={
                                                    busy || !canMoveResident
                                                }
                                                options={roomOptions}
                                            />
                                            <ActionButton
                                                size="standard"
                                                label={
                                                    request.executionStatus ===
                                                    'FAILED'
                                                        ? 'Retry transfer'
                                                        : 'Execute transfer'
                                                }
                                                disabled={
                                                    busy ||
                                                    !canMoveResident ||
                                                    (!roomId &&
                                                        !request.toRoomId) ||
                                                    Boolean(
                                                        roomId &&
                                                        !selectedRoomIsAvailable
                                                    )
                                                }
                                                onPress={() =>
                                                    setConfirm({
                                                        action: 'execute',
                                                        roomId:
                                                            roomId || undefined,
                                                    })
                                                }
                                            />
                                        </>
                                    ) : null}
                                </ReviewCard>
                            )}
                        </>
                    ) : null}
                </HeaderScrollView>
                {confirm ? (
                    <ManagementConfirm
                        title={
                            confirm.action === 'reject'
                                ? 'Reject transfer?'
                                : confirm.action === 'execute'
                                  ? 'Execute transfer?'
                                  : 'Approve transfer?'
                        }
                        message={
                            confirm.action === 'reject'
                                ? `Reject this request with reason: ${confirm.note}`
                                : confirm.action === 'approve' &&
                                    !confirm.roomId
                                  ? 'Approve this request now and choose a destination later?'
                                  : `Attempt to move ${resident?.fullName || 'this resident'} to ${selectedRoom?.name || destination?.name || 'the selected room'}?`
                        }
                        onConfirm={() => {
                            if (
                                busy ||
                                sending.current ||
                                (confirm.action !== 'reject' &&
                                    !canMoveResident)
                            )
                                return;
                            sending.current = true;
                            mutation.mutate(confirm);
                        }}
                        onCancel={() => setConfirm(null)}
                        busy={mutation.isPending}
                        destructive={confirm.action === 'reject'}
                    />
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}

function formatDate(value?: string | null) {
    if (!value) return 'Unknown date';
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toLocaleString() : value;
}
