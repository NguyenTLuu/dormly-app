import { legacyTicketDestination } from '@/utils/legacy-ticket-route';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function LegacyTicketRedirect() {
    const { type, id } = useLocalSearchParams<{ type: string; id: string }>();
    return <Redirect href={legacyTicketDestination(type, id)} />;
}
