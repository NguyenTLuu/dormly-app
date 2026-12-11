import { serviceLabel } from '@/features/account/student-services.utils';
import { Text, View } from 'react-native';

export function InvoiceStatusBadge({ status }: { status: string }) {
    const palette =
        status === 'PAID'
            ? { bg: '#DCFCE7', text: '#166534' }
            : status === 'OVERDUE'
              ? { bg: '#FEE2E2', text: '#B91C1C' }
              : { bg: '#FEF3C7', text: '#92400E' };
    return (
        <View
            className="self-start rounded-full px-3 py-1"
            style={{ backgroundColor: palette.bg }}
        >
            <Text className="text-xs font-bold" style={{ color: palette.text }}>
                {serviceLabel(status)}
            </Text>
        </View>
    );
}
