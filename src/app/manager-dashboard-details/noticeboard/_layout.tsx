import { useAuth } from '@/auth/AuthContext';
import { Stack } from 'expo-router';

export default function NoticeboardLayout() {
    const { hasRole } = useAuth();
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="[id]" />
            <Stack.Protected guard={hasRole('ADMIN')}>
                <Stack.Screen name="create" />
            </Stack.Protected>
        </Stack>
    );
}
