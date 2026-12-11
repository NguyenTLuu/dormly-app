import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const activeTintColor = '#208AEF';
const inactiveTintColor = '#64748B';

export default function AdminTabLayout() {
    const insets = useSafeAreaInsets();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: activeTintColor,
                tabBarInactiveTintColor: inactiveTintColor,
                tabBarStyle: {
                    height: 65 + insets.bottom,
                    paddingTop: 10,
                    paddingBottom: 10 + insets.bottom,
                },
                tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: 'Overview',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="grid-outline"
                            size={22}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="users"
                options={{
                    title: 'Users',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="people-outline"
                            size={22}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="tickets"
                options={{
                    title: 'Tickets',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="ticket-outline"
                            size={22}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="invoices"
                options={{
                    title: 'Invoices',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="receipt-outline"
                            size={22}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="announcements"
                options={{
                    title: 'Notices',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="megaphone-outline"
                            size={22}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
