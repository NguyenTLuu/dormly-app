import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import { FilterChip } from '@/components/forms/SelectionControls';
import AsyncState, { type AsyncPresentation } from '@/components/feedback/AsyncState';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import { Ionicons } from '@expo/vector-icons';
import type { AdminInvoice } from '@/features/invoices/invoice.types';
import { formatVnd, serviceLabel } from '@/features/account/student-services.utils';
import { invoiceStatus } from '@/features/invoices/invoice-billing.utils';
import {
    billingMonth,
    invoiceDate,
    invoiceFilters,
    type InvoiceFilter,
} from '@/features/invoices/invoice-management.utils';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

export function feeIcon(category: string): keyof typeof Ionicons.glyphMap {
    const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
        ROOM_RENT: 'bed-outline',
        ELECTRICITY: 'flash-outline',
        WATER: 'water-outline',
        SERVICE: 'construct-outline',
    };
    return icons[category] || 'receipt-outline';
}
export function InvoiceStatusBadge({
    status,
    variant = 'legacy',
}: {
    status: string;
    variant?: 'legacy' | 'everyday';
}) {
    if (variant === 'everyday')
        return <DomainStatusBadge domain="invoice" value={status} />;
    const tone =
        status === 'PAID'
            ? {
                  bg: '#DCFCE7',
                  ink: '#166534',
                  icon: 'checkmark-circle-outline' as const,
              }
            : status === 'OVERDUE'
              ? {
                    bg: '#FEE2E2',
                    ink: '#991B1B',
                    icon: 'alert-circle-outline' as const,
                }
              : {
                    bg: '#FEF3C7',
                    ink: '#92400E',
                    icon: 'time-outline' as const,
                };
    return (
        <View
            className="flex-row items-center gap-1 rounded-lg px-2 py-1.5 self-start"
            style={{ backgroundColor: tone.bg }}
        >
            <Ionicons name={tone.icon} size={15} color={tone.ink} />
            <Text style={{ color: tone.ink }} className="text-xs font-semibold">
                {serviceLabel(status)}
            </Text>
        </View>
    );
}
export function InvoiceFilters({
    selected,
    counts,
    onChange,
}: {
    selected: InvoiceFilter;
    counts: Record<InvoiceFilter, number> | null;
    onChange: (value: InvoiceFilter) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const narrow = width < 360 || fontScale > 1.2;
    return (
        <View
            accessibilityRole="radiogroup"
            className="flex-row flex-wrap rounded-2xl bg-slate-100 p-1 gap-[8px]"
        >
            {invoiceFilters.map((filter) => (
                <FilterChip
                    key={filter}
                    label={counts ? serviceLabel(filter) : serviceLabel(filter) + ' · —'}
                    accessibilityLabel={serviceLabel(filter) + ' invoices' + (counts ? ', ' + counts[filter] : '')}
                    count={counts?.[filter]}
                    selected={selected === filter}
                    selectedPalette={{
                        fill: '#2563EB',
                        ink: '#FFFFFF',
                        border: '#2563EB',
                    }}
                    onPress={() => onChange(filter)}
                    style={{
                        width: narrow ? '48%' : undefined,
                        flexGrow: 1,
                        flexBasis: narrow ? undefined : 0,
                    }}
                />
            ))}
        </View>
    );
}
export function InvoiceListRow({
    invoice,
    now,
    onPress,
}: {
    invoice: AdminInvoice;
    now: number;
    onPress: () => void;
}) {
    const status = invoiceStatus(invoice, now);
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Open ${serviceLabel(invoice.feeCategory)} invoice for ${invoice.studentName || 'resident'}, ${formatVnd(Number(invoice.amount))}, ${serviceLabel(status)}`}
            onPress={onPress}
            activeOpacity={0.75}
            className="rounded-2xl bg-white border border-slate-200 p-4 gap-3 shadow-dormly-card"
        >
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 rounded-xl bg-blue-50 items-center justify-center">
                    <Ionicons
                        name={feeIcon(invoice.feeCategory)}
                        size={22}
                        color="#2563EB"
                    />
                </View>
                <View className="flex-1">
                    <Text className="text-slate-800 font-bold text-base">
                        {serviceLabel(invoice.feeCategory)}
                    </Text>
                    <Text className="text-slate-500 text-xs mt-0.5">
                        {billingMonth(invoice.month)}
                    </Text>
                </View>
                <InvoiceStatusBadge status={status} />
            </View>
            <View className="flex-row flex-wrap items-center gap-y-2 gap-x-3">
                <View style={{ flexGrow: 1, flexBasis: 100 }}>
                    <Text className="text-slate-800 font-semibold">
                        {invoice.studentName || 'Resident unavailable'}
                    </Text>
                    <View className="flex-row items-center gap-1 mt-1">
                        <Ionicons
                            name="location-outline"
                            size={13}
                            color="#64748B"
                        />
                        <Text className="text-slate-600 text-xs flex-1">
                            {[invoice.roomName, invoice.blockName]
                                .filter(Boolean)
                                .join(' · ') || 'Room unavailable'}
                        </Text>
                    </View>
                </View>
                <Text
                    className="text-slate-900 text-xl font-bold"
                    style={{ fontVariant: ['tabular-nums'], flexShrink: 1 }}
                >
                    {formatVnd(Number(invoice.amount))}
                </Text>
            </View>
            <View className="border-t border-slate-100 pt-2.5 flex-row items-center gap-1.5">
                <Ionicons
                    name={
                        status === 'PAID'
                            ? 'checkmark-done-outline'
                            : 'calendar-outline'
                    }
                    size={15}
                    color={status === 'OVERDUE' ? '#B91C1C' : '#64748B'}
                />
                <Text
                    className={`text-xs flex-1 ${status === 'OVERDUE' ? 'text-red-700' : 'text-slate-600'}`}
                >
                    {status === 'PAID'
                        ? 'Payment received'
                        : 'Due ' + invoiceDate(invoice.dueDate)}
                </Text>
                <Ionicons name="chevron-forward" size={17} color="#64748B" />
            </View>
        </TouchableOpacity>
    );
}
export function InvoiceState({
    loading,
    error,
    onRetry,
    actionLabel,
    title,
    message,
    ...presentation
}: {
    loading?: boolean;
    error?: boolean;
    onRetry?: () => void;
    title: string;
    message: string;
    actionLabel?: string;
} & AsyncPresentation) {
    if (presentation.variant === 'everyday')
        return (
            <AsyncState
                kind={presentation.kind}
                title={title}
                message={message}
                announcement={presentation.announcement}
                action={
                    onRetry
                        ? {
                              label:
                                  actionLabel ??
                                  (error ? 'Try again' : 'Clear filters'),
                              onPress: onRetry,
                          }
                        : undefined
                }
            />
        );
    return (
        <View className="rounded-2xl bg-white border border-slate-200 p-5 gap-3 items-center">
            <Ionicons
                name={
                    error
                        ? 'cloud-offline-outline'
                        : loading
                          ? 'receipt-outline'
                          : 'checkmark-circle-outline'
                }
                size={30}
                color={error ? '#B91C1C' : '#2563EB'}
            />
            <Text className="text-slate-800 font-bold text-base text-center">
                {title}
            </Text>
            <Text className="text-slate-600 text-sm text-center">
                {message}
            </Text>
            {onRetry && (
                <LabeledButton

                    size="compact"
                    accessibilityRole="button"
                    onPress={onRetry}
                    className="bg-blue-50"
                >
                    <ButtonLabel className="text-blue-700">
                        {error ? 'Try again' : 'Clear filters'}
                    </ButtonLabel>
                </LabeledButton>
            )}
        </View>
    );
}
