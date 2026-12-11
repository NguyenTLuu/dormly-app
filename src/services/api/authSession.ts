import { decodeSession } from '@/features/auth/auth-session.utils';
import type { AuthSession, AuthTokensResponse } from '@/features/auth/auth.types';
import { authStorage } from '@/services/storage/authStorage';

let sessionVersion = 0;
let storageQueue = Promise.resolve();
let authRequestQueue = Promise.resolve();
const listeners = new Set<(session: AuthSession | null) => void>();

export function currentSessionVersion() {
    return sessionVersion;
}

export function subscribeToAuthSession(listener: (session: AuthSession | null) => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

function publishSession(session: AuthSession | null) {
    listeners.forEach((listener) => listener(session));
}

function withSessionStorage<T>(operation: () => Promise<T>) {
    const result = storageQueue.then(operation);
    storageQueue = result.then(() => undefined, () => undefined);
    return result;
}

// Keep auth requests that share the refresh cookie in order during logout/login.
export function withAuthRequest<T>(operation: () => Promise<T>) {
    const result = authRequestQueue.then(operation);
    authRequestQueue = result.then(() => undefined, () => undefined);
    return result;
}

export async function getSessionAccessToken() {
    await storageQueue;
    return authStorage.getAccessToken();
}

async function readStoredSession() {
    const [token, identity] = await Promise.all([
        authStorage.getAccessToken(),
        authStorage.getIdentity(),
    ]);
    return token ? decodeSession(token, identity) : null;
}

export function restoreAuthSession(version: number) {
    return withSessionStorage(async () => {
        const stored = await readStoredSession();
        return version === sessionVersion ? stored : null;
    });
}

export function saveAuthSession(
    tokens: AuthTokensResponse,
    version: number,
    source: 'login' | 'refresh'
) {
    return withSessionStorage(async () => {
        if (version !== sessionVersion) return null;
        const previous = await readStoredSession();
        if (version !== sessionVersion) return null;

        const decoded = decodeSession(tokens.accessToken, { roles: tokens.roles });
        if (!decoded) throw new Error('Access token không hợp lệ');
        if (source === 'refresh' && previous && decoded.userId !== previous.userId) {
            throw new Error('Refresh token returned a different account');
        }

        const session = {
            ...decoded,
            fullName: tokens.fullName ?? (
                previous?.userId === decoded.userId ? previous.fullName : undefined
            ),
        };
        try {
            await authStorage.saveAccessToken(session.accessToken);
            await authStorage.saveIdentity({
                userId: session.userId,
                fullName: session.fullName,
                roles: session.roles,
            });
        } catch (error) {
            if (version === sessionVersion) {
                sessionVersion++;
                publishSession(null);
                await authStorage.clear();
            }
            throw error;
        }
        if (version !== sessionVersion) return null;

        if (source === 'login') sessionVersion++;
        publishSession(session);
        return session;
    });
}

export function clearAuthSession(version: number, readToken = false) {
    if (version !== sessionVersion) return Promise.resolve(null);
    sessionVersion++;
    const cleared = withSessionStorage(async () => {
        try {
            return readToken ? await authStorage.getAccessToken() : null;
        } finally {
            await authStorage.clear();
        }
    });
    publishSession(null);
    return cleared;
}

export function updateAuthProfileName(fullName: string, version: number) {
    return withSessionStorage(async () => {
        if (version !== sessionVersion) return;
        const session = await readStoredSession();
        if (!session || version !== sessionVersion) return;

        await authStorage.saveIdentity({
            userId: session.userId,
            fullName,
            roles: session.roles,
        });
        if (version === sessionVersion) publishSession({ ...session, fullName });
    });
}
