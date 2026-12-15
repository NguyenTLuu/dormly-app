import { FactDivider } from '@/components/data-display/DetailFacts';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import AsyncState from '@/components/feedback/AsyncState';
import FormField from '@/components/forms/FormField';
import FormSheet from '@/components/forms/FormSheet';
import ActionButton, { IconButton } from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { useIncidentCommand } from '@/features/incidents/hooks/useIncidentCommand';
import { getIncidentLinks } from '@/features/incidents/incident.api';
import type { IncidentDetail, IncidentLink } from '@/features/incidents/incident.types';
import { incidentKeys } from '@/features/incidents/incidents.keys';
import { incidentText } from '@/features/incidents/incidents.utils';
import { getAdminTickets } from '@/features/tickets/operator-ticket.api';
import { useAuth } from '@/providers/AuthProvider';
import { queryScope } from '@/providers/queryScope';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { IncidentState } from './IncidentControls';
import IncidentAudienceMultiChoice from './IncidentAudienceMultiChoice';

export default function IncidentLinkedTickets({ item, visible }: { item: IncidentDetail; visible: boolean }) {
    const { session } = useAuth();
    const scope = queryScope(session);
    const router = useRouter();
    const [editor, setEditor] = useState<'link' | IncidentLink | null>(null);
    const [ids, setIds] = useState<string[]>([]);
    const [reason, setReason] = useState('');
    const [invalid, setInvalid] = useState('');
    const canLink = item.allowedActions.includes('LINK_TICKETS');
    const links = useQuery({
        queryKey: incidentKeys.links(scope, item.id),
        queryFn: () => getIncidentLinks(item.id),
        enabled: visible,
    });
    const tickets = useQuery({
        queryKey: incidentKeys.ticketCandidates(scope),
        queryFn: getAdminTickets,
        enabled: visible && canLink,
    });
    const write = useIncidentCommand(() => {
        setIds([]);
        setReason('');
        setInvalid('');
        setEditor(null);
    });
    if (!visible) return null;

    const locked = write.pending || write.uncertain;
    const editing = canLink && editor !== null;
    const linking = editor === 'link';
    const linked = links.data ?? [];
    const count = links.data?.length ?? item.linkedTicketCount;
    const candidates = (tickets.data ?? []).filter((ticket) =>
        ticket.status !== 'REJECTED' && !linked.some((link) => link.ticketId === ticket.id)
    );
    const close = () => {
        setEditor(null);
        setInvalid('');
    };
    const feedback = invalid || write.failure ? (
        <AsyncState kind="error" title={invalid || write.failure || 'Could not save ticket links'}
            action={write.uncertain ? { label: 'Retry same action', onPress: write.retry, disabled: write.pending } : undefined}
        />
    ) : null;

    return (
        <>
            <SectionCard variant="elevated" className="gap-dormly-12">
                <View className="flex-row flex-wrap items-center gap-dormly-8">
                    <View className="h-9 w-9 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                        <Ionicons name="link-outline" size={20} color={colors.action.primary} accessible={false} />
                    </View>
                    <View className="min-w-[100px] flex-1">
                        <Text accessibilityRole="header" className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">Linked tickets</Text>
                        <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{count} {count === 1 ? 'ticket' : 'tickets'}</Text>
                    </View>
                    {canLink ? (
                        <ActionButton size="standard" colorStyle="saturated" colorFamily="blue" label="Link tickets"
                            icon={(color) => <Ionicons name="add-outline" size={18} color={color} />}
                            disabled={locked} onPress={() => setEditor('link')}
                        />
                    ) : null}
                </View>
                <IncidentState loading={links.isLoading} error={links.isError} retry={() => void links.refetch()}
                    empty={links.isSuccess && !linked.length ? 'No linked tickets yet' : undefined}
                />
                {linked.map((link) => (
                    <View key={link.ticketId} className="gap-dormly-8">
                        <FactDivider stacked />
                        <View className="flex-row items-center gap-dormly-8">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Open ticket ${link.code}, ${link.title}`}
                                onPress={() => router.push({ pathname: '/operations/ticket/[id]', params: { id: link.ticketId } })}
                                className="min-h-[48px] min-w-0 flex-1 flex-row items-center gap-dormly-8 rounded-dormly-control py-dormly-4 active:bg-dormly-status-info"
                            >
                                <View className="min-w-0 flex-1 items-start gap-dormly-4">
                                    <Text className="text-[12px] leading-[16px] font-semibold text-dormly-action-on-secondary">{link.code}</Text>
                                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">{link.title}</Text>
                                    <DomainStatusBadge domain="ticket" value={link.status} />
                                </View>
                                <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} accessible={false} />
                            </Pressable>
                            {canLink ? (
                                <IconButton colorStyle="ghost" colorFamily="red"
                                    accessibilityLabel={`Unlink ticket ${link.code}`}
                                    disabled={locked} icon={(color) => <Ionicons name="unlink-outline" size={19} color={color} />}
                                    onPress={() => { setReason(''); setInvalid(''); setEditor(link); }}
                                />
                            ) : null}
                        </View>
                    </View>
                ))}
                {!editing ? feedback : null}
            </SectionCard>
            {editing ? (
                <FormSheet centered avoidKeyboard title={linking ? 'Link tickets' : 'Unlink ticket'}
                    busy={locked} closeColorFamily="slate" onClose={close}
                    footer={linking ? (
                        <ActionButton size="form" colorStyle="primary" colorFamily="blue"
                            label={ids.length ? `Link selected (${ids.length})` : 'Link selected tickets'}
                            disabled={locked || !ids.length} busy={write.pending}
                            onPress={() => write.submit({ action: 'link', id: item.id, body: { ticketIds: ids } })}
                        />
                    ) : editor ? (
                        <ActionButton size="form" colorStyle="primary" colorFamily="red" label="Confirm unlink"
                            disabled={locked} busy={write.pending} onPress={() => {
                                try {
                                    setInvalid('');
                                    write.submit({ action: 'unlink', id: item.id, ticketId: editor.ticketId,
                                        body: { reason: incidentText(reason, 'Reason') } });
                                } catch (error) {
                                    setInvalid(error instanceof Error ? error.message : 'Enter a reason.');
                                }
                            }}
                        />
                    ) : undefined}
                >
                    {linking ? (
                        <>
                            <IncidentState loading={tickets.isLoading} error={tickets.isError} retry={() => void tickets.refetch()} />
                            <IncidentAudienceMultiChoice
                                label="Add ticket" hint="Choose tickets that relate to this incident."
                                icon="ticket-outline" kind="ticket" selectedLabel="Selected tickets"
                                values={ids} onChange={setIds} disabled={locked}
                                options={candidates.map((ticket) => ({ value: ticket.id, label: `${ticket.code} · ${ticket.title}` }))}
                            />
                        </>
                    ) : editor ? (
                        <>
                            <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">{editor.code} · {editor.title}</Text>
                            <FormField label="Unlink reason" placeholder="Explain why this ticket should be unlinked"
                                focusAppearance="border" multiline value={reason} onChangeText={setReason} disabled={locked}
                                error={invalid || undefined}
                            />
                        </>
                    ) : null}
                    {write.failure ? feedback : null}
                </FormSheet>
            ) : null}
        </>
    );
}
