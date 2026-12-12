import { LabeledButton } from '@/components/ui/ActionButton';
import { moveOutResident } from '@/features/room-assignments/room-assignment.api';
import { useRefreshRoomManagement } from '@/features/rooms/hooks/useRoomManagement';
import type {
    ManagedAssignment,
    RoomManagementData,
} from '@/features/rooms/room-management.types';
import {
    activeAssignment,
    assignmentWasCancelled,
    nodePath,
} from '@/features/rooms/room-management.utils';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import { ManagementConfirm } from '@/components/forms/ManagementFormControls';
import { roomAssignmentFailure } from '@/features/rooms/components/managementError';
import { RoomAssignmentItem } from '@/features/room-assignments/components/RoomAssignmentItem';

export default function ResidentAssignments({
    assignments,
    data,
    presentation = 'legacy',
    groupedCards = false,
    historyCards = false,
    readOnlyCards = false,
    currentRoomId,
}: {
    assignments: ManagedAssignment[];
    data: RoomManagementData;
    presentation?: 'legacy' | 'compact';
    groupedCards?: boolean;
    historyCards?: boolean;
    readOnlyCards?: boolean;
    currentRoomId?: string;
}) {
    const router = useRouter();
    const refresh = useRefreshRoomManagement();
    const [movingOut, setMovingOut] = useState<string | null>(null);
    const sending = useRef(false);
    const mutation = useMutation({
        mutationFn: (userId: string) => moveOutResident(userId),
        retry: false,
        onSuccess: async () => {
            await refresh();
            setMovingOut(null);
            toast.success('Resident moved out');
        },
        onError: async (error) => {
            const issue = roomAssignmentFailure(
                error,
                'Could not move out this resident'
            );
            toast.error(issue.message);
            if (issue.outcomeUnknown) {
                setMovingOut(null);
                await refresh();
            }
        },
        onSettled: () => {
            sending.current = false;
        },
    });
    const selectedUser = data.users.find((user) => user.id === movingOut);
    const sorted = [...assignments].sort((a, b) =>
        b.startDate.localeCompare(a.startDate)
    );
    return (
        <View className="gap-3">
            {sorted.map((assignment) => {
                const user = data.users.find(
                    (item) => item.id === assignment.userId
                );
                const room = data.nodes.find(
                    (item) => item.id === assignment.roomNodeId
                );
                const active = activeAssignment(assignment, data.asOf);
                const cancelled = assignmentWasCancelled(assignment);
                const scheduled =
                    !cancelled && Date.parse(assignment.startDate) > data.asOf;
                if (presentation === 'compact')
                    return (
                        <RoomAssignmentItem
                            key={assignment.id}
                            assignment={assignment}
                            name={user?.fullName || 'Resident'}
                            roomPath={room ? nodePath(room, data) : undefined}
                            active={active}
                            highlighted={groupedCards}
                            historyCard={historyCards}
                            scheduled={scheduled}
                            onResident={
                                readOnlyCards
                                    ? undefined
                                    : () =>
                                          router.push({
                                              pathname:
                                                  '/operations/details/student/[id]',
                                              params: { id: assignment.userId },
                                          })
                            }
                            onRoom={
                                !readOnlyCards &&
                                room &&
                                room.id !== currentRoomId
                                    ? () =>
                                          router.push({
                                              pathname:
                                                  '/operations/details/room/[code]',
                                              params: { code: room.id },
                                          })
                                    : undefined
                            }
                            onContract={
                                !readOnlyCards &&
                                assignment.contractUrl &&
                                /^https?:\/\//i.test(assignment.contractUrl)
                                    ? () => {
                                          void Linking.openURL(
                                              assignment.contractUrl!
                                          ).catch(() =>
                                              toast.error(
                                                  'Could not open contract'
                                              )
                                          );
                                      }
                                    : undefined
                            }
                            onMoveOut={
                                readOnlyCards
                                    ? undefined
                                    : () => setMovingOut(assignment.userId)
                            }
                        />
                    );
                return (
                    <View
                        key={assignment.id}
                        className="rounded-2xl bg-white border border-slate-100 p-4 shadow-dormly-card"
                    >
                        <TouchableOpacity
                            onPress={() =>
                                router.push({
                                    pathname: '/operations/details/student/[id]',
                                    params: { id: assignment.userId },
                                })
                            }
                        >
                            <Text className="font-bold text-blue-700">
                                {user?.fullName || 'Resident'}
                            </Text>
                        </TouchableOpacity>
                        {room ? (
                            <TouchableOpacity
                                onPress={() =>
                                    router.push({
                                        pathname:
                                            '/operations/details/room/[code]',
                                        params: { code: room.id },
                                    })
                                }
                            >
                                <Text className="text-slate-700 mt-1">
                                    {nodePath(room, data)}
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <Text className="text-slate-500 mt-1">
                                Room unavailable
                            </Text>
                        )}
                        <Text
                            className={`text-xs font-bold mt-2 ${active ? 'text-emerald-700' : 'text-slate-500'}`}
                        >
                            {active
                                ? 'CURRENT'
                                : scheduled
                                  ? 'SCHEDULED'
                                  : cancelled
                                    ? 'CANCELLED'
                                    : 'ENDED'}
                        </Text>
                        <Text className="text-slate-500 text-sm mt-1">
                            {formatDate(assignment.startDate)} →{' '}
                            {assignment.endDate
                                ? formatDate(assignment.endDate)
                                : 'Open-ended'}
                        </Text>
                        {assignment.assignedBy ? (
                            <Text className="text-slate-500 text-xs mt-1">
                                Assigned by: {assignment.assignedBy}
                            </Text>
                        ) : null}
                        {assignment.notes ? (
                            <Text className="text-slate-600 text-sm mt-2">
                                {assignment.notes}
                            </Text>
                        ) : null}
                        {assignment.contractUrl &&
                        /^https?:\/\//i.test(assignment.contractUrl) ? (
                            <LabeledButton
                                size="compact"
                                colorStyle="ghost"
                                colorFamily="blue"
                                layoutClassName="mt-3"
                                onPress={() => {
                                    void Linking.openURL(assignment.contractUrl!).catch(() =>
                                        toast.error('Could not open contract')
                                    );
                                }}
                            >
                                {({ label: renderLabel }) => (
                                    <>{renderLabel({ children: <>Open contract</> })}</>
                                )}
                            </LabeledButton>
                        ) : null}
                        {active ? (
                            <LabeledButton
                                size="compact"
                                colorStyle="ghost"
                                colorFamily="red"
                                layoutClassName="mt-3"
                                onPress={() => setMovingOut(assignment.userId)}
                            >
                                {({ label: renderLabel }) => (
                                    <>{renderLabel({ children: <>Move out resident</> })}</>
                                )}
                            </LabeledButton>
                        ) : null}
                    </View>
                );
            })}
            {!assignments.length ? (
                <Text
                    className="text-slate-500 bg-white rounded-2xl p-4"
                    style={
                        presentation === 'compact'
                            ? { fontSize: 13, lineHeight: 18 }
                            : undefined
                    }
                >
                    No room assignments.
                </Text>
            ) : null}
            {movingOut ? (
                <ManagementConfirm
                    colorFamily="red"
                    title="Move out resident?"
                    message={`End active room assignments for ${selectedUser?.fullName || 'this resident'} now? Upcoming bookings will also be cancelled and retained in their room history.`}
                    busy={mutation.isPending}
                    destructive
                    onConfirm={() => {
                        if (sending.current || mutation.isPending) return;
                        sending.current = true;
                        mutation.mutate(movingOut);
                    }}
                    onCancel={() => setMovingOut(null)}
                />
            ) : null}
        </View>
    );
}

function formatDate(value: string) {
    return new Date(value).toLocaleString();
}
