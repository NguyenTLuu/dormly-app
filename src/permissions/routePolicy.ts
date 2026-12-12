type HasRole = (...roles: string[]) => boolean;

export function hasAnyRole(roles: string[], allowedRoles: string[]): boolean {
    const normalize = (role: string) => role.replace(/^ROLE_/, '').toUpperCase();
    return allowedRoles.some((allowed) =>
        roles.some((role) => normalize(role) === normalize(allowed))
    );
}

export function canAccessAdmin(hasRole: HasRole): boolean {
    return hasRole('ADMIN');
}

export function routeAccess(isAuthenticated: boolean, hasRole: HasRole) {
    return {
        auth: !isAuthenticated,
        student: isAuthenticated && hasRole('USER'),
        operations: isAuthenticated && hasRole('ADMIN', 'STAFF'),
        admin: isAuthenticated && canAccessAdmin(hasRole),
    };
}

export function entryRoute(access: ReturnType<typeof routeAccess>) {
    if (access.auth) return '/(auth)/login';
    if (access.operations) return '/operations/dashboard';
    if (access.student) return '/student/home';
    return null;
}
