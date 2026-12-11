import { useRouter } from 'expo-router';
import { IncidentPage } from '@/features/incidents/components/IncidentControls';
import IncidentForm from '@/features/incidents/components/IncidentForm';

export function CreateIncidentScreen() {
    const router = useRouter();
    return (
        <IncidentPage title="New incident">
            <IncidentForm
                onSaved={(id) =>
                    router.replace({
                        pathname: '/operations/dashboard/incidents/[id]',
                        params: { id },
                    })
                }
            />
        </IncidentPage>
    );
}
