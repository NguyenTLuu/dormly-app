import { Redirect, Unmatched, useLocalSearchParams } from 'expo-router';
import { legacyDashboardDestination } from '@/navigation/legacyDashboard';
import { routeAccess } from '@/permissions/routePolicy';
import { useAuth } from '@/providers/AuthProvider';

export default function NotFound() {
    const { isAuthenticated, hasRole } = useAuth();
    const { 'not-found': segments, ...params } = useLocalSearchParams();

    // Router groups are not public URL segments. Older qualified dashboard
    // links reach this fallback after the two competing public routes merge.
    if (Array.isArray(segments) && segments.length === 2 && segments[1] === 'dashboard') {
        const [group] = segments;
        if (group === '(admin)' || group === '(admin-console)') {
            const pathname = legacyDashboardDestination(
                routeAccess(isAuthenticated, hasRole),
                group
            );
            return <Redirect href={{ pathname, params }} />;
        }
    }

    return <Unmatched />;
}
