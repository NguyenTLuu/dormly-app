import { ticketLabel, ticketTone } from '@/utils/student-tickets';
import { Text, View } from 'react-native';

export default function TicketBadge({ value }: { value: string }) {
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
