export const settingsKeys = {
    staffProfile: (userId: string | undefined) =>
        ['staff-profile', userId] as const,
};
