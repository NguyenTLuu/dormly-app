import type { ApiResponse } from './api.types';

export function apiResult<T>(data: ApiResponse<T>): T {
    return data.result;
}
