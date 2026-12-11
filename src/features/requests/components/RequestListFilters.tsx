import { FilterChip } from '@/components/forms/SelectionControls';
import { ManagerTicket } from '@/features/tickets/manager-ticket.api';
import { ScrollView, View } from 'react-native';
import { priorityPalette, statusPalette, formatLabel } from '@/features/requests/request-list-presentation.utils';

// Category accents match the operational Dashboard; these are not status colors.
const ticketPriorities: ManagerTicket['priority'][] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

export function PriorityFilterRow({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-[4px]"
        >
            <View className="flex-row gap-[8px]">
                <FilterChip
                    label="All priorities"
                    selected={value === 'ALL'}
                    selectedPalette={{
                        fill: '#E0F2FE',
                        ink: '#0369A1',
                        border: '#38BDF8',
                    }}
                    onPress={() => onChange('ALL')}
                />
                {ticketPriorities.map((option) => {
                    const palette = priorityPalette(option);
                    const active = value === option;

                    return (
                        <FilterChip
                            key={option}
                            label={formatLabel(option)}
                            selected={active}
                            selectedPalette={{
                                fill: palette.background,
                                ink: palette.text,
                                border: palette.border,
                            }}
                            onPress={() => onChange(option)}
                        />
                    );
                })}
            </View>
        </ScrollView>
    );
}

export function FilterRow({
    options,
    value,
    onChange,
}: {
    options: string[];
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-[4px]"
        >
            <View className="flex-row gap-[8px]">
                {options.map((option) => (
                    <FilterChip
                        key={option}
                        label={formatLabel(option)}
                        selected={value === option}
                        selectedPalette={{
                            fill: '#EFF6FF',
                            ink: '#1D4ED8',
                            border: '#93C5FD',
                        }}
                        onPress={() => onChange(option)}
                    />
                ))}
            </View>
        </ScrollView>
    );
}

export function StatusRow({
    options,
    value,
    onChange,
    counts,
}: {
    options: string[];
    value: string;
    onChange: (value: string) => void;
    counts: { status: string }[];
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-[4px]"
        >
            <View className="flex-row gap-[8px]">
                {options.map((option) => {
                    const palette = statusPalette(option);
                    const active = value === option;

                    return (
                        <FilterChip
                            key={option}
                            label={formatLabel(option)}
                            count={
                                counts.filter((item) => item.status === option)
                                    .length
                            }
                            selected={active}
                            selectedPalette={{
                                fill: palette.solid,
                                ink: '#FFFFFF',
                                border: palette.solid,
                            }}
                            onPress={() => onChange(option)}
                        />
                    );
                })}
            </View>
        </ScrollView>
    );
}
