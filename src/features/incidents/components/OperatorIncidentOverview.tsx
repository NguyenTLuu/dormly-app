import SectionCard from '@/components/ui/SectionCard';
import { FactDivider } from '@/components/data-display/DetailFacts';
import SemanticBadge, { type BadgeTone } from '@/components/ui/SemanticBadge';
import type { IncidentDetail, IncidentSeverity, IncidentStatus } from '@/features/incidents/incident.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { areaName } from './IncidentControls';

type IconName = keyof typeof Ionicons.glyphMap;
const serviceIcons = { ELECTRICITY: 'flash-outline', WATER: 'water-outline', WIFI: 'wifi-outline' } as const;
const statusTones: Record<IncidentStatus, BadgeTone> = {
    INVESTIGATING: 'warning', IN_PROGRESS: 'info', RESTORED: 'success', CANCELLED: 'neutral',
};
const severityTones: Record<IncidentSeverity, BadgeTone> = {
    LOW: 'neutral', MEDIUM: 'warning', HIGH: 'danger',
};
const styles = StyleSheet.create({
    factGroup: { gap: 12 },
});

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
    return (
        <View style={{ flex: 1, minWidth: 0 }} className="flex-row items-start gap-dormly-8">
            <Ionicons name={icon} size={18} color={colors.text.secondary} accessible={false} />
            <View style={{ flex: 1, minWidth: 0 }}>
                <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{label}</Text>
                <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">{value}</Text>
            </View>
        </View>
    );
}

export default function OperatorIncidentOverview({ item, onOpenDeliveries }: {
    item: IncidentDetail;
    onOpenDeliveries: () => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const recipients = `${item.lastRecipientCount} ${item.lastRecipientCount === 1 ? 'recipient' : 'recipients'}`;
    const notification = `Latest notification · ${recipients}`;
    const facts = [
        { icon: 'business-outline', label: 'Affected areas', value: item.areas.map(areaName).join(' · ') || 'Not recorded' },
        { icon: 'link-outline', label: 'Linked tickets', value: String(item.linkedTicketCount) },
        { icon: 'time-outline', label: item.updateOverdue ? 'Next update (overdue)' : 'Next update', value: ticketTime(item.nextUpdateDueAt) },
        { icon: 'calendar-outline', label: 'Detected at', value: ticketTime(item.detectedAt) },
    ] as const;
    return (
        <SectionCard variant="elevated" style={styles.factGroup}>
            <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill} className="items-end overflow-hidden rounded-dormly-card">
                <Svg width="40%" height={48} viewBox="0 0 160 48" preserveAspectRatio="none">
                    <Path d="M0 0H160V37C96 66 56 12 0 0Z" fill={colors.action.secondary} />
                    <Path d="M42 0H160V22C104 49 70 7 42 0Z" fill={colors.action.secondaryPressed} />
                </Svg>
            </View>
            <View className="flex-row items-center gap-dormly-12">
                <View className="h-12 w-12 shrink-0 items-center justify-center rounded-dormly-control bg-dormly-action-secondary">
                    <Ionicons name={serviceIcons[item.type]} size={27} color={colors.action.primary} accessible={false} />
                </View>
                <FactDivider stacked={false} />
                <View className="min-w-0 flex-1 gap-dormly-4">
                    <Text accessibilityRole="header" className="text-[16px] leading-[22px] font-bold text-dormly-text-primary">{item.title}</Text>
                    <View className="flex-row flex-wrap items-center gap-dormly-8">
                        <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">
                            {item.code} · {item.type === 'WIFI' ? 'Wi-Fi' : ticketLabel(item.type)}
                        </Text>
                        <SemanticBadge label={ticketLabel(item.status)} tone={statusTones[item.status]} />
                    </View>
                </View>
            </View>
            <View className="flex-row flex-wrap items-center gap-dormly-8">
                <SemanticBadge label={`${ticketLabel(item.severity)} severity`} tone={severityTones[item.severity]} icon="alert-circle-outline" />
                <View className="max-w-full flex-row items-center gap-dormly-4 rounded-full bg-dormly-status-info px-dormly-8 py-dormly-4">
                    <Ionicons name="person-outline" size={16} color={colors.text.secondary} accessible={false} />
                    <Text className="shrink text-[12px] leading-[16px] text-dormly-text-secondary">
                        Contact: <Text className="font-semibold text-dormly-text-primary">{item.owner.fullName}</Text>
                    </Text>
                </View>
            </View>
            {item.needsReassignment ? <Text className="text-[12px] leading-[16px] text-dormly-status-on-warning">Choose an active contact.</Text> : null}
            {[[facts[0], facts[1]], [facts[2], facts[3]]].map(([left, right]) => (
                <View key={left.label} style={styles.factGroup}>
                    <FactDivider stacked />
                    <View style={[styles.factGroup, { flexDirection: stack ? 'column' : 'row' }]}>
                        <Fact {...left} />
                        <FactDivider stacked={stack} />
                        <Fact {...right} />
                    </View>
                </View>
            ))}
            {item.estimatedRestoreAt || item.restoredAt || item.cancelledAt || item.workaround ? (
                <View style={styles.factGroup}>
                    <FactDivider stacked />
                    {item.estimatedRestoreAt ? <Fact icon="time-outline" label="Estimated restoration" value={ticketTime(item.estimatedRestoreAt)} /> : null}
                    {item.restoredAt ? <Fact icon="checkmark-circle-outline" label="Restored at" value={ticketTime(item.restoredAt)} /> : null}
                    {item.cancelledAt ? <Fact icon="close-circle-outline" label="Cancelled at" value={ticketTime(item.cancelledAt)} /> : null}
                    {item.workaround ? <Text selectable className="text-[13px] leading-[18px] text-dormly-text-secondary">Workaround: {item.workaround}</Text> : null}
                </View>
            ) : null}
            <Pressable
                accessibilityRole="button"
                accessibilityHint="Opens notification deliveries"
                onPress={onOpenDeliveries}
                className="min-h-[48px] flex-row items-center gap-dormly-8 rounded-dormly-control bg-dormly-action-secondary px-dormly-12 py-dormly-8 active:opacity-70"
            >
                <Ionicons name="document-text-outline" size={18} color={colors.action.onSecondary} accessible={false} />
                <Text className="min-w-0 flex-1 text-[13px] leading-[18px] font-semibold text-dormly-action-on-secondary">{notification}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.action.onSecondary} accessible={false} />
            </Pressable>
        </SectionCard>
    );
}
