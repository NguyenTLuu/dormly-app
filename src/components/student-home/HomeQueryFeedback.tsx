import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

export interface HomeQuery<T> {
    data: T | undefined;
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
}
export default function HomeQueryFeedback({
    error,
    label,
    retry,
}: {
    error: boolean;
    label: string;
    retry: () => unknown;
}) {
    return (
        <View className="gap-3 py-4">
            <View className="flex-row items-center gap-3">
                {error ? (
                    <Ionicons
                        name="cloud-offline-outline"
                        size={23}
                        color="#64748B"
                    />
                ) : (
                    <ActivityIndicator size="small" color="#2563EB" />
                )}
                <Text className="flex-1 text-sm text-slate-600">
                    {error
                        ? `Could not refresh ${label}.`
                        : `Loading ${label}…`}
                </Text>
            </View>
            {error && (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Retry ${label}`}
                    onPress={() => {
                        void retry();
                    }}
                    className="min-h-11 self-start justify-center rounded-xl bg-blue-50 px-4 py-2"
                >
                    <Text className="text-sm font-semibold text-blue-700">
                        Try again
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
}
