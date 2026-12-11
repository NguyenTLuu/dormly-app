import { LabeledButton } from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View } from 'react-native';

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
    variant = 'legacy',
}: {
    error: boolean;
    label: string;
    retry: () => unknown;
    variant?: 'legacy' | 'everyday';
}) {
    if (variant === 'everyday') return <AsyncState kind={error ? 'error' : 'loading'}
        title={error ? `Could not refresh ${label}.` : `Loading ${label}…`}
        action={error ? { label: 'Try again', accessibilityLabel: `Retry ${label}`, onPress: () => { void retry(); } } : undefined} />;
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
                <LabeledButton
                    colorStyle="outline"
                    colorFamily="blue"
                    size="standard"
                    layoutClassName="self-start"
                    accessibilityRole="button"
                    accessibilityLabel={`Retry ${label}`}
                    onPress={() => {
                        void retry();
                    }}
                    className="justify-center"
                >
                    {({ label: renderLabel }) => (
                        <>{renderLabel({ children: <>Try again</> })}</>
                    )}
                </LabeledButton>
            )}
        </View>
    );
}
