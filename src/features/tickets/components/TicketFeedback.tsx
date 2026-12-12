import { LabeledButton } from '@/components/ui/ActionButton';
import AsyncState, { type AsyncPresentation } from '@/components/feedback/AsyncState';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View } from 'react-native';

export default function TicketFeedback({
    loading,
    title,
    message,
    onRetry,
    actionLabel,
    ...presentation
}: {
    loading?: boolean;
    title: string;
    message?: string;
    onRetry?: () => void;
    actionLabel?: string;
} & AsyncPresentation) {
    if (presentation.variant === 'everyday') return <AsyncState kind={presentation.kind} title={title} message={message} announcement={presentation.announcement}
        action={onRetry ? { label: actionLabel ?? 'Try again', onPress: onRetry } : undefined} />;
    return (
        <View className="bg-white rounded-2xl p-5 items-center gap-3">
            {loading ? (
                <ActivityIndicator color="#2563EB" />
            ) : (
                <Ionicons
                    name={onRetry ? 'cloud-offline-outline' : 'ticket-outline'}
                    color="#64748B"
                    size={28}
                />
            )}
            <Text className="text-slate-800 font-bold text-center">
                {title}
            </Text>
            {message ? (
                <Text className="text-slate-600 text-center leading-5">
                    {message}
                </Text>
            ) : null}
            {onRetry ? (
                <LabeledButton
                    colorStyle="outline"
                    colorFamily="blue"

                    size="standard"
                    accessibilityRole="button"
                    onPress={onRetry}
                >
                    {({ label: renderLabel }) => (
                        <>{renderLabel({ children: <>Try again</> })}</>
                    )}
                </LabeledButton>
            ) : null}
        </View>
    );
}
