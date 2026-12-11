import { DormlyColors as colors } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { body, caption } from '@/features/rooms/components/room-detail.styles';

export function RoomDetailFact({
    icon,
    label,
    value,
    selectable,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
    selectable?: boolean;
}) {
    return (
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 6 }}>
            <Ionicons
                name={icon}
                size={16}
                color={colors.action.primary}
                accessible={false}
            />
            <View style={{ flex: 1, gap: 4 }}>
                <Text style={[caption, { color: colors.text.secondary }]}>
                    {label}
                </Text>
                <Text
                    selectable={selectable}
                    style={[
                        body,
                        { color: colors.text.primary, fontWeight: '600' },
                    ]}
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}

export function FactDivider({ stacked }: { stacked: boolean }) {
    return (
        <View
            style={{
                alignSelf: 'stretch',
                width: stacked ? undefined : 1,
                height: stacked ? 1 : undefined,
                backgroundColor: colors.border.decorative,
            }}
        />
    );
}
