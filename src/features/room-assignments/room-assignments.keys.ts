export const roomAssignmentKeys = {
    studentOverviewRoot: ['student-room-overview'] as const,
    studentOverview: (userId: string | undefined) =>
        [...roomAssignmentKeys.studentOverviewRoot, userId] as const,
    studentRoommatesRoot: ['student-roommates'] as const,
    studentRoommates: (userId: string | undefined, assignmentId: string | undefined) =>
        [...roomAssignmentKeys.studentRoommatesRoot, userId, assignmentId] as const,
    stayCurrent: ['stay-current'] as const,
    stayHistory: ['stay-history'] as const,
    stayLocations: ['stay-locations'] as const,
};
