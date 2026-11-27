import {
    getManagerTransfer,
    reviewManagerTransfer,
} from '@/api/managerRequestsApi';
import { assignResident, getRoomManagementData } from '@/api/roomManagementApi';
import { useAuth } from '@/auth/AuthContext';
import ActionButton from '@/components/ActionButton';
import DomainStatusBadge from '@/components/DomainStatusBadge';
import FormField from '@/components/FormField';
import HeaderChrome from '@/components/HeaderChrome';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { ManagerHeader } from '@/components/manager-dashboard';
import {
    ManagementConfirm,
    ManagementQueryState,
} from '@/components/manager-management/ManagementFormControls';
import { managementError } from '@/components/manager-management/managementError';
import { DormlyColors, DormlyTypography } from '@/constants/theme';
import {
    useRefreshRoomManagement,
    useRoomManagement,
} from '@/hooks/useRoomManagement';
import {
    activeAssignment,
    isRoom,
    localDateTime,
    nodePath,
    roomAllowsAssignment,
} from '@/utils/room-management';
import { transferDestinationError } from '@/utils/transfer-review';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { toast } from 'sonner-native';
import {
    DestinationRooms,
    ReviewActions,
    ReviewCard,
    ReviewFact,
    ReviewHeading,
} from './TransferReviewPresentation';

type Action = 'approve' | 'reject';

export default function TransferReviewScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { session } = useAuth();
    const queryClient = useQueryClient();
    const refreshRooms = useRefreshRoomManagement();
    const transfer = useQuery({
        queryKey: ['manager-transfer', id],
        queryFn: () => getManagerTransfer(id),
        enabled: Boolean(id),
    });
    const management = useRoomManagement();
    const [roomId, setRoomId] = useState('');
    const [note, setNote] = useState('');
    const [confirm, setConfirm] = useState<Action | null>(null);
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
    const movedWhilePending =
        request?.status === 'PENDING' &&
        currentRoom &&
        currentRoom.id !== request.fromRoomId;
    const selectedRoom = data?.nodes.find((item) => item.id === roomId);
    const rooms =
        data?.nodes.filter(
            (item) => isRoom(item, data) && roomAllowsAssignment(item)
        ) ?? [];

    const refresh = async () => {
        await Promise.all([transfer.refetch(), management.refetch()]);
    };

    const mutation = useMutation({
        mutationFn: async (action: Action) => {
            const latest = await getManagerTransfer(id);
            if (latest.status !== 'PENDING')
                throw new Error(
                    'This request has already been reviewed. Refresh to see its status.'
                );
            if (action === 'reject') {
                if (!note.trim()) throw new Error('Enter a rejection reason.');
                return reviewManagerTransfer(id, 'REJECTED', note.trim());
            }

            // Re-read the room state before committing a move. Backend capacity and
            // gender checks remain the final authority when another operator acts.
            const latestRooms = await getRoomManagementData();
            const target = latestRooms.nodes.find((item) => item.id === roomId);
            const startDate = localDateTime();
            const validation = transferDestinationError(
                latest,
                latestRooms,
                target,
                startDate
            );
            if (validation) throw new Error(validation);
            const alreadyMoved = latestRooms.assignments.some(
                (item) =>
                    item.userId === latest.userId &&
                    item.roomNodeId === roomId &&
                    activeAssignment(item, latestRooms.asOf)
            );
            if (!alreadyMoved) {
                await assignResident(
                    {
                        userId: latest.userId!,
                        roomNodeId: roomId,
                        startDate,
                        assignedBy: session?.email,
                        notes: `Approved transfer request ${id}`,
                    },
                    false
                );
            }
            // The backend's approval-with-toRoomId path swallows assignment errors.
            // Persist APPROVED only after the assignment endpoint confirms the move.
            try {
                return await reviewManagerTransfer(id, 'APPROVED', note.trim());
            } catch {
                throw new Error(
                    'The resident was moved, but the review status could not be confirmed. Refresh first; if still pending, select the current room and approve again.'
                );
            }
        },
        onSuccess: async (result) => {
            setConfirm(null);
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ['manager-transfers'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['operational-insights'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['manager-transfer', id],
                }),
                refreshRooms(),
            ]);
            toast.success(
                result.status === 'APPROVED'
                    ? 'Transfer approved and room updated'
                    : 'Transfer rejected'
            );
        },
        onError: async (error) => {
            setConfirm(null);
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ['manager-transfers'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['operational-insights'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['manager-transfer', id],
                }),
                refreshRooms(),
            ]);
            toast.error(
                error instanceof Error && !('response' in error)
                    ? error.message
                    : managementError(error, 'Could not review this transfer')
            );
        },
    });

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
                            <ReviewCard>
                                <ReviewHeading
                                    icon="chatbubble-outline"
                                    title="Resident reason"
                                    subtitle={
                                        request.reason || 'No reason provided'
                                    }
                                />
                            </ReviewCard>
                            {request.status === 'PENDING' ? (
                                <ReviewCard>
                                    <ReviewHeading
                                        icon="checkbox-outline"
                                        title="Decision"
                                        subtitle="Select the destination room for approval."
                                    />
                                    {currentRoom &&
                                    currentRoom.id !== request.fromRoomId ? (
                                        <Text className="text-amber-700 bg-amber-50 p-3 rounded-xl">
                                            The resident has already moved.
                                            Choose their current room to finish
                                            this review.
                                        </Text>
                                    ) : null}
                                    <DestinationRooms
                                        value={roomId}
                                        onChange={setRoomId}
                                        disabled={mutation.isPending}
                                        options={rooms
                                            .filter(
                                                (item) =>
                                                    item.id !==
                                                    request.fromRoomId
                                            )
                                            .map((item) => ({
                                                value: item.id,
                                                label: `${nodePath(item, data)} · ${data.assignments.filter((assignment) => assignment.roomNodeId === item.id && activeAssignment(assignment, data.asOf)).length}/${item.maxCapacity ?? '—'}`,
                                            }))}
                                    />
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
                                            label="Approve"
                                            disabled={mutation.isPending}
                                            onPress={() => {
                                                if (!data || !request) return;
                                                const error =
                                                    transferDestinationError(
                                                        request,
                                                        data,
                                                        selectedRoom,
                                                        localDateTime()
                                                    );
                                                if (error)
                                                    return toast.error(error);
                                                setConfirm('approve');
                                            }}
                                        />
                                        {!movedWhilePending ? (
                                            <ActionButton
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
                                                            ? DormlyColors
                                                                  .action
                                                                  .disabled
                                                            : pressed
                                                              ? '#FECACA'
                                                              : DormlyColors
                                                                    .status
                                                                    .danger,
                                                })}
                                                label="Reject"
                                                disabled={mutation.isPending}
                                                onPress={() => {
                                                    if (!note.trim())
                                                        return toast.error(
                                                            'Enter a rejection reason.'
                                                        );
                                                    setConfirm('reject');
                                                }}
                                            />
                                        ) : null}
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
                                </ReviewCard>
                            )}
                        </>
                    ) : null}
                </HeaderScrollView>
                {confirm ? (
                    <ManagementConfirm
                        title={
                            confirm === 'approve'
                                ? 'Approve transfer?'
                                : 'Reject transfer?'
                        }
                        message={
                            confirm === 'approve'
                                ? movedWhilePending
                                    ? `Confirm ${resident?.fullName || 'this resident'} is now in ${selectedRoom?.name || 'the selected room'} and mark this request approved?`
                                    : `Move ${resident?.fullName || 'this resident'} from ${fromRoom?.name || 'the current room'} to ${selectedRoom?.name || 'the selected room'}, then mark this request approved?`
                                : `Reject this request with reason: ${note.trim()}`
                        }
                        onConfirm={() => mutation.mutate(confirm)}
                        onCancel={() => setConfirm(null)}
                        busy={mutation.isPending}
                        destructive={confirm === 'reject'}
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
