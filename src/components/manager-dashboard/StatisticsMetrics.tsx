import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/constants/theme';
import { Text, View, useWindowDimensions } from 'react-native';

type Tone = 'info' | 'warning' | 'success';
const tones = {
    info: {
        background: colors.action.secondary,
        foreground: colors.action.onSecondary,
    },
    warning: {
        background: colors.status.warning,
        foreground: colors.status.onWarning,
    },
    success: {
        background: colors.status.success,
        foreground: colors.status.onSuccess,
    },
};

/** Compact metric emphasis shared by the room and ticket statistics screens. */
export default function StatisticsMetrics({
    items,
}: {
    items: { label: string; value: number; tone: Tone }[];
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    return (
        <View style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}>
            {items.map((item) => (
                <View
                    key={item.label}
                    style={{
                        flex: stack ? undefined : 1,
                        minWidth: 0,
                        padding: 12,
                        gap: 8,
                        borderRadius: 12,
                        backgroundColor: tones[item.tone].background,
                        borderTopWidth: 3,
                        borderTopColor: tones[item.tone].foreground,
                        flexDirection: stack ? 'row' : 'column',
                        alignItems: stack ? 'center' : 'stretch',
                        justifyContent: 'space-between',
                    }}
                >
                    <Text
                        style={[
                            type.caption,
                            {
                                flexShrink: 1,
                                color: tones[item.tone].foreground,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        {item.label}
                    </Text>
                    <Text
                        style={[
                            type.detailTitle,
                            {
                                color: tones[item.tone].foreground,
                                fontWeight: '700',
                                fontVariant: ['tabular-nums'],
                            },
                        ]}
                    >
                        {item.value}
                    </Text>
                </View>
            ))}
        </View>
    );
}
