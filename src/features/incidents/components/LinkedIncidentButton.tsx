import ActionButton from '@/components/ui/ActionButton';
import type { LinkedIncident } from '@/features/incidents/incident.types';
import { ticketLabel } from '@/features/tickets/student-tickets.utils';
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
            colorStyle="outline"
            colorFamily="blue"
            label={`${item.code} · ${item.title} · ${ticketLabel(item.status)}`}
            accessibilityLabel={`View linked incident ${item.code}, ${item.title}`}
            onPress={() =>
                router.push({
                    pathname: operator
                        ? '/operations/dashboard/incidents/[id]'
                        : '/student/requests/incidents/[id]',
                    params: { id: item.id },
                })
            }
        />
    );
}
