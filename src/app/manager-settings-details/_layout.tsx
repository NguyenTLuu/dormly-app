import { useAuth } from '@/auth/AuthContext';
import { Stack } from 'expo-router';

export default function SettingsDetailsLayout() {
    const isAdmin = useAuth().hasRole('ADMIN');
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={isAdmin}>
                <Stack.Screen name="activity-log" />
            </Stack.Protected>
        </Stack>
    );
}
