import SectionCard from '@/components/ui/SectionCard';
import type { TicketCategory } from '@/features/tickets/ticket.types';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

const ticketCategories: {
    value: TicketCategory;
    label: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    backgroundColor: string;
}[] = [
    {
        value: 'MAINTENANCE',
        label: 'Maintenance',
        description: 'Electricity, water, internet, or repairs',
        icon: 'construct-outline',
        color: '#EA580C',
        backgroundColor: '#FFEDD5',
    },
    {
        value: 'FACILITY',
        label: 'Facility',
        description: 'Furniture, shared spaces, or equipment',
        icon: 'business-outline',
        color: '#2563EB',
        backgroundColor: '#DBEAFE',
    },
    {
        value: 'ROOMMATE',
        label: 'Roommate',
        description: 'Noise, living habits, or roommate concerns',
        icon: 'people-outline',
        color: '#7C3AED',
        backgroundColor: '#EDE9FE',
    },
    {
        value: 'SECURITY',
        label: 'Security',
        description: 'Safety, access, or suspicious activity',
        icon: 'shield-checkmark-outline',
        color: '#DC2626',
        backgroundColor: '#FEE2E2',
    },
    {
        value: 'BILLING',
        label: 'Billing',
        description: 'Fees, invoices, or payment questions',
        icon: 'receipt-outline',
        color: '#0284C7',
        backgroundColor: '#E0F2FE',
    },
    {
        value: 'OTHER',
        label: 'Other',
        description: 'Any concern not listed above',
        icon: 'ellipsis-horizontal-circle-outline',
        color: '#64748B',
        backgroundColor: '#F1F5F9',
    },
];

export default function TicketCategoryPicker({
    value,
    onChange,
    disabled,
}: {
    value: TicketCategory | undefined;
    onChange: (value: TicketCategory) => void;
    disabled: boolean;
}) {
    return (
        <SectionCard
            variant="grouped"
            className="gap-dormly-12"
            style={{ padding: 12 }}
        >
            <View className="gap-dormly-4">
                <View className="flex-row items-center gap-dormly-8">
                    <View className="h-7 w-7 items-center justify-center rounded-lg bg-orange-50">
                        <Ionicons
                            name="grid-outline"
                            size={18}
                            color="#EA580C"
                            accessible={false}
                        />
                    </View>
                    <Text
                        accessibilityRole="header"
                        accessibilityLabel="Ticket category, required"
                        className="shrink font-semibold text-dormly-text-primary"
                        style={{ fontSize: 14, lineHeight: 20 }}
                    >
                        Ticket category
                        <Text className="text-dormly-status-on-danger"> *</Text>
                    </Text>
                </View>
                <Text
                    className="font-medium text-dormly-text-secondary"
                    style={{ fontSize: 12, lineHeight: 16 }}
                >
                    Choose the category that best describes your request.
                </Text>
            </View>
            <View accessibilityRole="radiogroup" className="gap-dormly-8">
                {ticketCategories.map((option) => {
                    const selected = value === option.value;
                    return (
                        <TouchableOpacity
                            key={option.value}
                            activeOpacity={0.75}
                            accessibilityRole="radio"
                            accessibilityLabel={`${option.label}. ${option.description}`}
                            accessibilityState={{
                                checked: selected,
                                selected,
                                disabled,
                            }}
                            disabled={disabled}
                            onPress={() => onChange(option.value)}
                            className="min-h-[56px] flex-row items-center gap-dormly-8 rounded-dormly-control p-dormly-8"
                            style={{
                                borderWidth: 1,
                                borderColor: selected
                                    ? colors.action.primary
                                    : colors.border.decorative,
                                backgroundColor: selected
                                    ? colors.status.info
                                    : colors.surface.default,
                            }}
                        >
                            <View
                                className="h-9 w-9 items-center justify-center rounded-[10px]"
                                style={{
                                    backgroundColor: option.backgroundColor,
                                }}
                            >
                                <Ionicons
                                    name={option.icon}
                                    size={20}
                                    color={option.color}
                                    accessible={false}
                                />
                            </View>
                            <View className="min-w-0 flex-1 gap-dormly-4">
                                <Text
                                    className="text-dormly-text-primary"
                                    style={{
                                        fontSize: 13,
                                        lineHeight: 18,
                                        fontWeight: selected ? '600' : '500',
                                    }}
                                >
                                    {option.label}
                                </Text>
                                <Text
                                    className="font-medium text-dormly-text-secondary"
                                    style={{
                                        fontSize: 12,
                                        lineHeight: 16,
                                        opacity: 0.85,
                                    }}
                                >
                                    {option.description}
                                </Text>
                            </View>
                            <Ionicons
                                name={
                                    selected
                                        ? 'radio-button-on'
                                        : 'radio-button-off'
                                }
                                size={20}
                                color={
                                    selected
                                        ? colors.action.primary
                                        : colors.text.muted
                                }
                                accessible={false}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
        </SectionCard>
    );
}
