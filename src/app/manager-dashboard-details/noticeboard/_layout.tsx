import { useAuth } from '@/providers/AuthProvider';
import { canAccessAdmin } from '@/permissions/routePolicy';
import { Stack } from 'expo-router';

export default function NoticeboardLayout() {
    const { hasRole } = useAuth();
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="[id]" />
            <Stack.Protected guard={canAccessAdmin(hasRole)}>
                <Stack.Screen name="create" />
            </Stack.Protected>
        </Stack>
    );
}
