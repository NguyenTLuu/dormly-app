import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity } from 'react-native';

export default function SlaReportButton() {
    const router = useRouter();
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open ticket SLA report"
            onPress={() => router.push('/admin-details/ticket-metrics')}
            className="min-h-11 flex-row items-center gap-2 rounded-xl border border-white/40 px-3 py-2"
        >
            <Ionicons name="stats-chart-outline" size={19} color="white" />
            <Text className="text-white text-sm font-semibold">SLA</Text>
        </TouchableOpacity>
    );
}
