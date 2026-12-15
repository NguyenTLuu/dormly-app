import TransferRequestCard from '@/features/transfers/components/TransferRequestCard';
import type { ManagerTransfer } from '@/features/transfers/manager-transfer.api';
import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import { formatLabel, statusPalette } from '@/features/requests/request-list-presentation.utils';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

export function TransferCard({ item }: { item: ManagerTransfer }) {
    const router = useRouter();
    const execution = transferExecutionLabel(item);
    const status = formatLabel(item.status);
    const palette = statusPalette(item.status);

    return (
        <TransferRequestCard
            item={item}
            onPress={() => router.push({
                pathname: '/operations/details/transfer/[id]',
                params: { id: item.id },
            })}
            accessibilityLabel={`Review room transfer ${item.id.slice(0, 8)}, ${status}${execution ? `, ${execution}` : ''}`}
            statusBadge={(
                <View className="self-start rounded-full px-2.5 py-1 mt-0.5" style={{ backgroundColor: palette.background }}>
                    <Text className="text-[10px] font-bold" style={{ color: palette.text }}>
                        {status}
                    </Text>
                </View>
            )}
        />
    );
}
