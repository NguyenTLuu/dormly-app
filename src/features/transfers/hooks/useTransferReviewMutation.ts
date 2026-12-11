import { matchesStudentService } from '@/features/account/account.keys';
import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { transferKeys } from '@/features/transfers/transfers.keys';
import type { QueryScope } from '@/providers/queryScope';
import { executeManagerTransfer, reviewManagerTransfer } from '@/features/transfers/manager-transfer.api';
import { managementError } from '@/features/rooms/components/managementError';
import { useMutation, type QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner-native';

export type TransferCommand =
    | { action: 'approve'; note: string; roomId?: string }
    | { action: 'reject'; note: string }
    | { action: 'execute'; roomId?: string };

export function useTransferReviewMutation({
    id,
    scope,
    queryClient,
    refreshRooms,
    setConfirm,
    setRoomId,
    releaseSending,
}: {
    id: string;
    scope: QueryScope;
    queryClient: QueryClient;
    refreshRooms: () => Promise<unknown>;
    setConfirm: (value: TransferCommand | null) => void;
    setRoomId: (value: string) => void;
    releaseSending: () => void;
}) {
    const refreshAfterChange = () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: transferKeys.managerLists }),
            queryClient.invalidateQueries({
                queryKey: transferKeys.managerDetailResource(id),
            }),
            queryClient.invalidateQueries({
                predicate: ({ queryKey }) =>
                    matchesStudentService(queryKey, transferKeys.studentList) ||
                    matchesStudentService(queryKey, transferKeys.studentDetail(id)) ||
                    matchesStudentService(queryKey, roomAssignmentKeys.stayCurrent) ||
                    matchesStudentService(queryKey, roomAssignmentKeys.stayHistory),
            }),
            refreshRooms(),
        ]);

    const mutation = useMutation({
        mutationFn: (command: TransferCommand) => {
            switch (command.action) {
                case 'approve':
                    return reviewManagerTransfer(
                        id,
                        'APPROVED',
                        command.note,
                        command.roomId
                    );
                case 'reject':
                    return reviewManagerTransfer(id, 'REJECTED', command.note);
                case 'execute':
                    return executeManagerTransfer(id, command.roomId);
            }
        },
        retry: false,
        onSuccess: async (result) => {
            setConfirm(null);
            setRoomId('');
            queryClient.setQueryData(transferKeys.managerDetail(id, scope), result);
            if (result.status === 'REJECTED') {
                toast.success('Transfer rejected');
            } else if (result.executionStatus === 'MOVED') {
                toast.success('Room transfer completed');
            } else if (result.executionStatus === 'FAILED') {
                toast.error(
                    result.failureReason ||
                        'Approved, but the room transfer failed'
                );
            } else {
                toast.info('Transfer approved and awaiting execution');
            }
            await refreshAfterChange();
        },
        onError: async (error) => {
            setConfirm(null);
            if (isAxiosError(error) && error.response?.status === 409) {
                toast.error(
                    'This transfer changed. Check the latest outcome before trying again.'
                );
            } else if (
                isAxiosError(error) &&
                (!error.response || error.response.status >= 500)
            ) {
                toast.error(
                    'Could not confirm the outcome. Check the latest transfer before trying again.'
                );
            } else {
                toast.error(
                    managementError(error, 'Could not update this transfer')
                );
            }
            await refreshAfterChange();
        },
        onSettled: releaseSending,
    });
    return mutation;
}
