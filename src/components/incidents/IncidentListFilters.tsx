import { FilterChip, filterChipGap } from '@/components/SelectionControls';
import ActionButton from '@/components/ActionButton';
import FormSheet from '@/components/FormSheet';
import { DormlyColors as colors, DormlyPrimitives } from '@/constants/theme';
import type { IncidentFilters } from '@/types/incident';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
    IncidentState,
    incidentControlText,
    useIncidentReferences,
} from './IncidentControls';

import {
    IncidentScopeOptions,
    IncidentScopeTabs,
    incidentOutlineStyle,
    incidentSheetHeight,
    type IncidentScopeTab,
} from './IncidentScopeControls';

const slate = DormlyPrimitives.color.slate;
const tones = {
    neutral: { fill: slate[100], ink: slate[800], border: colors.border.neutral },
    blue: {
        fill: colors.action.secondary,
        ink: colors.status.onInfo,
        border: DormlyPrimitives.color.blue[300],
    },
    amber: {
        fill: colors.status.warning,
        ink: colors.status.onWarning,
        border: '#F7D873',
    },
    green: {
        fill: colors.status.success,
        ink: colors.status.onSuccess,
        border: '#A7EDC0',
    },
    slate: { fill: slate[200], ink: slate[800], border: colors.border.neutral },
    violet: { fill: '#EDE9FE', ink: '#5B21B6', border: '#CFC0F8' },
    red: {
        fill: colors.status.danger,
        ink: colors.status.onDanger,
        border: '#F8B5B5',
    },
} as const;
const statuses = [
    { value: '', label: 'All statuses', tone: 'neutral' },
    { value: 'INVESTIGATING', label: 'Investigating', tone: 'amber' },
    { value: 'IN_PROGRESS', label: 'In progress', tone: 'blue' },
    { value: 'RESTORED', label: 'Restored', tone: 'green' },
    { value: 'CANCELLED', label: 'Cancelled', tone: 'slate' },
] as const;
const types = [
    { value: '', label: 'All types', tone: 'neutral' },
    { value: 'ELECTRICITY', label: 'Electricity', tone: 'amber' },
    { value: 'WATER', label: 'Water', tone: 'blue' },
    { value: 'WIFI', label: 'Wi-Fi', tone: 'violet' },
] as const;
const updateTimes = [
    { value: '', label: 'Any time', tone: 'neutral' },
    { value: 'overdue', label: 'Overdue only', tone: 'red' },
] as const;

function FilterRow<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: readonly { value: T; label: string; tone: keyof typeof tones }[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: filterChipGap, paddingHorizontal: 2 }}
            accessibilityLabel={label}
        >
            {options.map((option) => (
                <FilterChip
                    key={option.value}
                    label={option.label}
                    selected={value === option.value}
                    selectedPalette={tones[option.tone]}
                    onPress={() => onChange(option.value)}
                />
            ))}
        </ScrollView>
    );
}

export function IncidentQuickFilters({
    filters,
    onChange,
}: {
    filters: IncidentFilters;
    onChange: (filters: IncidentFilters) => void;
}) {
    return (
        <View>
            <FilterRow
                label="Incident status"
                options={statuses}
                value={filters.status ?? ''}
                onChange={(value) =>
                    onChange({ ...filters, status: value || undefined })
                }
            />
            <FilterRow
                label="Incident type"
                options={types}
                value={filters.type ?? ''}
                onChange={(value) =>
                    onChange({ ...filters, type: value || undefined })
                }
            />
            <FilterRow
                label="Update time"
                options={updateTimes}
                value={filters.updateOverdue ? 'overdue' : ''}
                onChange={(value) =>
                    onChange({
                        ...filters,
                        updateOverdue: value === 'overdue' || undefined,
                    })
                }
            />
        </View>
    );
}

export default function IncidentListFilters({
    filters,
    onChange,
    onClose,
}: {
    filters: IncidentFilters;
    onChange: (filters: IncidentFilters) => void;
    onClose: () => void;
}) {
    const refs = useIncidentReferences();
    const [tab, setTab] = useState<IncidentScopeTab>('area');
    const isArea = tab === 'area';
    const key = isArea ? 'areaNodeId' : 'ownerId';
    return (
        <FormSheet
            fixedHeight={incidentSheetHeight}
            title="Incident filters"
            onClose={onClose}
            titleStyle={{ fontSize: 16, lineHeight: 22 }}
            footer={
                <View className="flex-row gap-[8px]">
                    <ActionButton
                        size="compact"
                        label="Clear filters"
                        variant="outline"
                        textStyle={incidentControlText}
                        style={[incidentOutlineStyle, { flex: 1 }]}
                        onPress={() => onChange({})}
                    />
                    <ActionButton
                        size="form"
                        label="Done"
                        textStyle={incidentControlText}
                        style={[
                            incidentOutlineStyle,
                            { flex: 1, borderColor: '#1D4ED8' },
                        ]}
                        onPress={onClose}
                    />
                </View>
            }
        >
            <IncidentScopeTabs value={tab} onChange={setTab} />
            <IncidentState
                loading={refs.loading}
                error={refs.error}
                retry={refs.refresh}
            />
            <IncidentScopeOptions
                key={tab}
                label={isArea ? 'Area' : 'Contact'}
                options={isArea ? refs.areas : refs.owners}
                value={filters[key] ?? ''}
                onChange={(id) =>
                    onChange({ ...filters, [key]: id || undefined })
                }
            />
        </FormSheet>
    );
}
