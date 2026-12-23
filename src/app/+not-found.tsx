import { Redirect, Unmatched, useLocalSearchParams } from 'expo-router';
import { legacyDashboardDestination } from '@/navigation/legacyDashboard';
import { routeAccess } from '@/permissions/routePolicy';
import { useAuth } from '@/providers/AuthProvider';

export default function NotFound() {
    const { isAuthenticated, hasRole } = useAuth();
    const { 'not-found': segments, ...params } = useLocalSearchParams();

    // Preserve the older qualified bookmark for Operations Dashboard.
    if (Array.isArray(segments) && segments.length === 2 && segments[1] === 'dashboard') {
        const [group] = segments;
        if (group === '(admin)') {
            const pathname = legacyDashboardDestination(
                routeAccess(isAuthenticated, hasRole)
            );
            return <Redirect href={{ pathname, params }} />;
        }
    }

    return <Unmatched />;
}
