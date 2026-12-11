import SemanticBadge, { type BadgeTone } from '@/components/ui/SemanticBadge';
import { DormlyColors as colors } from '@/theme/theme';
import type { IncidentStatus, OperatorIncidentSummary } from '@/features/incidents/incident.types';
import { ticketLabel, ticketTime } from '@/features/tickets/student-tickets.utils';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { areaName } from './IncidentControls';

const category = {
    ELECTRICITY: { label: 'Electricity', icon: 'flash-outline' },
    WATER: { label: 'Water', icon: 'water-outline' },
    WIFI: { label: 'Wi-Fi', icon: 'wifi-outline' },
} as const;

const statusTone: Record<IncidentStatus, BadgeTone> = {
    INVESTIGATING: 'warning',
    IN_PROGRESS: 'info',
    RESTORED: 'success',
    CANCELLED: 'neutral',
};

export default function IncidentListCard({
    item,
    onOpen,
}: {
    item: OperatorIncidentSummary;
    onOpen: () => void;
}) {
    const type = category[item.type];
    const areas = item.areas.map(areaName).join(' · ');
    const status = ticketLabel(item.status);
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens incident details"
            onPress={onOpen}
            className="gap-[12px] rounded-[16px] border border-slate-200 bg-white p-[12px] active:bg-blue-50 focus:border-blue-600 shadow-dormly-card"
        >
            <View className="flex-row items-start gap-[8px]">
                <View className="size-[36px] items-center justify-center rounded-[8px] bg-blue-50">
                    <Ionicons
                        name={type.icon}
                        size={20}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <View className="min-w-0 flex-1 gap-[4px]">
                    <Text className="text-[12px] leading-[16px] font-medium text-slate-600">
                        {item.code} · {type.label}
                    </Text>
                    <Text className="text-[16px] leading-[22px] font-bold text-slate-900">
                        {item.title}
                    </Text>
                </View>
                <View className="h-[36px] justify-center">
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.text.secondary}
                        accessible={false}
                    />
                </View>
            </View>
            <View className="flex-row flex-wrap items-center gap-[8px]">
                <SemanticBadge
                    label={status}
                    tone={statusTone[item.status]}
                    style={{ borderRadius: 8 }}
                />
                <Text className="text-[12px] leading-[16px] font-medium text-slate-700">
                    {ticketLabel(item.severity)} severity
                </Text>
            </View>
            <View className="gap-[4px]">
                {areas ? (
                    <View className="flex-row items-start gap-[8px]">
                        <Ionicons
                            name="location-outline"
                            size={16}
                            color={colors.text.secondary}
                            accessible={false}
                        />
                        <Text className="min-w-0 flex-1 text-[13px] leading-[18px] text-slate-700">
                            {areas}
                        </Text>
                    </View>
                ) : null}
                <View className="flex-row items-start gap-[8px]">
                    <Ionicons
                        name="person-outline"
                        size={16}
                        color={colors.text.secondary}
                        accessible={false}
                    />
                    <Text className="min-w-0 flex-1 text-[13px] leading-[18px] text-slate-700">
                        {item.owner.fullName} · {item.linkedTicketCount}{' '}
                        {item.linkedTicketCount === 1
                            ? 'linked ticket'
                            : 'linked tickets'}
                    </Text>
                </View>
            </View>
            {item.nextUpdateDueAt || item.estimatedRestoreAt ? (
                <View
                    className={
                        item.updateOverdue
                            ? 'gap-[4px] rounded-[12px] bg-amber-50 p-[8px]'
                            : 'gap-[4px] rounded-[12px] bg-slate-50 p-[8px]'
                    }
                >
                    {item.nextUpdateDueAt ? (
                        <Text
                            className={
                                item.updateOverdue
                                    ? 'text-[12px] leading-[16px] font-semibold text-amber-900'
                                    : 'text-[12px] leading-[16px] font-medium text-slate-700'
                            }
                        >
                            {item.updateOverdue
                                ? 'Update overdue'
                                : 'Next update'}{' '}
                            · {ticketTime(item.nextUpdateDueAt)}
                        </Text>
                    ) : null}
                    {item.estimatedRestoreAt ? (
                        <Text className="text-[12px] leading-[16px] font-medium text-slate-700">
                            Estimated restoration ·{' '}
                            {ticketTime(item.estimatedRestoreAt)}
                        </Text>
                    ) : null}
                </View>
            ) : null}
        </Pressable>
    );
}
