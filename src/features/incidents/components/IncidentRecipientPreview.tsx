import type { IncidentPreview } from '@/features/incidents/incident.types';
import { DormlyColors as colors } from '@/theme/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, useWindowDimensions, View } from 'react-native';
import { areaName } from './IncidentControls';
import FieldHeading from './IncidentFieldHeading';

export default function IncidentRecipientPreview({ preview }: { preview: IncidentPreview }) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const metrics = [
        { label: 'Recipients', count: preview.recipientCount, icon: 'account-multiple-outline' },
        { label: 'Rooms', count: preview.roomCount, icon: 'bed-outline' },
    ] as const;

    return (
        <View className="gap-dormly-12 rounded-dormly-card border border-dormly-action-secondary bg-dormly-status-info p-dormly-12">
            <FieldHeading title="Recipient preview" icon="account-multiple-check-outline" />
            <View className={`gap-dormly-8 ${stack ? '' : 'flex-row'}`}>
                {metrics.map(({ label, count, icon }) => (
                    <View
                        key={label}
                        className="flex-row items-center gap-dormly-8 rounded-dormly-control bg-dormly-surface-default p-dormly-8"
                        style={stack ? undefined : { flexBasis: 0, flexGrow: 1, minWidth: 0 }}
                    >
                        <MaterialCommunityIcons name={icon} size={18} color={colors.action.primary} accessible={false} />
                        <View className="min-w-0 flex-1">
                            <Text className="text-[16px] leading-[22px] font-bold tabular-nums text-dormly-action-on-secondary">{count}</Text>
                            <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">{label}</Text>
                        </View>
                    </View>
                ))}
            </View>
            {preview.areas.length ? (
                <View className="gap-dormly-4">
                    <Text className="text-[13px] leading-[18px] font-semibold text-dormly-text-primary">Affected areas</Text>
                    {preview.areas.map((area) => (
                        <View key={area.nodeId} className="flex-row items-start gap-dormly-8">
                            <MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.action.primary} accessible={false} />
                            <Text className="min-w-0 flex-1 text-[12px] leading-[16px] text-dormly-text-secondary">{areaName(area)}</Text>
                        </View>
                    ))}
                </View>
            ) : null}
            {preview.recipientCount === 0 ? (
                <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">
                    No recipients found in the selected areas.
                </Text>
            ) : null}
        </View>
    );
}
