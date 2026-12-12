import { CanceledError, create, type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import {
    clearAuthSession,
    currentSessionVersion,
    getSessionAccessToken,
    saveAuthSession,
    withAuthRequest,
} from '@/services/api/authSession';
import { apiResult } from '@/services/api/apiResult';
import type { ApiResponse } from '@/services/api/api.types';
import type { AuthTokensResponse } from '@/features/auth/auth.types';

const baseURL = process.env.EXPO_PUBLIC_API_URL;

if (!baseURL) {
    throw new Error('EXPO_PUBLIC_API_URL chưa được cấu hình');
}

/*
 * Instance này dùng cho login và refresh.
 * Không gắn response interceptor để tránh vòng lặp 401.
 */
export const publicAxios = create({
    baseURL,
    timeout: 15_000,
    withCredentials: true,
    headers: {
        Accept: 'application/json',
    },
});

/*
 * Instance dùng cho các API cần đăng nhập.
 */
export const axiosClient = create({
    baseURL,
    timeout: 15_000,
    withCredentials: true,
    headers: {
        Accept: 'application/json',
    },
});

interface SessionRequestConfig extends InternalAxiosRequestConfig {
    _sessionVersion?: number;
    _retry?: boolean;
}

axiosClient.interceptors.request.use(async (config: SessionRequestConfig) => {
    config._sessionVersion ??= currentSessionVersion();
    const accessToken = await getSessionAccessToken();
    if (config._sessionVersion !== currentSessionVersion()) {
        throw new CanceledError('Auth session changed');
    }
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    return config;
});

let pendingRefresh: { version: number; result: ReturnType<typeof saveAuthSession> } | null = null;

export function refreshAuthSession(version: number) {
    if (pendingRefresh?.version === version) return pendingRefresh.result;

    const result = withAuthRequest(async () => {
        if (version !== currentSessionVersion()) return null;
        try {
            const { data } = await publicAxios.post<ApiResponse<AuthTokensResponse>>(
                '/api/v1/auth/refresh'
            );
            return await saveAuthSession(apiResult(data), version, 'refresh');
        } catch (error) {
            await clearAuthSession(version);
            throw error;
        }
    }).finally(() => {
        if (pendingRefresh?.result === result) pendingRefresh = null;
    });
    pendingRefresh = { version, result };
    return result;
}

axiosClient.interceptors.response.use(
    (response) => {
        const config: SessionRequestConfig = response.config;
        if (config._sessionVersion !== currentSessionVersion()) {
            throw new CanceledError('Auth session changed');
        }
        return response;
    },

    async (error: AxiosError) => {
        const originalRequest: SessionRequestConfig | undefined = error.config;
        const version = originalRequest?._sessionVersion;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            version === undefined ||
            version !== currentSessionVersion() ||
            !originalRequest.headers.Authorization
        ) {
            throw error;
        }

        originalRequest._retry = true;

        const storedToken = await getSessionAccessToken();
        if (!storedToken || version !== currentSessionVersion()) throw error;
        if (originalRequest.headers.Authorization === `Bearer ${storedToken}`) {
            const refreshed = await refreshAuthSession(version);
            if (!refreshed) throw error;
        }

        // The request interceptor attaches the latest Bearer token for this session.
        return axiosClient(originalRequest);
    }
);
