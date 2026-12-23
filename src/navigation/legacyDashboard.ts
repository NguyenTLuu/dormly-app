import type { routeAccess } from '@/permissions/routePolicy';

export function legacyDashboardDestination(
    access: ReturnType<typeof routeAccess>
) {
    if (access.operations) return '/operations/dashboard';
    return '/';
}
