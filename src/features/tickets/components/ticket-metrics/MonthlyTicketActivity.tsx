import { FilterChip, filterChipGap } from '@/components/forms/SelectionControls';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import {
    reportMonthlyActivity,
    reportMonthlySeries,
} from '@/features/reports/report-summary.utils';
import { useState } from 'react';
import {
    ScrollView,
    Text,
    View,
    useWindowDimensions,
    type TextStyle,
} from 'react-native';
import { MonthlyTicketChart, ticketActivityColors } from '@/features/reports/components/ReportCharts';

const periods = [3, 6, 12] as const;
const caption = { ...type.caption, fontSize: 12, lineHeight: 16 };
const valueText = {
    ...type.numeric,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
} as const;
const rateNumberFormat = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
});
const tableColumns = ['Month', 'Created', 'Resolved', 'Rate (%)'];
const tableColumnGap = 8;
const tableRow = {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: tableColumnGap,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.decorative,
    paddingVertical: 8,
} as const;
const monthCell = { color: colors.text.primary } as const;
const numberCell: TextStyle = {
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
};
const tableCellColors = [
    colors.text.primary,
    colors.action.onSecondary,
    colors.status.onSuccess,
    colors.text.primary,
];

function formatRate(rate: number | null) {
    return rate === null ? '—' : `${rateNumberFormat.format(rate)}%`;
}

export default function MonthlyTicketActivity({
    series,
}: {
    series: ReturnType<typeof reportMonthlySeries>;
}) {
    const [months, setMonths] = useState<(typeof periods)[number]>(3);
    const [tableViewportWidth, setTableViewportWidth] = useState(0);
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const tableWidth = Math.max(tableViewportWidth, 248 * Math.max(fontScale, 1));
    // Fix each column to the same width in the header and all data rows.
    const columnUnit = (tableWidth - tableColumnGap * 3) / 4.3;
    const columnWidths = [1.3 * columnUnit, columnUnit, columnUnit, columnUnit];
    const activity = reportMonthlyActivity(series, months);
    const hasData =
        activity.created.reportedMonths > 0 ||
        activity.resolved.reportedMonths > 0;
    const incomplete =
        activity.created.reportedMonths < months ||
        activity.resolved.reportedMonths < months;

    return (
        <View className="gap-dormly-12">
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Monthly ticket activity period"
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: filterChipGap,
                }}
            >
                {periods.map((period) => (
                    <FilterChip
                        key={period}
                        label={`${period} months`}
                        selected={months === period}
                        onPress={() => setMonths(period)}
                    />
                ))}
            </View>
            <View style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}>
                {(['created', 'resolved'] as const).map((key) => {
                    const resolved = key === 'resolved';
                    const palette = ticketActivityColors[key];
                    const { value, reportedMonths } = activity[key];
                    return (
                        <View
                            key={key}
                            style={{
                                flex: stack ? undefined : 1,
                                padding: 12,
                                borderRadius: 12,
                                backgroundColor: palette.surface,
                                gap: 4,
                            }}
                        >
                            <View className="flex-row items-center gap-dormly-8">
                                <View
                                    accessible={false}
                                    style={{
                                        width: 12,
                                        height: 12,
                                        borderRadius: resolved ? 6 : 3,
                                        backgroundColor: resolved
                                            ? 'transparent'
                                            : palette.bar,
                                        borderWidth: resolved ? 2 : 0,
                                        borderColor: palette.bar,
                                    }}
                                />
                                <Text
                                    style={[
                                        type.navigation,
                                        { flex: 1, color: colors.text.secondary },
                                    ]}
                                >
                                    {resolved
                                        ? 'Total resolved'
                                        : 'Total created'}
                                </Text>
                                <Text
                                    style={[valueText, { color: colors.text.primary }]}
                                >
                                    {value ?? '—'}
                                </Text>
                            </View>
                            {reportedMonths > 0 && reportedMonths < months ? (
                                <Text style={[caption, { color: colors.text.muted }]}>
                                    {reportedMonths}/{months} months reported
                                </Text>
                            ) : null}
                        </View>
                    );
                })}
            </View>
            <MonthlyTicketChart series={hasData ? activity.series : []} />
            <View
                style={{
                    borderTopWidth: 1,
                    borderTopColor: colors.border.decorative,
                    paddingTop: 12,
                    gap: 4,
                }}
            >
                <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                    <Text
                        accessibilityRole="header"
                        style={[
                            type.supporting,
                            { fontWeight: '600', color: colors.text.primary },
                        ]}
                    >
                        Ticket resolution rate
                    </Text>
                    <Text style={[valueText, { color: colors.status.onSuccess }]}>
                        {formatRate(activity.rate)}
                    </Text>
                </View>
                <Text style={[caption, { color: colors.text.muted }]}>
                    {incomplete
                        ? 'Unavailable until all selected months are reported.'
                        : activity.rate === null
                          ? 'No tickets were created in this period.'
                          : 'Total resolved ÷ total created for the selected period.'}
                </Text>
            </View>
            <View className="gap-dormly-4">
                <Text
                    accessibilityRole="header"
                    style={[
                        type.supporting,
                        { fontWeight: '600', color: colors.text.primary },
                    ]}
                >
                    Monthly resolution rates
                </Text>
                <ScrollView
                    horizontal
                    onLayout={({ nativeEvent }) =>
                        setTableViewportWidth(nativeEvent.layout.width)
                    }
                >
                    <View style={{ width: tableWidth }}>
                        <View style={tableRow}>
                            {tableColumns.map((label, index) => (
                                <Text
                                    key={label}
                                    style={[
                                        caption,
                                        index === 0 ? monthCell : numberCell,
                                        {
                                            width: columnWidths[index],
                                            color: colors.text.muted,
                                        },
                                    ]}
                                >
                                    {label}
                                </Text>
                            ))}
                        </View>
                        {activity.series.map(({ month, created, resolved, rate }) => {
                            const percentage = formatRate(rate);
                            const values = [month, created ?? '—', resolved ?? '—', percentage];
                            return (
                                <View
                                    key={month}
                                    accessible
                                    accessibilityLabel={`${month}, ${created ?? 'unavailable'} created, ${resolved ?? 'unavailable'} resolved, resolution rate ${rate === null ? 'unavailable' : percentage}`}
                                    style={tableRow}
                                >
                                    {values.map((value, index) => (
                                        <Text
                                            key={tableColumns[index]}
                                            style={[
                                                type.status,
                                                index === 0 ? monthCell : numberCell,
                                                {
                                                    width: columnWidths[index],
                                                    color: tableCellColors[index],
                                                },
                                            ]}
                                        >
                                            {value}
                                        </Text>
                                    ))}
                                </View>
                            );
                        })}
                    </View>
                </ScrollView>
                <Text style={[caption, { color: colors.text.muted }]}>
                    Resolved ÷ created each month. Resolutions can include older
                    tickets. — indicates missing data or no tickets created.
                </Text>
            </View>
        </View>
    );
}
