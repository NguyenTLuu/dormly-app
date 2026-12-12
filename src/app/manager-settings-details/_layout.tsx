import { useAuth } from '@/providers/AuthProvider';
import { canAccessAdmin } from '@/permissions/routePolicy';
import { Stack } from 'expo-router';

export default function SettingsDetailsLayout() {
    const isAdmin = canAccessAdmin(useAuth().hasRole);
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={isAdmin}>
                <Stack.Screen name="activity-log" />
            </Stack.Protected>
        </Stack>
    );
}
