export const announcementKeys = {
    operatorLists: ['admin-announcements'] as const,
    operatorList: (userId: string | undefined) =>
        [...announcementKeys.operatorLists, userId] as const,
    operatorDetails: ['noticeboard'] as const,
    operatorDetail: (userId: string | undefined, id: string) =>
        [...announcementKeys.operatorDetails, userId, id] as const,
    studentList: ['announcements'] as const,
    studentDetailRoot: ['announcement'] as const,
    studentDetail: (id: string) =>
        [...announcementKeys.studentDetailRoot, id] as const,
};
