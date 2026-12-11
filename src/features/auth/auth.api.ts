import { publicAxios } from '@/services/api/axiosClient';
import { apiResult } from '@/services/api/apiResult';
import {
    clearAuthSession,
    currentSessionVersion,
    withAuthRequest,
} from '@/services/api/authSession';
import type { ApiResponse } from '@/services/api/api.types';
import type {
    AuthTokensResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterStudentRequest,
} from '@/features/auth/auth.types';

export async function loginApi(
    body: LoginRequest
): Promise<AuthTokensResponse> {
    const response = await publicAxios.post<ApiResponse<AuthTokensResponse>>(
        '/api/v1/auth/login',
        body
    );

    return apiResult(response.data);
}

export async function logoutApi(): Promise<void> {
    const cleared = clearAuthSession(currentSessionVersion(), true);
    const request = withAuthRequest(async () => {
        const token = await cleared;
        // Logout must not refresh a JWT whose email is no longer valid.
        await publicAxios.post('/api/v1/auth/logout', undefined, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            timeout: 5000,
        });
    });
    await Promise.all([cleared, request]);
}

export async function requestRegistrationCode(email: string): Promise<void> {
    await publicAxios.post<ApiResponse<void>>(
        '/api/request-code/register-code',
        {
            email,
        }
    );
}

export async function requestForgotPasswordCode(email: string): Promise<void> {
    await publicAxios.post<ApiResponse<void>>(
        '/api/request-code/forgot-password-code',
        { email }
    );
}

export async function forgotPasswordApi(
    request: ForgotPasswordRequest
): Promise<void> {
    await publicAxios.post<ApiResponse<void>>(
        '/api/v1/auth/forgot-password',
        request
    );
}

export async function registerStudentApi(
    request: RegisterStudentRequest
): Promise<void> {
    const formData = new FormData();
    const { citizenIdFile, studentCardFile, ...payload } = request;

    formData.append(
        'request',
        JSON.stringify({
            ...payload,
            major: payload.major || undefined,
        })
    );
    formData.append('citizenIdFile', toFormDataFile(citizenIdFile));
    formData.append('studentCardFile', toFormDataFile(studentCardFile));

    await publicAxios.post<ApiResponse<void>>(
        '/api/v1/auth/register',
        formData
    );
}

function toFormDataFile(file: RegisterStudentRequest['citizenIdFile']): Blob {
    return {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
    } as unknown as Blob;
}
