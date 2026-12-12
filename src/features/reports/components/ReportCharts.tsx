import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import { chartRatio, reportMonthlySeries } from '@/features/reports/report-summary.utils';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';

export const ticketActivityColors = {
    created: { bar: '#5A8CD1', surface: colors.status.info },
    resolved: { bar: '#48978F', surface: '#E8F6F3' },
};

export function ComparisonBar({
    value,
    total,
    color = colors.action.primary,
}: {
    value: number;
    total: number;
    color?: string;
}) {
    return (
        <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.surface.subtle,
                overflow: 'hidden',
            }}
        >
            <View
                style={{
                    height: '100%',
                    width: `${chartRatio(value, total) * 100}%`,
                    backgroundColor: color,
                }}
            />
        </View>
    );
}

export function MonthlyTicketChart({
    series,
}: {
    series: ReturnType<typeof reportMonthlySeries>;
}) {
    const { fontScale } = useWindowDimensions();
    if (!series.length)
        return (
            <Text style={[type.supporting, { color: colors.text.muted }]}>
                Monthly activity is unavailable for this period.
            </Text>
        );
    const maximum = Math.max(
        0,
        ...series.flatMap((item) => [item.created ?? 0, item.resolved ?? 0])
    );
    const incomplete = series.some(
        (item) => item.created === null || item.resolved === null
    );
    // Plot height is local geometry, independent of count labels and font scaling.
    const plotHeight = 112;
    return (
        <View className="gap-dormly-12">
            <Text style={[type.caption, { color: colors.text.muted }]}>
                {maximum
                    ? `Common scale: 0–${maximum} tickets`
                    : incomplete
                      ? 'Some monthly counts are unavailable.'
                      : 'No tickets created or resolved in the reported months.'}{' '}
                · Swipe for more months
            </Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator
                contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
            >
                {series.map((item, index) => (
                    <View
                        key={`${item.month}-${index}`}
                        accessible
                        accessibilityLabel={`${item.month}: ${item.created ?? 'unavailable'} created, ${item.resolved ?? 'unavailable'} resolved tickets`}
                        style={{ width: Math.max(88, 88 * fontScale), gap: 8 }}
                    >
                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'flex-end',
                                gap: 8,
                                height: plotHeight + 24 * fontScale,
                                borderBottomWidth: 1,
                                borderBottomColor: colors.border.decorative,
                            }}
                        >
                            {(['created', 'resolved'] as const).map((key) => (
                                <View
                                    key={key}
                                    style={{
                                        flex: 1,
                                        alignItems: 'center',
                                        gap: 4,
                                    }}
                                >
                                    <Text
                                        style={[
                                            type.caption,
                                            {
                                                color: colors.text.primary,
                                                fontVariant: ['tabular-nums'],
                                            },
                                        ]}
                                    >
                                        {item[key] ?? '—'}
                                    </Text>
                                    <View
                                        style={{
                                            width: '70%',
                                            height:
                                                chartRatio(
                                                    item[key] ?? 0,
                                                    maximum
                                                ) * plotHeight,
                                            backgroundColor:
                                                ticketActivityColors[key].bar,
                                            borderTopLeftRadius: 4,
                                            borderTopRightRadius: 4,
                                        }}
                                    />
                                </View>
                            ))}
                        </View>
                        <Text
                            style={[
                                type.caption,
                                {
                                    textAlign: 'center',
                                    color: colors.text.secondary,
                                },
                            ]}
                        >
                            {item.month}
                        </Text>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}
