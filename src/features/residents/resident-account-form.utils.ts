import type {
    CreateResidentAccountInput,
    ResidentAccountRole,
} from '@/features/residents/manager-resident.api';

export interface ResidentAccountDraft {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
}

export type ResidentAccountErrors = Partial<
    Record<keyof ResidentAccountDraft | 'roles', string>
>;

export function normalizedAccountRole(value: string) {
    return value.replace(/^ROLE_/i, '').toUpperCase();
}

export function isManagedAccountRole(value: string) {
    return ['USER', 'STAFF', 'ADMIN'].includes(normalizedAccountRole(value));
}

export function residentAccountRoleOptions(roles: ResidentAccountRole[]) {
    const seen = new Set<string>();
    return roles.filter((role) => {
        const name = normalizedAccountRole(role.name);
        if (!isManagedAccountRole(name) || seen.has(name)) return false;
        seen.add(name);
        return true;
    });
}

export function canManageResidentAccount(
    isAdmin: boolean,
    actorId?: string,
    targetId?: string
) {
    return Boolean(isAdmin && actorId && (!targetId || targetId !== actorId));
}

export function validateResidentAccountDraft(
    draft: ResidentAccountDraft
): ResidentAccountErrors {
    const errors: ResidentAccountErrors = {};
    if (!draft.fullName.trim() || draft.fullName.trim().length > 255)
        errors.fullName = 'Enter a name of up to 255 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()))
        errors.email = 'Enter a valid email address.';
    if (draft.password.length < 6 || draft.password.length > 20)
        errors.password = 'Use 6–20 characters.';
    const phone = draft.phoneNumber.trim();
    if (phone && (!/^\+?[0-9]{10,15}$/.test(phone) || phone.length > 15))
        errors.phoneNumber =
            'Enter a valid phone number (maximum 15 characters).';
    return errors;
}

export function residentAccountInput(
    draft: ResidentAccountDraft,
    roles: string[]
): CreateResidentAccountInput {
    const phone = draft.phoneNumber.trim();
    return {
        fullName: draft.fullName.trim(),
        email: draft.email.trim(),
        password: draft.password,
        roles: [...roles],
        ...(phone ? { phoneNumber: phone } : {}),
    };
}
