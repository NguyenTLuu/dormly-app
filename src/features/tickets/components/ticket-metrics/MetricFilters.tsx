import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncidentOwners } from '@/features/incidents/incident.api';
import { getStayLocations } from '@/features/room-assignments/student-stay.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import FormField from '@/components/forms/FormField';
import FormSheet from '@/components/forms/FormSheet';
import { FilterChip, filterChipGap } from '@/components/forms/SelectionControls';
import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import {
    DormlyColors as colors,
    DormlyPrimitives,
    DormlyTypography as type,
} from '@/theme/theme';
import type { MetricsFilter } from '@/features/tickets/ticket-insights.types';
import { vietnamTimeInput } from '@/features/reports/report-dates.utils';
import { stayLocation } from '@/features/room-assignments/student-stay.utils';
import { ticketLabel } from '@/features/tickets/student-tickets.utils';
import { metricsFilter } from '@/features/tickets/ticket-insights.utils';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

const categories = [
    'ALL',
    'MAINTENANCE',
    'FACILITY',
    'ROOMMATE',
    'SECURITY',
    'BILLING',
    'OTHER',
];
const priorities = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const cohorts = ['LIVE', 'DEMO'];
const unassigned = 'UNASSIGNED';
const labelStyle = type.status;
const captionStyle = { ...type.caption, fontSize: 12, lineHeight: 16 };
const fieldStyle = { ...type.navigation, minHeight: 48, paddingVertical: 6 };
const buttonStyle = {
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 12,
};
const selectedPalette = {
    fill: colors.action.secondary,
    ink: colors.status.onInfo,
    border: DormlyPrimitives.color.blue[300],
};

function dateInput(instant?: string, inclusiveEnd = false) {
    if (!instant) return '';
    const local = vietnamTimeInput(instant);
    if (!local.endsWith('T00:00')) return local;
    // A date-only end is stored as midnight at the start of the following day.
    if (!inclusiveEnd) return local.slice(0, 10);
    const previousDay = new Date(Date.parse(instant) - 86_400_000);
    return vietnamTimeInput(previousDay.toISOString()).slice(0, 10);
}

function filterDraft(filter: MetricsFilter) {
    return {
        from: dateInput(filter.from),
        to: dateInput(filter.to, true),
        category: filter.category ?? 'ALL',
        priority: filter.priority ?? 'ALL',
        cohort: filter.cohort ?? 'LIVE',
        area: filter.buildingNodeId ?? '',
        assignee: filter.unassigned ? unassigned : (filter.assigneeId ?? ''),
    };
}

export default function MetricFilters({
    filter,
    onApply,
    onClose,
}: {
    filter: MetricsFilter;
    onApply: (filter: MetricsFilter) => void;
    onClose: () => void;
}) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const [draft, setDraft] = useState(() => filterDraft(filter));
    const [error, setError] = useState('');
    const locations = useQuery({
        queryKey: incidentKeys.areas(scope),
        queryFn: getStayLocations,
        enabled: Boolean(session?.userId),
    });
    const owners = useQuery({
        queryKey: incidentKeys.owners(scope),
        queryFn: getIncidentOwners,
        enabled: Boolean(session?.userId),
    });
    const update = (key: keyof typeof draft, value: string) => {
        setDraft((current) => ({ ...current, [key]: value }));
        if (key === 'from' || key === 'to') setError('');
    };
    const apply = () => {
        try {
            onApply({
                ...metricsFilter(
                    draft.from,
                    draft.to,
                    draft.category,
                    draft.priority
                ),
                ...(draft.cohort === 'DEMO' ? { cohort: 'DEMO' } : {}),
                ...(draft.area ? { buildingNodeId: draft.area } : {}),
                ...(draft.assignee === unassigned
                    ? { unassigned: true }
                    : draft.assignee
                      ? { assigneeId: draft.assignee }
                      : {}),
            });
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : 'Check the filters and try again.'
            );
        }
    };
    const loadingOptions = locations.isLoading || owners.isLoading;

    return (
        <FormSheet
            title="SLA report filters"
            titleStyle={{ ...type.detailTitle, fontSize: 16, lineHeight: 22 }}
            headerLeading={
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
                    <Ionicons
                        name="options-outline"
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
            }
            onClose={onClose}
            fixedHeight="88%"
            contentContainerStyle={{ gap: 12 }}
            footer={
                <View
                    style={{
                        gap: 8,
                        borderTopWidth: 1,
                        borderTopColor: colors.border.decorative,
                        paddingTop: 8,
                    }}
                >
                    {error ? (
                        <Text
                            accessibilityRole="alert"
                            style={[
                                captionStyle,
                                { color: colors.action.destructive },
                            ]}
                        >
                            {error}
                        </Text>
                    ) : null}
                    <View
                        style={{
                            flexDirection: stack ? 'column' : 'row',
                            gap: 8,
                        }}
                    >
                        <ActionButton
                            size="compact"
                            label="Reset filters"
                            colorStyle="borderless"
                            colorFamily="slate"
                            textStyle={labelStyle}
                            style={[buttonStyle, !stack && { flex: 1 }]}
                            onPress={() => onApply({})}
                        />
                        <ActionButton
                            colorStyle="primary"
                            colorFamily="blue"
                            size="form"
                            label="Apply filters"
                            textStyle={labelStyle}
                            style={[buttonStyle, !stack && { flex: 1 }]}
                            onPress={apply}
                        />
                    </View>
                </View>
            }
        >
            <FilterSection title="Date range">
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}
                >
                    {(['from', 'to'] as const).map((key) => (
                        <FormField
                            key={key}
                            label={key === 'from' ? 'From' : 'To'}
                            value={draft[key]}
                            onChangeText={(value) => update(key, value)}
                            placeholder="YYYY-MM-DD"
                            autoCapitalize="none"
                            autoCorrect={false}
                            focusAppearance="border"
                            labelStyle={labelStyle}
                            style={fieldStyle}
                            containerProps={{
                                style: { flex: stack ? undefined : 1 },
                            }}
                        />
                    ))}
                </View>
                <Text style={[captionStyle, { color: colors.text.muted }]}>
                    Vietnam time. The end date includes the full day. Leave
                    dates blank for all dates.
                </Text>
            </FilterSection>
            <FilterSection title="Ticket details">
                <Choices
                    label="Category"
                    values={categories}
                    value={draft.category}
                    onChange={(value) => update('category', value)}
                />
                <Choices
                    label="Priority"
                    values={priorities}
                    value={draft.priority}
                    onChange={(value) => update('priority', value)}
                />
                <Choices
                    label="Data"
                    values={cohorts}
                    value={draft.cohort}
                    onChange={(value) => update('cohort', value)}
                />
            </FilterSection>
            <FilterSection title="Area and assignee">
                <ManagementChoice
                    label="Area"
                    value={draft.area}
                    options={[
                        { value: '', label: 'All areas' },
                        ...(locations.data ?? []).map((node) => {
                            const entry = stayLocation(
                                node.id,
                                locations.data ?? []
                            );
                            return {
                                value: node.id,
                                label: [entry.location, entry.room]
                                    .filter(Boolean)
                                    .join(' / '),
                            };
                        }),
                    ]}
                    onChange={(value) => update('area', value)}
                    variant="everyday"
                    compact
                    focusAppearance="border"
                    textStyle={type.navigation}
                />
                <ManagementChoice
                    label="Assignee"
                    value={draft.assignee}
                    options={[
                        { value: '', label: 'All assignees' },
                        { value: unassigned, label: 'Unassigned' },
                        ...(owners.data ?? []).map((person) => ({
                            value: person.id,
                            label: person.fullName,
                        })),
                    ]}
                    onChange={(value) => update('assignee', value)}
                    variant="everyday"
                    compact
                    focusAppearance="border"
                    textStyle={type.navigation}
                />
                {loadingOptions ? (
                    <Text style={[captionStyle, { color: colors.text.muted }]}>
                        Loading filter options…
                    </Text>
                ) : null}
                {locations.isError || owners.isError ? (
                    <ActionButton
                        size="standard"
                        label="Retry loading filter options"
                        colorStyle="outline"
                        colorFamily="blue"
                        textStyle={labelStyle}
                        style={buttonStyle}
                        onPress={() => {
                            if (locations.isError) void locations.refetch();
                            if (owners.isError) void owners.refetch();
                        }}
                    />
                ) : null}
            </FilterSection>
        </FormSheet>
    );
}

function FilterSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <View className="gap-3 rounded-2xl border border-slate-200 p-3">
            <Text
                accessibilityRole="header"
                style={[
                    type.supporting,
                    { color: colors.text.primary, fontWeight: '600' },
                ]}
            >
                {title}
            </Text>
            {children}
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
        <View>
            <Text style={[labelStyle, { color: colors.text.secondary }]}>
                {label}
            </Text>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={label}
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    columnGap: filterChipGap,
                }}
            >
                {values.map((item) => (
                    <FilterChip
                        key={item}
                        label={ticketLabel(item)}
                        accessibilityLabel={label + ': ' + ticketLabel(item)}
                        selected={item === value}
                        selectedPalette={selectedPalette}
                        onPress={() => onChange(item)}
                    />
                ))}
            </View>
        </View>
    );
}
