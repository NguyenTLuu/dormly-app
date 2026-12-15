import type { IncidentDetail } from '@/features/incidents/incident.types';
import { vietnamDateTime } from '@/features/reports/report-dates.utils';
import { isCalendarDate, isClockTime } from '@/utils/date-time-input';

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

export type IncidentDateTimeInput = { date: string; time: string };
export type IncidentDateTimeErrors = Partial<Record<keyof IncidentDateTimeInput, string>>;
export type IncidentPublishTimeField = 'detected' | 'due' | 'estimate';

export function validateIncidentDateTime(
    { date, time }: IncidentDateTimeInput,
    required: boolean
): { value: string | null; errors: IncidentDateTimeErrors } {
    if (!required && !date && !time) return { value: null, errors: {} };

    const errors: IncidentDateTimeErrors = {};
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
    const calendarDate = match ? `${match[3]}-${match[2]}-${match[1]}` : '';
    if (match) {
        if (!isCalendarDate(date)) errors.date = 'Enter a valid calendar date.';
    } else {
        errors.date = 'Enter a date in DD/MM/YYYY format.';
    }
    if (!isClockTime(time))
        errors.time = 'Enter a time between 00:00 and 23:59.';

    return {
        value: errors.date || errors.time ? null : vietnamDateTime(`${calendarDate}T${time}`),
        errors,
    };
}

export type IncidentPublishInputs = Record<IncidentPublishTimeField, IncidentDateTimeInput> & {
    message: string;
    workaround: string;
};

export type IncidentPublishErrors = Partial<Record<IncidentPublishTimeField, IncidentDateTimeErrors>> &
    Partial<Record<'message' | 'workaround', string>>;

export function validateIncidentPublishInputs(inputs: IncidentPublishInputs, now = Date.now()) {
    const errors: IncidentPublishErrors = {};
    function readText<T>(field: 'message' | 'workaround', validate: () => T) {
        try {
            return validate();
        } catch (error) {
            errors[field] = error instanceof Error ? error.message : 'Check this field.';
            return undefined;
        }
    }
    function readTime(field: IncidentPublishTimeField, label: string) {
        const { value, errors: splitErrors } = validateIncidentDateTime(inputs[field], field !== 'estimate');
        if (splitErrors.date || splitErrors.time) {
            errors[field] = splitErrors;
            return undefined;
        }
        if (!value) return null;
        const timestamp = Date.parse(value);
        if (field === 'detected' ? timestamp > now : timestamp <= now) {
            errors[field] = { time: field === 'detected'
                ? 'Detection time cannot be in the future.'
                : `${label} must be in the future.` };
            return undefined;
        }
        return value;
    }

    const detectedAt = readTime('detected', 'Detected at');
    const message = readText('message', () => incidentText(inputs.message, 'Message'));
    const nextUpdateDueAt = readTime('due', 'Next update');
    const estimatedRestoreAt = readTime('estimate', 'Estimated restoration');
    const workaround = readText('workaround', () => incidentText(inputs.workaround, 'Workaround', 0, 2000) || null);

    const details = !detectedAt || message === undefined ||
        !nextUpdateDueAt || estimatedRestoreAt === undefined || workaround === undefined
        ? null
        : { detectedAt, message, nextUpdateDueAt, estimatedRestoreAt, workaround };
    return { details, errors };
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
