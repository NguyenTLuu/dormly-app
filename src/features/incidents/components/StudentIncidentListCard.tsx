import { DetailFact, FactDivider } from '@/components/data-display/DetailFacts';
import SemanticBadge from '@/components/ui/SemanticBadge';
import { incidentService, incidentStatusTone } from '@/features/incidents/incident-presentation';
import type { StudentIncidentSummary } from '@/features/incidents/incident.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { areaName } from './IncidentControls';

export default function StudentIncidentListCard({ item, onOpen }: {
    item: StudentIncidentSummary;
    onOpen: () => void;
}) {
    const service = incidentService[item.type];
    const overdue = item.updateOverdue && Boolean(item.nextUpdateDueAt);
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens incident details"
            onPress={onOpen}
            className="gap-dormly-12 rounded-dormly-card border border-dormly-border-decorative bg-dormly-surface-default p-dormly-card shadow-dormly-card active:bg-dormly-status-info focus:border-dormly-focus-ring"
        >
            <View className="flex-row items-center gap-dormly-12">
                <View className="h-11 w-11 shrink-0 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                    <Ionicons name={service.icon} size={22} color={colors.action.primary} accessible={false} />
                </View>
                <View className="min-w-0 flex-1 gap-dormly-4">
                    <Text className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">{item.title}</Text>
                    <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{item.code} · {service.label}</Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.text.secondary} accessible={false} />
            </View>
            <View className="flex-row flex-wrap items-center gap-dormly-8">
                <SemanticBadge label={ticketLabel(item.status)} tone={incidentStatusTone[item.status]} />
                {item.affectsMyRoom ? <SemanticBadge label="Affects your room" tone="info" icon="home-outline" /> : null}
            </View>
            {item.areas.length ? (
                <>
                    <FactDivider stacked />
                    <DetailFact icon="business-outline" label="Affected areas" value={item.areas.map(areaName).join(' · ')} />
                </>
            ) : null}
            {item.nextUpdateDueAt || item.estimatedRestoreAt ? (
                <View className={`gap-dormly-8 rounded-dormly-control p-dormly-12 ${overdue ? 'bg-dormly-status-warning' : 'bg-dormly-background-canvas'}`}>
                    {item.nextUpdateDueAt ? (
                        <DetailFact icon="time-outline" label={overdue ? 'Next update (overdue)' : 'Next update'} value={ticketTime(item.nextUpdateDueAt)} />
                    ) : null}
                    {item.estimatedRestoreAt ? (
                        <DetailFact icon="calendar-outline" label="Estimated restoration" value={ticketTime(item.estimatedRestoreAt)} />
                    ) : null}
                </View>
            ) : null}
        </Pressable>
    );
}
