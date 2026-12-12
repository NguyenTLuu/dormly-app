import {
    PropsWithChildren,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { loginApi, logoutApi } from '@/features/auth/auth.api';
import { isTokenExpired } from '@/features/auth/auth-session.utils';
import type { AuthSession, LoginRequest } from '@/features/auth/auth.types';
import { hasAnyRole } from '@/permissions/routePolicy';
import { queryClient } from '@/providers/queryClient';
import { refreshAuthSession } from '@/services/api/axiosClient';
import {
    clearAuthSession,
    currentSessionVersion,
    restoreAuthSession,
    saveAuthSession,
    subscribeToAuthSession,
    updateAuthProfileName,
    withAuthRequest,
} from '@/services/api/authSession';

interface AuthContextValue {
    session: AuthSession | null;
    isBootstrapping: boolean;
    isAuthenticated: boolean;
    signIn: (input: LoginRequest) => Promise<void>;
    updateProfileName: (fullName: string) => Promise<void>;
    signOut: () => Promise<void>;
    hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
    const [session, setSession] = useState<AuthSession | null>(null);
    const [isBootstrapping, setIsBootstrapping] = useState(true);

    const signIn = useCallback((input: LoginRequest) => {
        const version = currentSessionVersion();
        return withAuthRequest(async () => {
            if (version !== currentSessionVersion()) return;
            const tokens = await loginApi(input);
            await saveAuthSession(tokens, version, 'login');
        });
    }, []);

    const signOut = useCallback(async () => {
        try {
            await logoutApi();
        } catch (error) {
            console.error('Logout API error:', error);
        }
    }, []);

    useEffect(() => {
        let active = true;
        let current: AuthSession | null = null;
        function applySession(next: AuthSession | null) {
            if (!next || (current && current.userId !== next.userId)) {
                queryClient.clear();
            }
            current = next;
            setSession(next);
        }

        const unsubscribe = subscribeToAuthSession(applySession);
        const version = currentSessionVersion();
        async function bootstrapAuth() {
            try {
                const stored = await restoreAuthSession(version);
                if (!active || version !== currentSessionVersion()) return;
                if (stored && !isTokenExpired(stored.accessToken)) {
                    applySession(stored);
                } else {
                    await refreshAuthSession(version);
                }
            } catch {
                // A failed refresh already cleared its own session.
                if (active && version === currentSessionVersion()) {
                    await clearAuthSession(version).catch((error) => {
                        console.error('Auth storage error:', error);
                    });
                }
            } finally {
                if (active) setIsBootstrapping(false);
            }
        }

        void bootstrapAuth();
        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    const hasRole = useCallback(
        (...allowedRoles: string[]) => hasAnyRole(session?.roles ?? [], allowedRoles),
        [session]
    );
    const version = currentSessionVersion();
    const updateProfileName = useCallback(
        (fullName: string) => updateAuthProfileName(fullName, version),
        [version]
    );

    const value = useMemo<AuthContextValue>(
        () => ({
            session,
            isBootstrapping,
            isAuthenticated: session !== null,
            signIn,
            updateProfileName,
            signOut,
            hasRole,
        }),
        [session, isBootstrapping, signIn, updateProfileName, signOut, hasRole]
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth phải nằm bên trong AuthProvider');
    }

    return context;
}
