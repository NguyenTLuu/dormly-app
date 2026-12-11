import type { IncidentDetail } from '@/features/incidents/incident.types';
import { vietnamDateTime } from '@/features/reports/report-dates.utils';

export function incidentText(
    value: string,
    field: string,
    min = 10,
    max = 4000
) {
    const trimmed = value.trim();
    if (trimmed.length < min || trimmed.length > max)
        throw new Error(`${field} must contain ${min}–${max} characters.`);
    return trimmed;
}
export function incidentDetectedAt(value: string, now = Date.now()) {
    const result = vietnamDateTime(value);
    if (Date.parse(result) > now)
        throw new Error('Detection time cannot be in the future.');
    return result;
}
export function incidentSchedule(
    due: string,
    estimate: string,
    workaround: string,
    now = Date.now()
) {
    const nextUpdateDueAt = vietnamDateTime(due);
    const estimatedRestoreAt = estimate.trim()
        ? vietnamDateTime(estimate)
        : null;
    if (
        Date.parse(nextUpdateDueAt) <= now ||
        (estimatedRestoreAt && Date.parse(estimatedRestoreAt) <= now)
    )
        throw new Error(
            'The next update and restoration estimate must be in the future.'
        );
    return {
        nextUpdateDueAt,
        estimatedRestoreAt,
        workaround: incidentText(workaround, 'Workaround', 0, 2000) || null,
    };
}
export const incidentActionLabels = {
    POST_UPDATE: 'Publish update',
    ADD_INTERNAL_NOTE: 'Add internal note',
    START_PROGRESS: 'Start work',
    RESTORE: 'Mark restored',
    CANCEL: 'Cancel incident',
    REOPEN: 'Reopen incident',
    CHANGE_AREAS: 'Change affected areas',
    EDIT_DETAILS: 'Edit incident details',
    LINK_TICKETS: 'Link tickets',
} as const;

export function incidentActionFamily(action?: keyof typeof incidentActionLabels) {
    switch (action) {
        case 'RESTORE':
            return 'green';
        case 'CANCEL':
            return 'red';
        case 'REOPEN':
            return 'amber';
        default:
            return 'blue';
    }
}

export function incidentStatusForAction(
    action: keyof typeof incidentActionLabels
) {
    switch (action) {
        case 'START_PROGRESS':
        case 'REOPEN':
            return 'IN_PROGRESS' as const;
        case 'RESTORE':
            return 'RESTORED' as const;
        case 'CANCEL':
            return 'CANCELLED' as const;
        default:
            return undefined;
    }
}
export function incidentDetailPatch(
    detail: IncidentDetail,
    fields: {
        title: string;
        severity: IncidentDetail['severity'];
        ownerId: string;
        reason: string;
    }
) {
    const title = incidentText(fields.title, 'Title', 5, 200);
    const patch = {
        ...(title !== detail.title ? { title } : {}),
        ...(fields.severity !== detail.severity
            ? { severity: fields.severity }
            : {}),
        ...(fields.ownerId && fields.ownerId !== detail.owner.id
            ? { ownerId: fields.ownerId }
            : {}),
    };
    if (!Object.keys(patch).length)
        throw new Error('Change the title, severity or contact first.');
    return {
        ...patch,
        reason: incidentText(fields.reason, 'Reason'),
        expectedVersion: detail.version,
    };
}
