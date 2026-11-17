import type { MetricsFilter } from '@/types/ticketInsights';
import { metricsFilter } from '@/utils/ticket-insights';
import { ticketLabel } from '@/utils/student-tickets';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

export default function MetricFilters({
    filter,
    onApply,
}: {
    filter: MetricsFilter;
    onApply: (filter: MetricsFilter) => void;
}) {
    const [open, setOpen] = useState(false);
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [category, setCategory] = useState('ALL');
    const [priority, setPriority] = useState('ALL');
    const count = Object.keys(filter).length;
    return (
        <View>
            <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-sm text-slate-600">
                    {count ? 'Filtered report' : 'All tickets'}
                </Text>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setOpen(!open)}
                    className="min-h-11 flex-row items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                    <Ionicons
                        name="options-outline"
                        size={18}
                        color="#2563EB"
                    />
                    <Text className="text-sm font-semibold text-blue-700">
                        Filters{count ? ` (${count})` : ''}
                    </Text>
                    <Ionicons
                        name={open ? 'chevron-up' : 'chevron-down'}
                        size={14}
                        color="#64748B"
                    />
                </TouchableOpacity>
            </View>
            {open && (
                <View className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 gap-4">
                    <Text className="text-sm text-slate-600">
                        Local time. Leave dates blank for the default period.
                    </Text>
                    <Field label="From" value={from} onChangeText={setFrom} />
                    <Field label="To" value={to} onChangeText={setTo} />
                    <Choices
                        label="Category"
                        values={[
                            'ALL',
                            'MAINTENANCE',
                            'FACILITY',
                            'ROOMMATE',
                            'SECURITY',
                            'BILLING',
                            'OTHER',
                        ]}
                        value={category}
                        onChange={setCategory}
                    />
                    <Choices
                        label="Priority"
                        values={['ALL', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']}
                        value={priority}
                        onChange={setPriority}
                    />
                    <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => {
                            try {
                                onApply(
                                    metricsFilter(from, to, category, priority)
                                );
                                setOpen(false);
                            } catch (error) {
                                toast.error(
                                    error instanceof Error
                                        ? error.message
                                        : 'Check filters.'
                                );
                            }
                        }}
                        className="min-h-11 items-center rounded-xl bg-blue-600 p-3"
                    >
                        <Text className="font-semibold text-white">
                            Apply filters
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        accessibilityRole="button"
                        className="min-h-11 items-center justify-center"
                        onPress={() => {
                            setFrom('');
                            setTo('');
                            setCategory('ALL');
                            setPriority('ALL');
                            onApply({});
                            setOpen(false);
                        }}
                    >
                        <Text className="text-sm font-semibold text-blue-700">
                            Reset filters
                        </Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}
function Field({
    label,
    value,
    onChangeText,
}: {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
}) {
    return (
        <View className="gap-2">
            <Text className="text-sm font-semibold text-slate-700">
                {label}
            </Text>
            <TextInput
                accessibilityLabel={label}
                value={value}
                onChangeText={onChangeText}
                autoCapitalize="none"
                placeholder="YYYY-MM-DDTHH:mm"
                placeholderTextColor="#64748B"
                className="min-h-11 rounded-xl border border-slate-200 p-3 text-slate-900"
            />
        </View>
    );
}
function Choices({
    label,
    values,
    value,
    onChange,
}: {
    label: string;
    values: string[];
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <View className="gap-2">
            <Text className="text-sm font-semibold text-slate-700">
                {label}
            </Text>
            <View className="flex-row flex-wrap gap-2">
                {values.map((item) => (
                    <TouchableOpacity
                        key={item}
                        accessibilityRole="radio"
                        accessibilityLabel={`${label}: ${ticketLabel(item)}`}
                        accessibilityState={{ selected: item === value }}
                        onPress={() => onChange(item)}
                        className={`min-h-11 justify-center rounded-lg px-3 py-2 ${item === value ? 'bg-blue-100' : 'bg-slate-100'}`}
                    >
                        <Text
                            className={`text-sm ${item === value ? 'text-blue-800 font-semibold' : 'text-slate-700'}`}
                        >
                            {ticketLabel(item)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}
