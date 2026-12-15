import { FactDivider } from '@/components/data-display/DetailFacts';
import FormSheet from '@/components/forms/FormSheet';
import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import { FilterChip } from '@/components/forms/SelectionControls';
import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge, { type BadgeTone } from '@/components/ui/SemanticBadge';
import { getIncidentDeliveries, getIncidentUpdates } from '@/features/incidents/incident.api';
import { deliveryChannels, deliveryStatuses, type IncidentDelivery } from '@/features/incidents/incident.types';
import { incidentKeys } from '@/features/incidents/incidents.keys';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { useAuth } from '@/providers/AuthProvider';
import { queryScope } from '@/providers/queryScope';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { IncidentState, nextIncidentPage } from './IncidentControls';
import IncidentFieldHeading from './IncidentFieldHeading';

type DeliveryFilters = {
    channel?: IncidentDelivery['channel'];
    status?: IncidentDelivery['status'];
    updateId?: string;
};

const channelLabel = { EMAIL: 'Email', IN_APP: 'In-app' } as const;
const statusTone: Record<IncidentDelivery['status'], BadgeTone> = {
    PENDING: 'warning',
    SENDING: 'info',
    SENT: 'success',
    RETRY_SCHEDULED: 'warning',
    FAILED: 'danger',
    SKIPPED: 'neutral',
};
const all = { value: '', label: 'All updates' };

function DeliveryFact({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
    return (
        <View className="min-w-0 shrink flex-row items-center gap-dormly-4">
            <Ionicons name={icon} size={14} color={colors.text.primary} accessible={false} />
            <Text className="shrink text-[12px] leading-[16px] font-medium text-dormly-text-primary">{label}</Text>
        </View>
    );
}

function DeliveryCard({ item }: { item: IncidentDelivery }) {
    const { width, fontScale } = useWindowDimensions();
    const stackTimestamp = width < 390 || fontScale > 1.1;
    const isEmail = item.channel === 'EMAIL';

    return (
        <SectionCard variant="elevated" className="gap-dormly-12">
            <View className="flex-row items-start gap-dormly-8">
                <View className="min-w-0 flex-1 flex-row items-center gap-dormly-8">
                    <View className="h-10 w-10 shrink-0 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                        <Ionicons name={isEmail ? 'mail-outline' : 'notifications-outline'} size={20} color={colors.action.primary} accessible={false} />
                    </View>
                    <FactDivider stacked={false} />
                    <View className="min-w-0 flex-1 gap-dormly-4">
                        <Text className="text-[14px] leading-[20px] font-bold text-dormly-text-primary">{item.fullName}</Text>
                        <Text className="text-[13px] leading-[18px] font-medium text-dormly-text-primary">
                            {item.roomName ? `${item.roomName} · ` : ''}Update #{item.updateSequence}
                        </Text>
                    </View>
                </View>
                <SemanticBadge label={ticketLabel(item.status)} tone={statusTone[item.status]} style={{ maxWidth: '45%' }} />
            </View>
            <FactDivider stacked />
            <View className={stackTimestamp ? 'items-start gap-dormly-8' : 'flex-row items-center gap-dormly-8'}>
                <View className="min-w-0 shrink flex-row items-center gap-dormly-8">
                    <DeliveryFact icon={isEmail ? 'mail-outline' : 'phone-portrait-outline'} label={channelLabel[item.channel]} />
                    <FactDivider stacked={false} />
                    <DeliveryFact icon="layers-outline" label={`${item.attempts} ${item.attempts === 1 ? 'attempt' : 'attempts'}`} />
                </View>
                {item.sentAt ? (
                    <>
                        {stackTimestamp ? null : <FactDivider stacked={false} />}
                        <DeliveryFact icon="calendar-outline" label={ticketTime(item.sentAt)} />
                    </>
                ) : null}
            </View>
            {item.lastError ? (
                <>
                    <FactDivider stacked />
                    <Text selectable className="text-[12px] leading-[16px] text-dormly-status-on-danger">
                        {item.lastError}
                    </Text>
                </>
            ) : null}
        </SectionCard>
    );
}

export default function IncidentDeliveries({ id, visible }: { id: string; visible: boolean }) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const [filters, setFilters] = useState<DeliveryFilters>({});
    const [draft, setDraft] = useState<DeliveryFilters | null>(null);
    const updates = useInfiniteQuery({
        queryKey: incidentKeys.updates(scope, id),
        queryFn: ({ pageParam }) => getIncidentUpdates(id, pageParam),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    const query = useInfiniteQuery({
        queryKey: incidentKeys.deliveries(scope, id, filters),
        queryFn: ({ pageParam }) => getIncidentDeliveries(id, pageParam, filters),
        initialPageParam: 0,
        getNextPageParam: nextIncidentPage,
        enabled: visible,
    });
    if (!visible) return null;

    const items = query.data?.pages.flatMap((page) => page.content) ?? [];
    const updateOptions = [all, ...(updates.data?.pages.flatMap((page) => page.content) ?? [])
        .filter((update) => update.visibility === 'PUBLIC')
        .map((update) => ({ value: update.id, label: `#${update.sequence} · ${ticketLabel(update.kind)}` }))];
    const applied = [
        filters.channel && channelLabel[filters.channel],
        filters.status && ticketLabel(filters.status),
        filters.updateId && (updateOptions.find((option) => option.value === filters.updateId)?.label ?? 'Selected update'),
    ].filter(Boolean);

    return (
        <>
            <SectionCard variant="elevated" className="gap-dormly-8">
                <View className="flex-row flex-wrap items-center gap-dormly-8">
                    <View className="h-9 w-9 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                        <Ionicons name="send-outline" size={18} color={colors.action.primary} accessible={false} />
                    </View>
                    <Text accessibilityRole="header" className="min-w-[100px] flex-1 text-[16px] leading-[22px] font-bold text-dormly-text-primary">Delivery history</Text>
                    <ActionButton size="standard" colorStyle="outline" colorFamily="blue"
                        label={applied.length ? `Filters (${applied.length})` : 'Filters'}
                        icon={(color) => <Ionicons name="options-outline" size={18} color={color} />}
                        onPress={() => setDraft(filters)}
                    />
                </View>
                {applied.length ? <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{applied.join(' · ')}</Text> : null}
            </SectionCard>
            <IncidentState loading={query.isLoading} error={query.isError} retry={() => void query.refetch()}
                empty={query.isSuccess && !items.length ? applied.length ? 'No deliveries match these filters' : 'No delivery records' : undefined}
            />
            {items.map((item) => (
                <DeliveryCard key={`${item.userId}:${item.updateSequence}:${item.channel}`} item={item} />
            ))}
            {query.hasNextPage ? (
                <ActionButton size="standard" label="Load more deliveries" colorStyle="saturated" colorFamily="blue"
                    busy={query.isFetchingNextPage} disabled={query.isFetching}
                    onPress={() => void query.fetchNextPage()}
                />
            ) : null}
            {draft ? (
                <FormSheet centered title="Delivery filters" closeColorFamily="slate" onClose={() => setDraft(null)}
                    footer={(
                        <View className="gap-dormly-8">
                            <ActionButton size="form" colorStyle="primary" colorFamily="blue" label="Apply filters"
                                onPress={() => { setFilters(draft); setDraft(null); }} />
                            <ActionButton size="standard" colorStyle="ghost" colorFamily="slate" label="Reset filters"
                                onPress={() => setDraft({})} />
                        </View>
                    )}
                >
                    <View className="gap-dormly-4">
                        <IncidentFieldHeading title="Channel" icon="broadcast" />
                        <View accessibilityRole="radiogroup" accessibilityLabel="Channel" className="flex-row flex-wrap gap-dormly-8">
                            {([undefined, ...deliveryChannels] as const).map((channel) => (
                                <FilterChip key={channel ?? 'all'} label={channel ? channelLabel[channel] : 'All channels'}
                                    selected={draft.channel === channel} onPress={() => setDraft({ ...draft, channel })} />
                            ))}
                        </View>
                    </View>
                    <View className="gap-dormly-4">
                        <IncidentFieldHeading title="Delivery status" icon="list-status" />
                        <View accessibilityRole="radiogroup" accessibilityLabel="Delivery status" className="flex-row flex-wrap gap-dormly-8">
                            {([undefined, ...deliveryStatuses] as const).map((status) => (
                                <FilterChip key={status ?? 'all'} label={status ? ticketLabel(status) : 'All statuses'}
                                    selected={draft.status === status} onPress={() => setDraft({ ...draft, status })} />
                            ))}
                        </View>
                    </View>
                    <ManagementChoice focusAppearance="border" variant="everyday" compact selectedBorder label="Update"
                        renderLabel={() => <IncidentFieldHeading title="Update" icon="clipboard-text-clock-outline" />}
                        value={draft.updateId ?? ''} options={updateOptions}
                        onChange={(value) => setDraft({ ...draft, updateId: value || undefined })}
                    />
                    <IncidentState loading={updates.isLoading} error={updates.isError} retry={() => void updates.refetch()} />
                    {updates.hasNextPage ? (
                        <ActionButton size="standard" label="Load more updates" colorStyle="outline" colorFamily="blue"
                            busy={updates.isFetchingNextPage} disabled={updates.isFetching}
                            onPress={() => void updates.fetchNextPage()}
                        />
                    ) : null}
                </FormSheet>
            ) : null}
        </>
    );
}
