import ActionButton from '@/components/ActionButton';
import type { LinkedIncident } from '@/types/incident';
import { ticketLabel } from '@/utils/student-tickets';
import { useRouter } from 'expo-router';

export default function LinkedIncidentButton({
    item,
    operator = false,
}: {
    item: LinkedIncident;
    operator?: boolean;
}) {
    const router = useRouter();
    return (
        <ActionButton
            size="standard"
            variant="secondary"
            label={`${item.code} · ${item.title} · ${ticketLabel(item.status)}`}
            accessibilityLabel={`View linked incident ${item.code}, ${item.title}`}
            onPress={() =>
                router.push({
                    pathname: operator
                        ? '/manager-dashboard-details/incidents/[id]'
                        : '/student-request-details/incidents/[id]',
                    params: { id: item.id },
                })
            }
        />
    );
}
