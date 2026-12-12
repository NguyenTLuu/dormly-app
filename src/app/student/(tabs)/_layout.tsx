import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppNotifications } from '@/providers/AppNotificationsProvider';

const activeTintColor = '#208AEF';
const inactiveTintColor = '#64748B';

export default function UserTabsLayout() {
    const inbox = useAppNotifications();
    const size = 22;
    const insets = useSafeAreaInsets();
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
                name="home"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="home"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="room"
                options={{
                    title: 'Room',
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
                name="notification"
                options={{
                    title: 'Notification',
                    tabBarBadge: inbox.unread > 0 ? inbox.unread : undefined,
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="notifications"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name="person"
                            size={size}
                            color={focused ? activeTintColor : inactiveTintColor}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
