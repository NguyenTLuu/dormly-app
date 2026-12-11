import type { routeAccess } from '@/permissions/routePolicy';

export function legacyDashboardDestination(
    access: ReturnType<typeof routeAccess>,
    group?: '(admin)' | '(admin-console)'
) {
    if (group !== '(admin)' && access.admin) return '/admin/dashboard';
    if (access.operations) return '/operations/dashboard';
    return '/';
}
