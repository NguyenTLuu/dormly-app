import type { PaymentEvidence } from '@/features/invoices/invoice.types';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
export default function InvoicePaymentEvidence({
    invoice,
}: {
    invoice: PaymentEvidence & { status: string };
}) {
    if (invoice.status.trim().toUpperCase() !== 'PAID') return null;
    return (
        <View className="bg-emerald-50 rounded-2xl p-4 gap-4">
            <View className="flex-row gap-2 items-center">
                <Ionicons
                    name="shield-checkmark-outline"
                    color="#166534"
                    size={21}
                />
                <Text className="text-emerald-900 font-bold text-base">
                    Payment confirmation
                </Text>
            </View>
            {invoice.paymentMethod ? (
                <>
                    <View className="flex-row gap-3 items-center">
                        <Ionicons
                            name={
                                invoice.paymentMethod === 'CASH'
                                    ? 'cash-outline'
                                    : 'business-outline'
                            }
                            size={22}
                            color="#166534"
                        />
                        <View className="flex-1">
                            <Text className="text-emerald-900 font-semibold">
                                {invoice.paymentMethod === 'CASH'
                                    ? 'Cash'
                                    : 'Bank transfer'}
                            </Text>
                            <Text
                                selectable
                                className="text-emerald-800 text-sm mt-1"
                            >
                                Reference / receipt:{' '}
                                {invoice.paymentReference || 'Not recorded'}
                            </Text>
                        </View>
                    </View>
                    <View className="border-t border-emerald-200 pt-3 flex-row gap-3 items-center">
                        <Ionicons
                            name="person-circle-outline"
                            size={23}
                            color="#166534"
                        />
                        <View className="flex-1">
                            <Text className="text-emerald-800 text-xs">
                                Confirmed by
                            </Text>
                            <Text
                                selectable
                                className="text-emerald-900 font-semibold mt-1"
                            >
                                {invoice.confirmedByName || 'Not recorded'}
                            </Text>
                        </View>
                    </View>
                    {invoice.paymentNote && (
                        <Text
                            selectable
                            className="text-emerald-900 text-sm leading-6"
                        >
                            {invoice.paymentNote}
                        </Text>
                    )}
                </>
            ) : (
                <Text className="text-emerald-800 text-sm leading-5">
                    No payment evidence was recorded for this older payment.
                </Text>
            )}
        </View>
    );
}
