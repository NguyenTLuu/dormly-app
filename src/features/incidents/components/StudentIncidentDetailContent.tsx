import { DetailFact, FactDivider } from '@/components/data-display/DetailFacts';
import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import SectionCard from '@/components/ui/SectionCard';
import SemanticBadge, { type BadgeTone } from '@/components/ui/SemanticBadge';
import { incidentService, incidentStatusTone } from '@/features/incidents/incident-presentation';
import type { IncidentSeverity, StudentIncidentDetail } from '@/features/incidents/incident.types';
import { HistoryEventItem } from '@/features/tickets/components/TicketHistoryItems';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { areaName, IncidentState } from './IncidentControls';
import IncidentFieldHeading from './IncidentFieldHeading';

const severityTones: Record<IncidentSeverity, BadgeTone> = { LOW: 'neutral', MEDIUM: 'warning', HIGH: 'danger' };

export default function StudentIncidentDetailContent({ item, onOpenTicket }: {
    item: StudentIncidentDetail;
    onOpenTicket: (id: string) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const service = incidentService[item.type];
    const stacked = width < 360 || fontScale > 1.3;
    const timing = [
        item.nextUpdateDueAt ? { icon: 'time-outline', label: item.updateOverdue ? 'Next update (overdue)' : 'Next update', value: ticketTime(item.nextUpdateDueAt) } : null,
        item.estimatedRestoreAt ? { icon: 'calendar-outline', label: 'Estimated restoration', value: ticketTime(item.estimatedRestoreAt) } : null,
        item.restoredAt ? { icon: 'checkmark-circle-outline', label: 'Restored at', value: ticketTime(item.restoredAt) } : null,
        item.cancelledAt ? { icon: 'close-circle-outline', label: 'Cancelled at', value: ticketTime(item.cancelledAt) } : null,
    ] satisfies (ComponentProps<typeof DetailFact> | null)[];

    return (
        <>
            <SectionCard variant="elevated" className="gap-dormly-12">
                <View className="flex-row items-center gap-dormly-12">
                    <View className="h-12 w-12 shrink-0 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                        <Ionicons name={service.icon} size={26} color={colors.action.primary} accessible={false} />
                    </View>
                    <FactDivider stacked={false} />
                    <View className="min-w-0 flex-1 gap-dormly-4">
                        <Text accessibilityRole="header" className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">{item.title}</Text>
                        <Text className="text-[13px] leading-[18px] text-dormly-text-secondary">
                            {item.code} · {service.label}
                        </Text>
                    </View>
                </View>
                <View className="flex-row flex-wrap items-center gap-dormly-8">
                    <SemanticBadge label={ticketLabel(item.status)} tone={incidentStatusTone[item.status]} />
                    <SemanticBadge label={`${ticketLabel(item.severity)} severity`} tone={severityTones[item.severity]} />
                    {item.affectsMyRoom ? <SemanticBadge label="Affects your room" tone="info" icon="home-outline" /> : null}
                </View>
                <FactDivider stacked />
                <View className={stacked ? 'gap-dormly-12' : 'flex-row gap-dormly-12'}>
                    <DetailFact icon="person-outline" label="Contact" value={item.contactName || 'Not recorded'} />
                    {item.areas.length ? (
                        <>
                            <FactDivider stacked={stacked} />
                            <DetailFact icon="business-outline" label="Affected areas" value={item.areas.map(areaName).join(' · ')} />
                        </>
                    ) : null}
                </View>
                {timing.some(Boolean) ? (
                    <>
                        <FactDivider stacked />
                        <View className={stacked ? 'gap-dormly-12' : 'flex-row flex-wrap gap-dormly-12'}>
                            {timing.map((fact) => fact ? (
                                <View key={fact.label} className={stacked ? undefined : 'grow basis-[45%]'}>
                                    <DetailFact {...fact} />
                                </View>
                            ) : null)}
                        </View>
                    </>
                ) : null}
                {item.workaround ? (
                    <View className="rounded-dormly-control bg-dormly-status-info p-dormly-12">
                        <DetailFact icon="bulb-outline" label="Workaround" value={item.workaround} selectable />
                    </View>
                ) : null}
            </SectionCard>

            {item.myLinkedTickets.length ? (
                <SectionCard variant="elevated" className="gap-dormly-8">
                    <IncidentFieldHeading title="Your linked tickets" icon="link-variant" />
                    {item.myLinkedTickets.map((ticket) => (
                        <View key={ticket.id} className="gap-dormly-4">
                            <FactDivider stacked />
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Open ticket ${ticket.code}, ${ticketLabel(ticket.status)}`}
                                onPress={() => onOpenTicket(ticket.id)}
                                className="min-h-[48px] flex-row items-center gap-dormly-8 rounded-dormly-control py-dormly-4 active:bg-dormly-status-info"
                            >
                                <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-dormly-8">
                                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-action-on-secondary">{ticket.code}</Text>
                                    <DomainStatusBadge domain="ticket" value={ticket.status} />
                                </View>
                                <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} accessible={false} />
                            </Pressable>
                        </View>
                    ))}
                </SectionCard>
            ) : null}

            <SectionCard variant="elevated" className="gap-dormly-12">
                <IncidentFieldHeading title="Public timeline" icon="timeline-clock-outline" />
                <FactDivider stacked />
                {item.updates.length ? (
                    <View>
                        {item.updates.map((update, index) => (
                            <HistoryEventItem
                                key={update.id}
                                showActor={false}
                                spacingAfter={index < item.updates.length - 1 ? 16 : undefined}
                                entry={{
                                    id: update.id, sequence: update.sequence, type: update.kind,
                                    occurredAt: update.occurredAt, toStatus: update.toStatus, note: update.message,
                                }}
                            />
                        ))}
                    </View>
                ) : <IncidentState empty="No public updates yet" />}
            </SectionCard>
        </>
    );
}
