import type { StudentAcademicProfileInput } from '@/features/account/student-profile.types';

export const profileTextFields = [
    'studentCode',
    'major',
    'identityNumber',
    'sleepTime',
    'wakeUpTime',
    'roommatePreference',
    'friendName',
    'friendStudentId',
    'friendBlock',
    'friendFloor',
    'friendRoom',
] as const;
export const preferenceKeys = [
    'quietPreference',
    'socialPreference',
    'studyHabit',
    'routineStrictness',
    'adaptability',
] as const;
type TextField = (typeof profileTextFields)[number];
type PreferenceKey = (typeof preferenceKeys)[number];
export type StudentProfileDraft = Record<
    TextField | 'startYear' | 'endYear',
    string
> &
    Record<PreferenceKey, number | null>;

export function studentProfileDraft(
    profile?: StudentAcademicProfileInput | null
): StudentProfileDraft {
    return {
        ...Object.fromEntries(
            profileTextFields.map((key) => [key, profile?.[key] ?? ''])
        ),
        startYear: profile?.startYear?.toString() ?? '',
        endYear: profile?.endYear?.toString() ?? '',
        ...Object.fromEntries(
            preferenceKeys.map((key) => [key, profile?.[key] ?? null])
        ),
    } as StudentProfileDraft;
}

export function studentProfileInput(
    draft: StudentProfileDraft,
    previous?: StudentAcademicProfileInput | null
): StudentAcademicProfileInput {
    if (!draft.studentCode.trim()) throw new Error('Student ID is required.');
    if (draft.studentCode.trim().length > 50)
        throw new Error('Student ID must be at most 50 characters.');
    if (draft.major.trim().length > 100)
        throw new Error('Major must be at most 100 characters.');
    if (draft.identityNumber.trim().length > 20)
        throw new Error('Identity number must be at most 20 characters.');
    for (const key of [
        'roommatePreference',
        'friendStudentId',
        'friendBlock',
        'friendFloor',
        'friendRoom',
    ] as const) {
        if (draft[key].trim().length > 50)
            throw new Error(
                'Roommate preference and friend location fields must be at most 50 characters.'
            );
    }
    if (draft.friendName.trim().length > 100)
        throw new Error('Friend name must be at most 100 characters.');
    for (const key of ['sleepTime', 'wakeUpTime'] as const) {
        if (
            draft[key].trim() &&
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft[key].trim())
        )
            throw new Error(
                'Enter sleep and wake-up times as HH:mm, for example 23:00.'
            );
    }
    const year = (value: string) => {
        if (!value.trim()) return null;
        if (
            !/^\d{4}$/.test(value.trim()) ||
            Number(value) < 1900 ||
            Number(value) > 2200
        )
            throw new Error('Enter a four-digit year between 1900 and 2200.');
        return Number(value);
    };
    const startYear = year(draft.startYear),
        endYear = year(draft.endYear);
    if (startYear !== null && endYear !== null && endYear < startYear)
        throw new Error('End year must be the same as or after start year.');
    for (const key of preferenceKeys) {
        const value = draft[key];
        if (
            value !== null &&
            (!Number.isInteger(value) || value < 1 || value > 5)
        )
            throw new Error(
                'Choose a preference from 1 to 5 or leave it unspecified.'
            );
    }
    return {
        ...Object.fromEntries(
            profileTextFields.map((key) => [key, draft[key].trim() || null])
        ),
        studentCode: draft.studentCode.trim(),
        startYear,
        endYear,
        ...Object.fromEntries(preferenceKeys.map((key) => [key, draft[key]])),
        // These legacy input fields are not editable; preserve them because PUT replaces the record.
        sleepScore: previous?.sleepScore ?? null,
        wakeScore: previous?.wakeScore ?? null,
    };
}
