import { LabeledButton } from '@/components/ui/ActionButton';
import type { StudentInvoice } from '@/features/invoices/student-invoice.types';
import { formatVnd } from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function InvoicePaymentDemo({
    invoice,
}: {
    invoice: StudentInvoice;
}) {
    const [method, setMethod] = useState<'BANK_TRANSFER' | 'CASH'>(
        'BANK_TRANSFER'
    );
    const [finished, setFinished] = useState(false);
    const available = ['UNPAID', 'OVERDUE'].includes(invoiceStatus(invoice));
    return (
        <View className="gap-4">
            <View className="rounded-xl bg-amber-50 p-4 gap-2">
                <Text className="text-amber-900 font-bold">
                    Demo only — no payment is processed
                </Text>
                <Text className="text-amber-800 leading-5">
                    This preview does not transfer money or update the invoice.
                    Contact the dormitory office for verified payment
                    instructions.
                </Text>
            </View>
            <View className="bg-white rounded-2xl p-5 gap-3 border border-slate-200">
                <Text className="text-slate-800 font-bold text-lg">
                    {invoice.studentName || 'Your invoice'}
                </Text>
                <Text className="text-slate-600">
                    {invoice.roomName || 'Room not specified'} · {invoice.month}
                </Text>
                <Text className="text-blue-700 font-bold text-3xl">
                    {formatVnd(Number(invoice.amount))}
                </Text>
                <Text className="text-slate-600">
                    Actual invoice status: {invoiceStatus(invoice)}
                </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
                {(['BANK_TRANSFER', 'CASH'] as const).map((value) => (
                    <TouchableOpacity
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: method === value }}
                        onPress={() => {
                            setMethod(value);
                            setFinished(false);
                        }}
                        className={`p-4 rounded-xl flex-1 min-w-[130px] ${method === value ? 'bg-blue-600' : 'bg-white'}`}
                    >
                        <Text
                            className={
                                method === value
                                    ? 'text-white font-bold'
                                    : 'text-slate-700'
                            }
                        >
                            {value === 'CASH'
                                ? 'Cash at office'
                                : 'Bank transfer'}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View className="bg-white rounded-2xl p-6 items-center gap-3 border border-slate-200">
                <Ionicons
                    name={
                        method === 'CASH' ? 'cash-outline' : 'qr-code-outline'
                    }
                    size={84}
                    color="#64748B"
                />
                <Text className="text-slate-800 font-bold">
                    {method === 'CASH'
                        ? 'Cash receipt preview'
                        : 'QR placeholder'}
                </Text>
                <Text className="text-slate-600 text-center">
                    {method === 'CASH'
                        ? 'Receipt details will be available when the backend payment flow is ready.'
                        : 'This icon is a placeholder, not a payment QR. No bank account or transfer link is connected.'}
                </Text>
            </View>
            {finished && (
                <View
                    accessibilityLiveRegion="polite"
                    className="bg-blue-50 rounded-xl p-4 gap-2"
                >
                    <Text className="text-blue-900 font-bold">
                        Demo completed
                    </Text>
                    <Text className="text-blue-800">
                        Only this preview changed. Your actual invoice remains{' '}
                        {invoiceStatus(invoice)}.
                    </Text>
                </View>
            )}
            {!available && (
                <Text className="text-slate-600">
                    This invoice is not awaiting payment.
                </Text>
            )}
            <LabeledButton
                colorStyle="primary"
                colorFamily={finished ? 'slate' : 'blue'}
                size="form"
                accessibilityRole="button"
                disabled={!available}
                onPress={() => setFinished((value) => !value)}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>
                        {renderLabel({
                            children: finished ? 'Reset demo' : 'Simulate payment (demo)',
                        })}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}
