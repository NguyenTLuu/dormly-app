import { LabeledButton } from '@/components/ui/ActionButton';
import { recordInvoicePayment } from '@/features/invoices/invoice.api';
import { useAuth } from '@/providers/AuthProvider';
import {
    ManagementSheet,
    ManagementInput,
} from '@/components/forms/ManagementFormControls';
import type { AdminInvoice, PaymentConfirmation } from '@/features/invoices/invoice.types';
import { paymentInput } from '@/features/invoices/invoice-payment.utils';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
export default function InvoicePaymentForm({
    invoice,
    onClose,
    onSaved,
    onConflict,
}: {
    invoice: AdminInvoice;
    onClose: () => void;
    onSaved: (invoice: AdminInvoice) => unknown | Promise<unknown>;
    onConflict: () => unknown | Promise<unknown>;
}) {
    const { hasRole } = useAuth();
    const [method, setMethod] =
        useState<PaymentConfirmation['method']>('BANK_TRANSFER');
    const [reference, setReference] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const locked = useRef(false);
    const payment = useMutation({
        mutationFn: (input: PaymentConfirmation) =>
            recordInvoicePayment(invoice.id, input),
        retry: false,
        onSuccess: async (saved) => {
            await onSaved(saved);
            toast.success('Payment receipt recorded');
            onClose();
        },
        onError: async (error) => {
            if (isAxiosError(error) && error.response?.status === 409) {
                toast.error(
                    'Another staff member already confirmed this payment. Loading the recorded evidence.'
                );
                await onConflict();
                onClose();
                return;
            }
            const details = isAxiosError(error)
                ? error.response?.data
                : undefined;
            const message = Array.isArray(details?.result)
                ? details.result
                      .map(
                          (item: { field?: string; message?: string }) =>
                              item.message
                      )
                      .filter(Boolean)
                      .join('\n')
                : details?.message;
            setError(
                message ||
                    (error instanceof Error
                        ? error.message
                        : 'Could not confirm payment. Your input has been kept.')
            );
        },
        onSettled: () => {
            locked.current = false;
        },
    });
    const submit = () => {
        if (locked.current) return;
        try {
            if (
                !hasRole('ADMIN', 'STAFF') ||
                !['UNPAID', 'OVERDUE'].includes(invoice.status)
            )
                throw new Error(
                    'Payment confirmation is unavailable. Refresh this invoice.'
                );
            const input = { method, reference, note };
            paymentInput(input);
            setError('');
            locked.current = true;
            payment.mutate(input);
        } catch (error) {
            setError(
                error instanceof Error ? error.message : 'Check the form.'
            );
        }
    };
    return (
        <ManagementSheet
            title="Confirm payment received"
            onClose={onClose}
            busy={payment.isPending}
        >
            <Text className="text-slate-700">
                Record money already received for{' '}
                {Number(invoice.amount).toLocaleString('vi-VN')} VND. This
                records a receipt; it does not initiate a bank transfer.
            </Text>
            <View className="flex-row gap-2">
                {(['BANK_TRANSFER', 'CASH'] as const).map((value) => (
                    <TouchableOpacity
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: method === value }}
                        disabled={payment.isPending}
                        onPress={() => setMethod(value)}
                        className={`flex-1 rounded-xl border p-3 ${method === value ? 'bg-blue-50 border-blue-600' : 'border-slate-200'}`}
                    >
                        <Text className="text-slate-800 font-bold">
                            {value === 'CASH' ? 'Cash' : 'Bank transfer'}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <ManagementInput
                label={
                    method === 'BANK_TRANSFER'
                        ? 'Bank transaction reference (required)'
                        : 'Receipt number (optional)'
                }
                value={reference}
                onChangeText={setReference}
                maxLength={100}
                autoCapitalize="none"
                editable={!payment.isPending}
            />
            <ManagementInput
                label="Confirmation note (optional, max 500 characters)"
                value={note}
                onChangeText={setNote}
                maxLength={500}
                multiline
                editable={!payment.isPending}
            />
            {Boolean(error) && (
                <Text accessibilityRole="alert" className="text-red-700">
                    {error}
                </Text>
            )}
            <LabeledButton
                colorStyle="primary"
                colorFamily="green"
                size="form"
                accessibilityRole="button"
                disabled={payment.isPending}
                onPress={submit}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>
                        {renderLabel({
                            children: payment.isPending
                                ? 'Recording…'
                                : 'Confirm money received',
                        })}
                    </>
                )}
            </LabeledButton>
            <LabeledButton
                colorStyle="outline"
                colorFamily="slate"
                size="form"
                disabled={payment.isPending}
                onPress={onClose}
                className="items-center"
            >
                {({ label: renderLabel }) => <>{renderLabel({ children: <>Cancel</> })}</>}
            </LabeledButton>
        </ManagementSheet>
    );
}
