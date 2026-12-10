import {
    getIncidentMetricRecords,
    getIncidentMetrics,
    getIncidents,
} from '@/api/incidentApi';
import { useAuth } from '@/auth/AuthContext';
import ActionButton from '@/components/ActionButton';
import SectionCard from '@/components/SectionCard';
import FormSheet from '@/components/FormSheet';
import { FilterChip, filterChipGap } from '@/components/SelectionControls';
import IncidentListCard from './IncidentListCard';
import {
    IncidentMetricRecordRow,
    IncidentMetricSection,
    IncidentMetricSummary,
} from './IncidentMetricReport';
import {
    IncidentScopeTabs,
    IncidentScopeOptions,
    incidentOutlineStyle,
    incidentSheetHeight,
    type IncidentScopeTab,
} from './IncidentScopeControls';
import {
    ManagementChoice,
    ManagementInput,
} from '@/components/manager-management/ManagementFormControls';
import {
    incidentMetrics,
    incidentTypes,
    type IncidentMetric,
    type IncidentMetricsFilter,
    type IncidentType,
} from '@/types/incident';
import { reportDate, vietnamTimeInput } from '@/utils/report-dates';
import { ticketTime } from '@/utils/student-tickets';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
    IncidentPage,
    IncidentState,
    incidentControlText,
    incidentInputStyle,
    incidentOptions,
    nextIncidentPage,
    useIncidentReferences,
} from './IncidentControls';

export default function IncidentMetricsScreen({
    onClose,
}: {
    onClose?: () => void;
}) {
    const { session } = useAuth();
    const [tab, setTab] = useState<IncidentScopeTab>('area');
    const refs = useIncidentReferences(tab === 'contact');
    const [contact, setContact] = useState('');
    const [showArea, setShowArea] = useState(false);
    const router = useRouter();
    const [today] = useState(() =>
        vietnamTimeInput(new Date().toISOString()).slice(0, 10)
    );
    const [from, setFrom] = useState(() => today.slice(0, 8) + '01');
    const [to, setTo] = useState(today);
    const [type, setType] = useState('');
    const [area, setArea] = useState('');
    const [filter, setFilter] = useState<IncidentMetricsFilter>(() => ({
        from: reportDate(from),
        to: reportDate(to, true),
    }));
    const [metric, setMetric] = useState<IncidentMetric>('FIRST_NOTICE');
    const [showRows, setShowRows] = useState(false);
    const [error, setError] = useState('');
    const summary = useQuery({
        queryKey: ['incidents', session?.userId, 'metrics', filter],
        queryFn: () => getIncidentMetrics(filter),
        enabled: Boolean(session && tab === 'area'),
    });
    const data = summary.data;
    const records = useInfiniteQuery({
        queryKey: [
            'incidents',
            session?.userId,
            'metric-records',
            filter,
            data?.asOf,
            metric,
        ],
        queryFn: ({ pageParam }) =>
            getIncidentMetricRecords(filter, data!.asOf, metric, pageParam),
        enabled: Boolean(
            session &&
            tab === 'area' &&
            data?.asOf &&
            showRows &&
            !summary.isError
        ),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
    });
    const rows = records.data?.pages.flatMap((page) => page.content) ?? [];
    const contactIncidents = useInfiniteQuery({
        queryKey: [
            'incidents',
            session?.userId,
            'metrics-contact-incidents',
            contact,
        ],
        queryFn: ({ pageParam }) =>
            getIncidents({ ownerId: contact }, pageParam),
        enabled: Boolean(session && tab === 'contact' && contact),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
    });
    const contactItems =
        contactIncidents.data?.pages.flatMap((page) => page.content) ?? [];
    const openIncident = (id: string) => {
        onClose?.();
        router.push({
            pathname: '/manager-dashboard-details/incidents/[id]',
            params: { id },
        });
    };
    const selectedArea = refs.areas.find(
        (option) => option.value === area
    )?.label;
    const areaContent = (
        <>
            <SectionCard
                variant="grouped"
                style={{ borderWidth: 1, borderColor: '#E2E8F0', padding: 12 }}
            >
                <View className="gap-3">
                    <Text
                        accessibilityRole="header"
                        className="text-[14px] leading-[20px] font-semibold text-slate-900"
                    >
                        Report filters
                    </Text>
                    <ManagementInput
                        focusAppearance="border"
                        labelStyle={incidentControlText}
                        style={incidentInputStyle}
                        variant="everyday"
                        label="From date (YYYY-MM-DD)"
                        value={from}
                        onChangeText={setFrom}
                    />
                    <ManagementInput
                        focusAppearance="border"
                        labelStyle={incidentControlText}
                        style={incidentInputStyle}
                        variant="everyday"
                        label="Through date (YYYY-MM-DD)"
                        value={to}
                        onChangeText={setTo}
                    />
                    <Text className="text-[12px] leading-[16px] font-medium text-slate-600">
                        Dates include the full selected days in Vietnam time.
                    </Text>
                    <ManagementChoice
                        focusAppearance="border"
                        compact
                        columns={2}
                        textStyle={incidentControlText}
                        variant="everyday"
                        label="Type"
                        value={type}
                        options={[
                            { value: '', label: 'All types' },
                            ...incidentOptions(incidentTypes),
                        ]}
                        onChange={setType}
                    />
                    <ActionButton
                        size="standard"
                        label={
                            selectedArea ??
                            (area ? 'Selected area' : 'All areas')
                        }
                        accessibilityLabel={`Area: ${selectedArea ?? (area ? 'Selected area' : 'All areas')}`}
                        accessibilityState={{ expanded: showArea }}
                        variant="outline"
                        style={incidentOutlineStyle}
                        textStyle={incidentControlText}
                        onPress={() => setShowArea(!showArea)}
                    />
                    {showArea ? (
                        <IncidentScopeOptions
                            label="Area"
                            options={refs.areas}
                            value={area}
                            onChange={(value) => {
                                setArea(value);
                                setShowArea(false);
                            }}
                        />
                    ) : null}
                    {refs.error ? (
                        <IncidentState error retry={refs.refresh} />
                    ) : null}
                    {error ? (
                        <Text className="text-[13px] leading-[18px] text-red-700">
                            {error}
                        </Text>
                    ) : null}
                    <ActionButton
                        size="form"
                        style={[
                            incidentOutlineStyle,
                            { borderColor: '#1D4ED8' },
                        ]}
                        textStyle={incidentControlText}
                        label="Apply filters"
                        onPress={() => {
                            try {
                                const range = {
                                    from: reportDate(from),
                                    to: reportDate(to, true),
                                };
                                if (range.from >= range.to)
                                    throw new Error(
                                        'The end date must be on or after the start date.'
                                    );
                                setError('');
                                setFilter({
                                    ...range,
                                    ...(type
                                        ? { type: type as IncidentType }
                                        : {}),
                                    ...(area ? { areaNodeId: area } : {}),
                                });
                            } catch (issue) {
                                setError(
                                    issue instanceof Error
                                        ? issue.message
                                        : 'Check the date range.'
                                );
                            }
                        }}
                    />
                </View>
            </SectionCard>
            <IncidentState
                loading={summary.isLoading}
                error={summary.isError}
                retry={() => void summary.refetch()}
            />
            {data && !summary.isError ? (
                <>
                    <IncidentMetricSummary data={data} />
                    <IncidentMetricSection title="Metric records">
                        <ActionButton
                            size="standard"
                            style={incidentOutlineStyle}
                            textStyle={incidentControlText}
                            label={
                                showRows
                                    ? 'Hide metric records'
                                    : 'Show metric records'
                            }
                            accessibilityState={{ expanded: showRows }}
                            variant="outline"
                            onPress={() => setShowRows(!showRows)}
                        />
                        {showRows ? (
                            <>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{
                                        gap: filterChipGap,
                                        paddingHorizontal: 2,
                                    }}
                                    accessibilityLabel="Metrics"
                                >
                                    {Object.entries(incidentMetrics).map(
                                        ([value, label]) => (
                                            <FilterChip
                                                key={value}
                                                label={label}
                                                selected={metric === value}
                                                selectedPalette={{
                                                    fill: '#DBEAFE',
                                                    ink: '#1E40AF',
                                                    border: '#93C5FD',
                                                }}
                                                onPress={() =>
                                                    setMetric(
                                                        value as IncidentMetric
                                                    )
                                                }
                                            />
                                        )
                                    )}
                                </ScrollView>
                                <Text className="text-[12px] leading-[16px] text-slate-600">
                                    {rows.length}{' '}
                                    {rows.length === 1
                                        ? 'record loaded'
                                        : 'records loaded'}{' '}
                                    · As of {ticketTime(data.asOf)}
                                </Text>
                                <IncidentState
                                    loading={records.isLoading}
                                    error={records.isError}
                                    retry={() => void records.refetch()}
                                    empty={
                                        records.isSuccess && !rows.length
                                            ? 'No records for this period'
                                            : undefined
                                    }
                                />
                                {rows.map((record) => (
                                    <IncidentMetricRecordRow
                                        key={`${metric}:${record.incidentId}:${record.updateId ?? ''}`}
                                        record={record}
                                        onOpen={() =>
                                            openIncident(record.incidentId)
                                        }
                                    />
                                ))}
                                {records.hasNextPage ? (
                                    <ActionButton
                                        size="standard"
                                        style={incidentOutlineStyle}
                                        textStyle={incidentControlText}
                                        label="Load more records"
                                        variant="outline"
                                        busy={records.isFetchingNextPage}
                                        disabled={records.isFetching}
                                        onPress={() =>
                                            void records.fetchNextPage()
                                        }
                                    />
                                ) : null}
                            </>
                        ) : null}
                    </IncidentMetricSection>
                </>
            ) : null}
        </>
    );
    const content = (
        <>
            <IncidentScopeTabs value={tab} onChange={setTab} />
            {tab === 'area' ? (
                areaContent
            ) : (
                <>
                    <Text className="text-[14px] leading-[20px] font-semibold text-slate-900">
                        Incidents by contact
                    </Text>
                    <Text className="text-[12px] leading-[16px] text-slate-600">
                        Shows incidents currently assigned to the selected
                        contact.
                    </Text>
                    <IncidentState
                        loading={refs.loading}
                        error={refs.error}
                        retry={refs.refresh}
                    />
                    <IncidentScopeOptions
                        label="Contact"
                        options={refs.owners}
                        allowAll={false}
                        value={contact}
                        onChange={setContact}
                    />
                    {contact ? (
                        <>
                            <IncidentState
                                loading={contactIncidents.isLoading}
                                error={contactIncidents.isError}
                                retry={() => void contactIncidents.refetch()}
                                empty={
                                    contactIncidents.isSuccess &&
                                    !contactItems.length
                                        ? 'No incidents for this contact'
                                        : undefined
                                }
                            />
                            {contactItems.map((item) => (
                                <IncidentListCard
                                    key={item.id}
                                    item={item}
                                    onOpen={() => openIncident(item.id)}
                                />
                            ))}
                            {contactIncidents.hasNextPage ? (
                                <ActionButton
                                    size="standard"
                                    label="Load more incidents"
                                    variant="outline"
                                    textStyle={incidentControlText}
                                    style={incidentOutlineStyle}
                                    busy={contactIncidents.isFetchingNextPage}
                                    disabled={contactIncidents.isFetching}
                                    onPress={() =>
                                        void contactIncidents.fetchNextPage()
                                    }
                                />
                            ) : null}
                        </>
                    ) : null}
                </>
            )}
        </>
    );
    if (onClose) {
        return (
            <FormSheet
                fixedHeight={incidentSheetHeight}
                title="Incident metrics"
                onClose={onClose}
                titleStyle={{ fontSize: 16, lineHeight: 22 }}
                contentContainerStyle={{ gap: 12 }}
            >
                {content}
            </FormSheet>
        );
    }
    return (
        <IncidentPage
            title="Incident metrics"
            refreshing={
                tab === 'area'
                    ? summary.isRefetching
                    : contactIncidents.isRefetching
            }
            refresh={() => {
                if (tab === 'area') void summary.refetch();
                else if (contact) void contactIncidents.refetch();
                else refs.refresh();
            }}
        >
            {content}
        </IncidentPage>
    );
}
