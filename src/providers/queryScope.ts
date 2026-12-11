import type { AuthSession } from '@/features/auth/auth.types';

type SessionIdentity = Pick<AuthSession, 'userId' | 'roles'>;

export function queryScope(session: SessionIdentity | null | undefined) {
    const roles = (session?.roles ?? []).map((role) =>
        role.replace(/^ROLE_/, '').toUpperCase()
    );
    return {
        userId: session?.userId,
        roles: [...new Set(roles)].sort(),
    } as const;
}

export type QueryScope = ReturnType<typeof queryScope>;
