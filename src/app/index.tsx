import { LabeledButton } from '@/components/ui/ActionButton';
import { entryRoute, routeAccess } from '@/permissions/routePolicy';
import { useAuth } from '@/providers/AuthProvider';
import { Redirect } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

export default function IndexScreen() {
    const { isBootstrapping, isAuthenticated, hasRole, signOut } = useAuth();

    if (isBootstrapping) {
        return (
            <View className="flex-1 items-center justify-center bg-white">
                <ActivityIndicator size="large" color="#2563EB" />
            </View>
        );
    }

    const destination = entryRoute(routeAccess(isAuthenticated, hasRole));
    if (destination) return <Redirect href={destination} />;

    return (
        <View className="flex-1 items-center justify-center bg-white px-6">
            <Text className="text-center text-base text-slate-700">
                This account does not have a supported role. Contact an
                administrator to assign USER, STAFF, or ADMIN.
            </Text>
            <LabeledButton
                size="standard"
                layoutClassName="mt-5"
                colorStyle="saturated"
                colorFamily="red"
                onPress={() => void signOut()}
            >
                {({ label }) => label({ children: 'Log out' })}
            </LabeledButton>
        </View>
    );
}
