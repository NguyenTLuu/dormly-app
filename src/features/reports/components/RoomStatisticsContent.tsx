import SectionCard from '@/components/ui/SectionCard';
import {
    DormlyLayout,
    DormlyShadow,
    DormlySpacing,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { roomInsights } from '@/features/reports/operational-insights.utils';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
    type ViewStyle,
} from 'react-native';
import { ComparisonBar } from './ReportCharts';
import StatisticsKpiBanner from './StatisticsKpiBanner';

type Rooms = ReturnType<typeof roomInsights>;
type Building = Rooms['byBuilding'][number];
const surface: ViewStyle = {
    padding: DormlySpacing[12],
    gap: DormlyLayout.itemGap,
    borderWidth: 1,
    borderColor: colors.status.info,
    boxShadow: DormlyShadow.listItem.boxShadow,
};

function occupancy(occupied: number, beds: number) {
    return beds > 0 ? `${Math.round((occupied / beds) * 100)}%` : '—';
}

function CapacityNote({ occupied, beds }: { occupied: number; beds: number }) {
    if (beds > 0 && occupied <= beds) return null;
    return (
        <Text
            style={[
                type.caption,
                {
                    color:
                        occupied > beds
                            ? colors.status.onWarning
                            : colors.text.muted,
                },
            ]}
        >
            {beds > 0 ? 'Above recorded capacity' : 'No bed capacity recorded'}
        </Text>
    );
}

function BuildingOccupancy({ building }: { building: Building }) {
    const [expanded, setExpanded] = useState(false);
    const hasFloors = building.floors.length > 0;
    return (
        <View
            style={{
                borderTopWidth: 1,
                borderTopColor: colors.border.decorative,
                paddingTop: 8,
                gap: 8,
            }}
        >
            <TouchableOpacity
                disabled={!hasFloors}
                activeOpacity={0.7}
                onPress={() => setExpanded((current) => !current)}
                accessibilityRole={hasFloors ? 'button' : undefined}
                accessibilityLabel={
                    hasFloors
                        ? `${expanded ? 'Hide' : 'Show'} floors for ${building.name}`
                        : undefined
                }
                accessibilityState={hasFloors ? { expanded } : undefined}
                style={{
                    minHeight: 48,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                }}
            >
                <View style={{ flex: 1, gap: 4 }}>
                    <Text
                        style={[
                            type.supporting,
                            {
                                color: colors.text.primary,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        {building.name}
                    </Text>
                    <Text style={[type.caption, { color: colors.text.muted }]}>
                        {building.rooms} rooms · {building.floors.length} floors
                    </Text>
                </View>
                <Text
                    style={[
                        type.supporting,
                        { color: colors.action.primary, fontWeight: '600' },
                    ]}
                >
                    {occupancy(building.occupied, building.beds)}
                </Text>
                {hasFloors ? (
                    <Ionicons
                        name={
                            expanded
                                ? 'chevron-up-outline'
                                : 'chevron-down-outline'
                        }
                        size={18}
                        color={colors.text.muted}
                        accessible={false}
                    />
                ) : null}
            </TouchableOpacity>
            <ComparisonBar value={building.occupied} total={building.beds} />
            <Text style={[type.caption, { color: colors.text.secondary }]}>
                {building.occupied} / {building.beds} beds occupied ·{' '}
                {Math.max(0, building.beds - building.occupied)} vacant
            </Text>
            <CapacityNote occupied={building.occupied} beds={building.beds} />
            {!hasFloors ? (
                <Text style={[type.caption, { color: colors.text.muted }]}>
                    No floors recorded.
                </Text>
            ) : null}
            {expanded ? (
                <View
                    style={{
                        gap: 12,
                        backgroundColor: colors.status.info,
                        borderRadius: 12,
                        padding: 12,
                    }}
                >
                    {building.floors.map((floor) => (
                        <View key={floor.id} style={{ gap: 8 }}>
                            <View className="flex-row flex-wrap justify-between gap-dormly-8">
                                <Text
                                    style={[
                                        type.supporting,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '600',
                                            flexShrink: 1,
                                        },
                                    ]}
                                >
                                    {floor.name}
                                </Text>
                                <Text
                                    style={[
                                        type.supporting,
                                        { color: colors.action.primary },
                                    ]}
                                >
                                    {occupancy(floor.occupied, floor.beds)}
                                </Text>
                            </View>
                            <ComparisonBar
                                value={floor.occupied}
                                total={floor.beds}
                            />
                            <Text
                                style={[
                                    type.caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                {floor.occupied} / {floor.beds} beds occupied ·{' '}
                                {floor.fullRooms} / {floor.rooms} full rooms
                            </Text>
                            <CapacityNote
                                occupied={floor.occupied}
                                beds={floor.beds}
                            />
                        </View>
                    ))}
                </View>
            ) : null}
        </View>
    );
}

export default function RoomStatisticsContent({
    rooms,
    stale = false,
}: {
    rooms: Rooms;
    stale?: boolean;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    return (
        <View className="gap-dormly-12">
            {stale ? (
                <Text
                    style={[type.caption, { color: colors.status.onWarning }]}
                >
                    Refresh failed. Showing previously loaded room figures.
                </Text>
            ) : null}
            <SectionCard style={surface}>
                <View className="flex-row items-center gap-dormly-8">
                    <View
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            backgroundColor: colors.action.secondary,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="bed-outline"
                            size={18}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <Text
                        accessibilityRole="header"
                        style={[
                            type.body,
                            {
                                color: colors.text.primary,
                                fontWeight: '600',
                                flex: 1,
                            },
                        ]}
                    >
                        Bed occupancy
                    </Text>
                </View>
                <View
                    style={{
                        flexDirection: stack ? 'column' : 'row',
                        gap: 12,
                        alignItems: stack ? 'flex-start' : 'center',
                        justifyContent: 'space-between',
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: colors.status.info,
                    }}
                >
                    <View style={{ gap: 4 }}>
                        <Text
                            style={[
                                type.detailTitle,
                                {
                                    color: colors.action.primary,
                                    fontVariant: ['tabular-nums'],
                                },
                            ]}
                        >
                            {occupancy(rooms.occupiedBeds, rooms.totalBeds)}
                        </Text>
                        <Text
                            style={[
                                type.caption,
                                { color: colors.text.secondary },
                            ]}
                        >
                            of bed capacity occupied
                        </Text>
                    </View>
                    <View style={{ gap: 4 }}>
                        <Text
                            style={[
                                type.supporting,
                                {
                                    color: colors.text.primary,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            {rooms.occupiedBeds} / {rooms.totalBeds} beds
                        </Text>
                        <Text
                            style={[type.caption, { color: colors.text.muted }]}
                        >
                            Current assignments
                        </Text>
                    </View>
                </View>
                <ComparisonBar
                    value={rooms.occupiedBeds}
                    total={rooms.totalBeds}
                />
                <View className="flex-row flex-wrap justify-between gap-dormly-8">
                    <Text
                        style={[
                            type.caption,
                            { color: colors.action.onSecondary },
                        ]}
                    >
                        {rooms.occupiedBeds} occupied
                    </Text>
                    <Text style={[type.caption, { color: colors.text.muted }]}>
                        {rooms.vacantBeds} vacant
                    </Text>
                </View>
                <CapacityNote
                    occupied={rooms.occupiedBeds}
                    beds={rooms.totalBeds}
                />
                <StatisticsKpiBanner
                    value={rooms.totalRooms}
                    label="Total rooms"
                    icon="business-outline"
                    gradientId="totalRoomsGradient"
                />
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}
                >
                    {(
                        [
                            {
                                label: 'Full rooms',
                                value: rooms.fullRooms,
                                icon: 'people-outline',
                                background: colors.status.warning,
                                foreground: colors.status.onWarning,
                            },
                            {
                                label: 'Vacant beds',
                                value: rooms.vacantBeds,
                                icon: 'bed-outline',
                                background: colors.status.success,
                                foreground: colors.status.onSuccess,
                            },
                        ] as const
                    ).map((item) => (
                        <View
                            key={item.label}
                            style={{
                                flex: stack ? undefined : 1,
                                minWidth: 0,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                paddingHorizontal: 10,
                                paddingVertical: 10,
                                borderWidth: 1,
                                borderColor: item.background,
                                borderRadius: 12,
                                backgroundColor: item.background,
                            }}
                        >
                            <Ionicons
                                name={item.icon}
                                size={16}
                                color={item.foreground}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    type.caption,
                                    {
                                        fontSize: 12,
                                        lineHeight: 16,
                                        fontWeight: '600',
                                        flex: 1,
                                        minWidth: 0,
                                        color: item.foreground,
                                    },
                                ]}
                            >
                                {item.label}
                            </Text>
                            <Text
                                style={[
                                    type.body,
                                    {
                                        color: item.foreground,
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
            </SectionCard>
            <SectionCard style={surface}>
                <View className="flex-row items-start gap-dormly-8">
                    <View
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            backgroundColor: colors.status.info,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="business-outline"
                            size={18}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text
                            accessibilityRole="header"
                            style={[
                                type.body,
                                {
                                    color: colors.text.primary,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            Building comparison
                        </Text>
                        <Text
                            style={[type.caption, { color: colors.text.muted }]}
                        >
                            Occupied beds / capacity · Tap a building to compare
                            floors
                        </Text>
                    </View>
                </View>
                {rooms.byBuilding.map((building) => (
                    <BuildingOccupancy key={building.id} building={building} />
                ))}
                {!rooms.byBuilding.length ? (
                    <Text
                        style={[type.supporting, { color: colors.text.muted }]}
                    >
                        {rooms.totalRooms
                            ? 'No building breakdown available for these rooms.'
                            : 'No rooms or buildings recorded yet.'}
                    </Text>
                ) : null}
            </SectionCard>
            <Text
                style={[
                    type.caption,
                    { color: colors.text.muted, paddingBottom: 8 },
                ]}
            >
                Bars compare the share of occupied beds in each location. Full
                rooms are counted separately from occupied beds.
            </Text>
        </View>
    );
}
