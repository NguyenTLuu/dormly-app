import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { getIncident } from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import OperatorIncidentOverview from '@/features/incidents/components/OperatorIncidentOverview';
import IncidentQuickActions from '@/features/incidents/components/IncidentQuickActions';
import { type IncidentAction } from '@/features/incidents/incident.types';
import { ticketLabel } from '@/features/tickets/student-tickets.utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { IncidentPage, IncidentState } from '@/features/incidents/components/IncidentControls';
import IncidentForm from '@/features/incidents/components/IncidentForm';
import { IncidentTimeline } from '@/features/incidents/components/IncidentDetailSections';
import IncidentDeliveries from '@/features/incidents/components/IncidentDeliveries';
import IncidentLinkedTickets from '@/features/incidents/components/IncidentLinkedTickets';

export function OperatorIncidentScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { session } = useAuth();
    const scope = queryScope(session);
    const client = useQueryClient();
    const scroll = useRef<ScrollViewInstance>(null);
    const tabsOffset = useRef(0);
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
            scrollRef={scroll}
        >
            <IncidentState
                loading={query.isLoading}
                error={query.isError}
                retry={refresh}
                empty={!id ? 'Incident unavailable' : undefined}
            />
            {item && !unavailable ? (
                <>
                    <OperatorIncidentOverview
                        item={item}
                        onOpenDeliveries={() => {
                            setTab('deliveries');
                            scroll.current?.scrollTo({ y: tabsOffset.current, animated: true });
                        }}
                    />
                    {!query.isError ? (
                        <IncidentQuickActions allowedActions={item.allowedActions} onAction={setEditor} />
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
                    <View
                        className="flex-row flex-wrap gap-2"
                        onLayout={(event) => { tabsOffset.current = event.nativeEvent.layout.y; }}
                    >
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
                    <IncidentLinkedTickets key={`tickets:${item.id}`} item={item} visible={tab === 'tickets'} />
                    <IncidentDeliveries
                        key={`deliveries:${item.id}`}
                        id={item.id}
                        visible={tab === 'deliveries'}
                    />
                </>
            ) : null}
        </IncidentPage>
    );
}
