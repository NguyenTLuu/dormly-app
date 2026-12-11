import { matchesStudentService } from '@/features/account/account.keys';
import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { invoiceKeys } from '@/features/invoices/invoices.keys';
import { reportKeys } from '@/features/reports/reports.keys';
import { roomAssignmentKeys } from '@/features/room-assignments/room-assignments.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { getRoomManagementData } from '@/features/rooms/room-management.api';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export function useRoomManagement() {
    const scope = queryScope(useAuth().session);
    return useQuery({
        queryKey: roomKeys.management(scope),
        queryFn: getRoomManagementData,
    });
}

export function useRefreshRoomManagement() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({
                predicate: ({ queryKey }) =>
                    matchesStudentService(queryKey, roomAssignmentKeys.stayCurrent) ||
                    matchesStudentService(queryKey, roomAssignmentKeys.stayHistory),
            }),
            ...[
                roomKeys.managementRoot,
                roomAssignmentKeys.studentOverviewRoot,
                roomAssignmentKeys.studentRoommatesRoot,
                roomKeys.adminAssignmentsRoot,
                invoiceKeys.assignmentOptionsRoot,
                dashboardKeys.adminRoot,
                roomKeys.analyticsRoot,
                reportKeys.operationalRoot,
            ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        ]);
}
