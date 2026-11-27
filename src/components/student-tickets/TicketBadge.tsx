import DomainStatusBadge from '@/components/DomainStatusBadge';
import { ticketLabel, ticketTone } from '@/utils/student-tickets';
import { Text, View } from 'react-native';

export default function TicketBadge({ value, ...props }: { value: string } & ({ variant?: 'legacy'; domain?: never } | { variant: 'everyday'; domain: 'status' | 'priority' })) {
    if (props.variant === 'everyday') return <DomainStatusBadge domain={props.domain === 'status' ? 'ticket' : 'ticketPriority'} value={value} />;
    const tone = ticketTone(value);
    return (
        <View
            className="self-start rounded-full px-2.5 py-1"
            style={{ backgroundColor: tone.bg }}
        >
            <Text className="text-xs font-bold" style={{ color: tone.color }}>
                {ticketLabel(value)}
            </Text>
        </View>
    );
}
