import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '@/services/api/api.types';

export function accessError(error: unknown): string | undefined {
    if (!isAxiosError(error)) return undefined;
    if (error.response?.status === 401)
        return 'Your session expired. Sign in again.';
    if (error.response?.status === 403)
        return 'You do not have permission to access this.';
    return undefined;
}

export function managementError(error: unknown, fallback: string) {
    return (
        accessError(error) ??
        (isAxiosError<ApiErrorResponse>(error)
            ? error.response?.data.message
            : undefined) ??
        fallback
    );
}

const allocationBusyMessage = 'Room allocation is busy. Try again in a moment.';

const placementMessages: Readonly<Partial<Record<string, string>>> = {
    ROOM_FULL:
        'This room has no free bed during the requested stay. Choose another room or change the dates.',
    ROOM_UNAVAILABLE:
        'This room is not accepting residents. Choose another room or check its status.',
    ROOM_NOT_CONFIGURED:
        'Set a positive room capacity before assigning residents.',
    GENDER_NOT_ALLOWED:
        'The resident does not match the room’s gender policy or the occupants during this stay.',
    GENDER_UNVERIFIABLE:
        'Gender is missing for this resident or an overlapping occupant. Check the profiles or choose another room.',
    STUDENT_ALREADY_ASSIGNED:
        'This resident already has an overlapping stay. Check their room assignments.',
    INVALID_PERIOD: 'The stay end must be after its start.',
    ALLOCATION_BUSY: allocationBusyMessage,
    UNEXPECTED_ERROR:
        'The room operation could not be completed. Refresh and try again.',
    SAME_ROOM: 'Choose a different destination room.',
    STUDENT_NOT_IN_SOURCE_ROOM:
        'The resident is no longer in the source room. Refresh room details.',
};

const autoRefusalLabels = {
    ROOM_FULL: 'full during the stay',
    ROOM_UNAVAILABLE: 'closed',
    ROOM_NOT_CONFIGURED: 'missing capacity',
    GENDER_NOT_ALLOWED: 'incompatible gender policy or occupants',
    GENDER_UNVERIFIABLE: 'missing gender information',
} as const;

export function roomAssignmentFailure(
    error: unknown,
    fallback: string
): { message: string; outcomeUnknown: boolean } {
    if (!isAxiosError<ApiErrorResponse>(error)) {
        return {
            message: error instanceof Error ? error.message : fallback,
            outcomeUnknown: false,
        };
    }

    const response = error.response;
    const data = response?.data;
    if (!response || response.status >= 500) {
        return {
            message:
                'Could not confirm the result. Check the updated room assignments before trying again.',
            outcomeUnknown: true,
        };
    }
    const auth = accessError(error);
    if (auth) return { message: auth, outcomeUnknown: false };
    if (response.status === 409 && data?.errorCode === 'ROOM-001') {
        return {
            message: allocationBusyMessage,
            outcomeUnknown: false,
        };
    }

    const result = data?.result;
    if (Array.isArray(result)) {
        const issues = result.flatMap((item: unknown) => {
            if (!item || typeof item !== 'object') return [];
            const { message, rejectedValue } = item as {
                message?: unknown;
                rejectedValue?: unknown;
            };
            const detail = typeof message === 'string' ? message.trim() : '';
            if (rejectedValue === 'NO_ELIGIBLE_ROOM') {
                const counts = Object.entries(autoRefusalLabels).flatMap(
                    ([code, label]) => {
                        const count = detail.match(
                            new RegExp(`\\b${code}:\\s*(\\d+)`)
                        )?.[1];
                        return count ? [`${count} ${label}`] : [];
                    }
                );
                return [
                    'No compatible room is available for the requested stay.' +
                        (counts.length
                            ? ` Rooms checked: ${counts.join('; ')}.`
                            : ''),
                ];
            }
            const known =
                typeof rejectedValue === 'string' &&
                Object.hasOwn(placementMessages, rejectedValue)
                    ? placementMessages[rejectedValue]
                    : undefined;
            return known || detail ? [known || detail] : [];
        });
        if (issues.length > 0) {
            return {
                message: [...new Set(issues)].join(' '),
                outcomeUnknown: false,
            };
        }
    }
    return { message: managementError(error, fallback), outcomeUnknown: false };
}
