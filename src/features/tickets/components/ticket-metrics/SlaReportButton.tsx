import HeaderActionButton from '@/components/layout/header/HeaderActionButton';
import { useRouter } from 'expo-router';

export default function SlaReportButton() {
    const router = useRouter();
    return (
        <HeaderActionButton
            label="SLA"
            icon="stats-chart-outline"
            accessibilityLabel="Open ticket SLA report"
            onPress={() => router.push('/operations/ticket-metrics')}
        />
    );
}
