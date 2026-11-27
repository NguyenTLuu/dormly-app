import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity } from 'react-native';

export default function SlaReportButton({
    variant = 'legacy',
}: {
    variant?: 'legacy' | 'everyday';
}) {
    const router = useRouter();
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open ticket SLA report"
            onPress={() => router.push('/admin-details/ticket-metrics')}
            className={
                variant === 'everyday'
                    ? 'min-h-[48px] min-w-[48px] flex-row items-center gap-dormly-8 rounded-dormly-button border border-white/40 px-dormly-12 py-dormly-8'
                    : 'min-h-11 flex-row items-center gap-2 rounded-xl border border-white/40 px-3 py-2'
            }
        >
            <Ionicons
                name="stats-chart-outline"
                size={19}
                color="white"
                accessible={variant === 'everyday' ? false : undefined}
            />
            <Text
                className={
                    variant === 'everyday'
                        ? 'text-white text-dormly-supporting font-semibold'
                        : 'text-white text-sm font-semibold'
                }
            >
                SLA
            </Text>
        </TouchableOpacity>
    );
}
