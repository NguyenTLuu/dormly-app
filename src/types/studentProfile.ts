export interface StudentUserProfile {
    id: string;
    email: string;
    fullName: string;
    phoneNumber?: string | null;
    dateOfBirth?: string | null;
    avatar?: string | null;
}

export interface StudentAcademicProfileInput {
    studentCode: string;
    major?: string | null;
    identityNumber?: string | null;
    startYear?: number | null;
    endYear?: number | null;
    sleepTime?: string | null;
    wakeUpTime?: string | null;
    sleepScore?: number | null;
    wakeScore?: number | null;
    quietPreference?: number | null;
    socialPreference?: number | null;
    studyHabit?: number | null;
    routineStrictness?: number | null;
    adaptability?: number | null;
    roommatePreference?: string | null;
    friendName?: string | null;
    friendStudentId?: string | null;
    friendBlock?: string | null;
    friendFloor?: string | null;
    friendRoom?: string | null;
}

export interface StudentAcademicProfile extends StudentAcademicProfileInput {
    id: string;
    traits?: string[] | null;
    updatedAt?: string | null;
}

export type StudentDocumentType =
    'CCCD_FRONT' | 'CCCD_BACK' | 'TEMPORARY_RESIDENCE';

export type StudentDocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StudentDocument {
    id: string;
    documentType: StudentDocumentType;
    fileUrl: string;
    status: StudentDocumentStatus;
    rejectReason?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface UpdateStudentUserProfileInput {
    email: string;
    fullName: string;
    phoneNumber?: string | null;
    dateOfBirth?: string | null;
}

export interface ChangeStudentPasswordInput {
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
}
