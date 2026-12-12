import '@/global.css';

import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { routeAccess } from '@/permissions/routePolicy';
import { AppNotificationsProvider } from '@/providers/AppNotificationsProvider';
import { queryClient } from '@/providers/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Toaster } from 'sonner-native';

function RootNavigator() {
    const { isBootstrapping, isAuthenticated, hasRole } = useAuth();

    if (isBootstrapping) {
        return (
            <View className="flex-1 items-center justify-center bg-white">
                <ActivityIndicator size="large" color="#2563EB" />
            </View>
        );
    }

    const access = routeAccess(isAuthenticated, hasRole);

    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'fade',
                animationDuration: 100,
            }}
        >
            {/* Chỉ mở khi chưa đăng nhập */}
            <Stack.Protected guard={access.auth}>
                <Stack.Screen name="(auth)" />
            </Stack.Protected>

            {/* Resident screens require the backend USER role. */}
            <Stack.Protected guard={access.student}>
                <Stack.Screen name="student" />
                <Stack.Screen name="(user)" />

                <Stack.Screen name="student-request-details" />
                <Stack.Screen name="student-profile-details" />
                <Stack.Screen name="student-services" />
            </Stack.Protected>

            {/* Operational Admin screens are shared by STAFF and ADMIN. */}
            <Stack.Protected guard={access.operations}>
                <Stack.Screen name="operations" />
                <Stack.Screen name="(operator)/admin/system" />
                <Stack.Screen name="dashboard" />
                <Stack.Screen name="(admin)" />

                <Stack.Screen name="manager-details" />
                <Stack.Screen name="manager-dashboard-details" />
                <Stack.Screen name="manager-settings-details" />
                <Stack.Screen name="admin-details" />
            </Stack.Protected>

            <Stack.Protected guard={access.admin}>
                <Stack.Screen name="admin" />
                <Stack.Screen name="(admin-console)" />
            </Stack.Protected>

            {/* Các màn hình dùng chung sau khi đăng nhập */}
            <Stack.Screen name="index" />
        </Stack>
    );
}

export default function RootLayout() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider
                statusBarTranslucent
                navigationBarTranslucent
                preserveEdgeToEdge
                preload={false}
            >
                <QueryClientProvider client={queryClient}>
                    <AuthProvider>
                        <AppNotificationsProvider>
                            <ThemeProvider value={DefaultTheme}>
                                <RootNavigator />

                                <Toaster position="top-center" />
                            </ThemeProvider>
                        </AppNotificationsProvider>
                    </AuthProvider>
                </QueryClientProvider>
            </KeyboardProvider>
        </GestureHandlerRootView>
    );
}
