import { jwtDecode } from 'jwt-decode';

import type { AuthIdentity, AuthSession, JwtPayload } from '@/features/auth/auth.types';

export function decodeSession(
    accessToken: string,
    identity?: AuthIdentity | null
): AuthSession | null {
    try {
        const payload = jwtDecode<JwtPayload>(accessToken);

        if (payload.id == null || !payload.sub || !payload.exp) {
            return null;
        }

        const userId = String(payload.id);
        const metadata = !identity?.userId || identity.userId === userId
            ? identity
            : undefined;
        return {
            userId,
            email: payload.sub,
            fullName: metadata?.fullName,
            roles: Array.isArray(payload.roles) ? payload.roles : (metadata?.roles ?? []),
            accessToken,
        };
    } catch {
        return null;
    }
}

export function isTokenExpired(accessToken: string): boolean {
    try {
        const payload = jwtDecode<JwtPayload>(accessToken);

        const expiresAt = payload.exp * 1000;

        return Date.now() >= expiresAt;
    } catch {
        return true;
    }
}
