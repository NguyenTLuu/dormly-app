import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncident } from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { type IncidentAction } from '@/features/incidents/incident.types';
import { incidentActionFamily, incidentActionLabels } from '@/features/incidents/incidents.utils';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IncidentPage, IncidentState, IncidentSummaryCard } from '@/features/incidents/components/IncidentControls';
import IncidentForm from '@/features/incidents/components/IncidentForm';
import { IncidentTimeline, IncidentTickets, IncidentDeliveries } from '@/features/incidents/components/IncidentDetailSections';

export function OperatorIncidentScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const scope = queryScope(session);
    const client = useQueryClient();
    const [editor, setEditor] = useState<Exclude<
        IncidentAction,
        'LINK_TICKETS'
    > | null>(null);
    const [tab, setTab] = useState<'updates' | 'tickets' | 'deliveries'>(
        'updates'
    );
    const query = useQuery({
        queryKey: incidentKeys.detail(scope, id),
        queryFn: () => getIncident(id),
        enabled: Boolean(session && id),
    });
    const item = query.data;
    const status = isAxiosError(query.error)
        ? query.error.response?.status
        : undefined;
    const unavailable = status === 403 || status === 404;
    const refresh = () => {
        void query.refetch();
        void client.invalidateQueries({
            queryKey: incidentKeys.related(session?.userId, id),
        });
    };
    return (
        <IncidentPage
            title="Incident details"
            refreshing={query.isRefetching}
            refresh={refresh}
        >
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={refresh}
                empty={!id ? 'Incident unavailable' : undefined}
            />
            {item && !unavailable ? (
                <>
                    <IncidentSummaryCard item={item} />
                    <SectionCard variant="grouped">
                        <View className="gap-2">
                            <Text className="font-semibold text-slate-900">
                                Contact: {item.owner.fullName}
                            </Text>
                            {item.needsReassignment ? (
                                <Text className="text-amber-800">
                                    Choose an active contact.
                                </Text>
                            ) : null}
                            <Text className="text-slate-700">
                                {ticketLabel(item.severity)} severity ·{' '}
                                {item.linkedTicketCount} linked tickets
                            </Text>
                            <Text className="text-sm text-slate-600">
                                Detected: {ticketTime(item.detectedAt)} · Latest
                                notice: {item.lastRecipientCount} recipients
                            </Text>
                            {item.restoredAt ? (
                                <Text>
                                    Restored: {ticketTime(item.restoredAt)}
                                </Text>
                            ) : null}
                            {item.cancelledAt ? (
                                <Text>
                                    Cancelled: {ticketTime(item.cancelledAt)}
                                </Text>
                            ) : null}
                            {item.workaround ? (
                                <Text
                                    selectable
                                    className="text-sm text-slate-700"
                                >
                                    Workaround: {item.workaround}
                                </Text>
                            ) : null}
                        </View>
                    </SectionCard>
                    {!editor && !query.isError ? (
                        <View className="flex-row flex-wrap gap-2">
                            {item.allowedActions
                                .filter(
                                    (
                                        action
                                    ): action is Exclude<
                                        IncidentAction,
                                        'LINK_TICKETS'
                                    > => action !== 'LINK_TICKETS'
                                )
                                .filter(
                                    (action) => incidentActionLabels[action]
                                )
                                .map((action) => (
                                    <ActionButton
                                        size="standard"
                                        key={action}
                                        colorStyle="saturated"
                                        colorFamily={incidentActionFamily(action)}
                                        label={incidentActionLabels[action]}
                                        onPress={() => setEditor(action)}
                                    />
                                ))}
                        </View>
                    ) : null}
                    {editor ? (
                        <IncidentForm
                            key={editor}
                            detail={item}
                            action={editor}
                            onClose={() => setEditor(null)}
                            onSaved={() => {
                                setEditor(null);
                                setTab('updates');
                            }}
                        />
                    ) : null}
                    <View className="flex-row flex-wrap gap-2">
                        {(['updates', 'tickets', 'deliveries'] as const).map(
                            (value) => (
                                <ActionButton
                                    size="standard"
                                    key={value}
                                    label={
                                        value === 'tickets'
                                            ? 'Linked tickets'
                                            : ticketLabel(value)
                                    }
                                    variant={
                                        value === tab ? 'primary' : 'outline'
                                    }
                                    onPress={() => setTab(value)}
                                />
                            )
                        )}
                    </View>
                    <IncidentTimeline
                        id={item.id}
                        visible={tab === 'updates'}
                    />
                    <IncidentTickets item={item} visible={tab === 'tickets'} />
                    <IncidentDeliveries
                        id={item.id}
                        visible={tab === 'deliveries'}
                    />
                </>
            ) : null}
        </IncidentPage>
    );
}
