import { Redirect, useLocalSearchParams } from 'expo-router';
import { legacyDashboardDestination } from '@/navigation/legacyDashboard';
import { routeAccess } from '@/permissions/routePolicy';
import { useAuth } from '@/providers/AuthProvider';

export default function LegacyDashboard() {
    const { isAuthenticated, hasRole } = useAuth();
    const params = useLocalSearchParams();
    const pathname = legacyDashboardDestination(routeAccess(isAuthenticated, hasRole));
    return <Redirect href={{ pathname, params }} />;
}
