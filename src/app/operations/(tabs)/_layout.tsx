import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const activeTintColor = '#208AEF';
const inactiveTintColor = '#64748B';

export default function AdminTabLayout() {
    const insets = useSafeAreaInsets();
    const size = 22;
    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: activeTintColor,
                tabBarInactiveTintColor: inactiveTintColor,
                tabBarStyle: {
                    height: 65 + insets.bottom,
                    paddingBottom: 10 + insets.bottom,
                    paddingTop: 10,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '500',
                },
                headerShown: false,
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: 'Dashboard',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="pie-chart"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="requests"
                options={{
                    title: 'Requests',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="clipboard"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="management"
                options={{
                    title: 'Manage',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="business"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="resident"
                options={{
                    title: 'Resident',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="people"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="settings"
                            size={24}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
