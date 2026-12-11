export const accountKeys = {
    studentUserProfile: (userId: string | undefined) =>
        ['student-user-profile', userId] as const,
    academicRoot: ['student-academic-profile'] as const,
    studentAcademicProfile: (userId: string | undefined) =>
        [...accountKeys.academicRoot, userId] as const,
    documentsRoot: ['student-documents'] as const,
    studentDocuments: (userId: string | undefined) =>
        [...accountKeys.documentsRoot, userId] as const,
    studentServiceRoot: ['student-service'] as const,
    studentService: (userId: string | undefined, ...key: readonly string[]) =>
        [...accountKeys.studentServiceRoot, userId, ...key] as const,
};

export function isStudentServiceKey(queryKey: readonly unknown[]) {
    return queryKey[0] === accountKeys.studentServiceRoot[0];
}

export function matchesStudentService(
    queryKey: readonly unknown[],
    serviceKey: readonly string[]
) {
    return (
        isStudentServiceKey(queryKey) &&
        serviceKey.every((segment, index) => queryKey[index + 2] === segment)
    );
}
