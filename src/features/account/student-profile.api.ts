import { axiosClient } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import { Platform } from 'react-native';
import { studentDocumentUploadError } from '@/features/account/student-documents.utils';

import type { ApiResponse } from '@/services/api/api.types';
import type {
    ChangeStudentPasswordInput,
    StudentAcademicProfile,
    StudentAcademicProfileInput,
    StudentDocument,
    StudentDocumentType,
    StudentUserProfile,
    UpdateStudentUserProfileInput,
} from '@/features/account/student-profile.types';

export async function getStudentUserProfile(userId: string) {
    const response = await axiosClient.get<ApiResponse<StudentUserProfile>>(
        `/api/users/${userId}`
    );
    return apiResult(response.data);
}

export async function updateStudentUserProfile(
    userId: string,
    input: UpdateStudentUserProfileInput
) {
    const response = await axiosClient.put<ApiResponse<StudentUserProfile>>(
        `/api/users/${userId}`,
        input
    );
    return apiResult(response.data);
}

export async function getStudentAcademicProfile() {
    const response = await axiosClient.get<ApiResponse<StudentAcademicProfile>>(
        '/api/users/profile/student-profile'
    );
    return apiResult(response.data);
}

export async function updateStudentAcademicProfile(
    input: StudentAcademicProfileInput
) {
    const response = await axiosClient.put<ApiResponse<StudentAcademicProfile>>(
        '/api/users/profile/student-profile',
        input
    );
    return apiResult(response.data);
}

export async function getStudentDocuments() {
    const response = await axiosClient.get<ApiResponse<StudentDocument[]>>(
        '/api/users/me/documents'
    );
    return apiResult(response.data);
}

export async function uploadStudentDocument(
    documentType: StudentDocumentType,
    file: { uri: string; name: string; mimeType?: string | null; size?: number }
) {
    const error = studentDocumentUploadError(file);
    if (error) throw new Error(error);
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('status', 'PENDING');
    if (Platform.OS === 'web') {
        const response = await fetch(file.uri);
        if (!response.ok)
            throw new Error('Could not read the selected document.');
        formData.append('file', await response.blob(), file.name);
    } else
        formData.append('file', {
            uri: file.uri,
            name: file.name,
            type: file.mimeType || 'application/octet-stream',
        } as unknown as Blob);

    const response = await axiosClient.post<ApiResponse<StudentDocument>>(
        '/api/users/me/documents',
        formData
    );
    return apiResult(response.data);
}

export async function changeStudentPassword(
    userId: string,
    input: ChangeStudentPasswordInput
) {
    await axiosClient.put<ApiResponse<void>>(
        `/api/users/${userId}/update-password`,
        input
    );
}
