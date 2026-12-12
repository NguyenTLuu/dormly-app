import { Stack } from 'expo-router';

export default function OperationsLayout() {
    return (
        <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: 100 }} />
    );
}
