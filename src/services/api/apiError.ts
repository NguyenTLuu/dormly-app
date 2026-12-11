import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from './api.types';

export function apiErrorBody(error: unknown): ApiErrorResponse | undefined {
    return isAxiosError<ApiErrorResponse>(error) ? error.response?.data : undefined;
}
