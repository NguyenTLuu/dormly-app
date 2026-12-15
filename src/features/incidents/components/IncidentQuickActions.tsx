import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import type { IncidentAction } from '@/features/incidents/incident.types';
import { incidentActionFamily, incidentActionLabels } from '@/features/incidents/incidents.utils';
import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, View, useWindowDimensions } from 'react-native';

type QuickAction = Exclude<IncidentAction, 'LINK_TICKETS'>;

const secondaryIcons = {
    ADD_INTERNAL_NOTE: 'document-text-outline',
    POST_UPDATE: 'share-outline',
    RESTORE: 'checkmark-circle-outline',
    CANCEL: 'close-circle-outline',
    CHANGE_AREAS: 'location-outline',
    EDIT_DETAILS: 'create-outline',
    REOPEN: 'refresh-outline',
} satisfies Record<Exclude<QuickAction, 'START_PROGRESS'>, keyof typeof Ionicons.glyphMap>;

export default function IncidentQuickActions({ allowedActions, onAction }: {
    allowedActions: readonly IncidentAction[];
    onAction: (action: QuickAction) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const columns = width < 360 || fontScale > 1.3 ? 1 : 2;
    const canStart = allowedActions.includes('START_PROGRESS');
    const secondaryActions = (Object.keys(secondaryIcons) as (keyof typeof secondaryIcons)[])
        .filter((action) => allowedActions.includes(action));
    if (!canStart && !secondaryActions.length) return null;

    const rows = Array.from({ length: Math.ceil(secondaryActions.length / columns) },
        (_, index) => secondaryActions.slice(index * columns, (index + 1) * columns));

    return (
        <SectionCard variant="elevated" className="gap-dormly-12">
            <View className="flex-row items-center gap-dormly-8">
                <View className="h-9 w-9 items-center justify-center rounded-dormly-control bg-dormly-status-info">
                    <Ionicons name="flash-outline" size={20} color={colors.action.primary} accessible={false} />
                </View>
                <Text accessibilityRole="header" className="min-w-0 flex-1 text-[16px] leading-[22px] font-bold text-dormly-text-primary">
                    Incident actions
                </Text>
            </View>
            {canStart ? (
                <ActionButton
                    size="form"
                    colorStyle="primary"
                    colorFamily="blue"
                    label={incidentActionLabels.START_PROGRESS}
                    icon={(color) => <Ionicons name="play-circle-outline" size={18} color={color} />}
                    textStyle={{ textAlign: 'left' }}
                    onPress={() => onAction('START_PROGRESS')}
                />
            ) : null}
            {rows.map((row) => (
                <View key={row[0]} style={{ flexDirection: 'row', gap: 8 }}>
                    {row.map((action) => (
                        <ActionButton
                            key={action}
                            size="standard"
                            colorStyle="saturated"
                            colorFamily={incidentActionFamily(action)}
                            label={incidentActionLabels[action]}
                            icon={(color) => <Ionicons name={secondaryIcons[action]} size={18} color={color} />}
                            textStyle={{ textAlign: 'left' }}
                            style={{ flex: 1, minWidth: 0 }}
                            onPress={() => onAction(action)}
                        />
                    ))}
                </View>
            ))}
        </SectionCard>
    );
}
