import { useAuth } from '@/auth/AuthContext';
import { Stack } from 'expo-router';

export default function DashboardDetailsLayout() {
    const isAdmin = useAuth().hasRole('ADMIN');
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={isAdmin}>
                <Stack.Screen name="account-requests" />
            </Stack.Protected>
        </Stack>
    );
}
