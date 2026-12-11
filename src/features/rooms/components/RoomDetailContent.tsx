import ActionButton, { LabeledButton } from '@/components/ui/ActionButton';
import LocationDeleteButton from '@/features/buildings/components/LocationDeleteButton';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { ManagedNode, RoomManagementData } from '@/features/rooms/room-management.types';
import { effectiveGender, nodePath } from '@/features/rooms/room-management.utils';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { body, caption, card } from '@/features/rooms/components/room-detail.styles';
import { DetailFact, FactDivider } from '@/components/data-display/DetailFacts';

function Section({
    title,
    icon,
    children,
}: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: ReactNode;
}) {
    return (
        <View style={card}>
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
                        name={icon}
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                </View>
                <Text
                    accessibilityRole="header"
                    style={[
                        type.supporting,
                        {
                            flex: 1,
                            fontWeight: '600',
                            color: colors.text.primary,
                        },
                    ]}
                >
                    {title}
                </Text>
            </View>
            {children}
        </View>
    );
}

export function RoomSummary({
    node,
    data,
    occupied,
}: {
    node: ManagedNode;
    data: RoomManagementData;
    occupied: number;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const gender = effectiveGender(node, data);
    const policy =
        gender === 'MALE'
            ? 'Male'
            : gender === 'FEMALE'
              ? 'Female'
              : gender === 'MIXED'
                ? 'Any gender'
                : 'No restriction';
    const capacity = node.maxCapacity;
    const knownCapacity =
        typeof capacity === 'number' &&
        Number.isFinite(capacity) &&
        capacity > 0;
    return (
        <View className="gap-dormly-12">
            <View style={card}>
                <View className="flex-row items-center gap-dormly-8">
                    <View
                        style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            backgroundColor: colors.action.secondary,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="bed-outline"
                            size={22}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text
                            style={[
                                type.body,
                                {
                                    color: colors.text.primary,
                                    fontWeight: '700',
                                },
                            ]}
                        >
                            {node.name}
                        </Text>
                    </View>
                    <Text
                        style={[
                            caption,
                            {
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 8,
                                backgroundColor:
                                    node.status === 'ENABLE'
                                        ? colors.status.success
                                        : colors.status.neutral,
                                color:
                                    node.status === 'ENABLE'
                                        ? colors.status.onSuccess
                                        : colors.status.onNeutral,
                                flexShrink: 1,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        {node.status || 'Not set'}
                    </Text>
                </View>
                <View className="flex-row items-center gap-dormly-8">
                    <Ionicons
                        name="location-outline"
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                    <Text
                        selectable
                        accessibilityLabel={`Location: ${nodePath(node, data)}`}
                        style={[
                            body,
                            {
                                flex: 1,
                                color: colors.text.primary,
                                fontWeight: '500',
                            },
                        ]}
                    >
                        {nodePath(node, data)}
                    </Text>
                </View>
                <View
                    style={{
                        padding: 12,
                        borderRadius: 12,
                        gap: 8,
                        backgroundColor: colors.status.info,
                    }}
                >
                    <View
                        style={{
                            flexDirection:
                                width < 360 || fontScale > 1.3
                                    ? 'column'
                                    : 'row',
                            gap: 12,
                        }}
                    >
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text
                                style={[
                                    caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                Residents / capacity
                            </Text>
                            <Text
                                style={[
                                    type.body,
                                    {
                                        color: colors.action.primary,
                                        fontWeight: '700',
                                    },
                                ]}
                            >
                                {occupied} / {capacity ?? '—'}
                            </Text>
                        </View>
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text
                                style={[
                                    caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                Availability
                            </Text>
                            <Text
                                style={[
                                    knownCapacity ? type.body : body,
                                    {
                                        color:
                                            knownCapacity && occupied < capacity
                                                ? colors.status.onSuccess
                                                : colors.text.primary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {knownCapacity
                                    ? `${Math.max(0, capacity - occupied)} vacant beds`
                                    : 'Capacity not available'}
                            </Text>
                        </View>
                    </View>
                    <View
                        accessible={false}
                        style={{
                            height: 6,
                            borderRadius: 3,
                            overflow: 'hidden',
                            backgroundColor: colors.action.secondary,
                        }}
                    >
                        <View
                            style={{
                                height: '100%',
                                width: `${knownCapacity ? Math.min(100, (occupied / capacity) * 100) : 0}%`,
                                backgroundColor: colors.action.primary,
                            }}
                        />
                    </View>
                    {knownCapacity && occupied > capacity ? (
                        <Text
                            style={[
                                caption,
                                { color: colors.status.onWarning },
                            ]}
                        >
                            Above recorded capacity
                        </Text>
                    ) : null}
                </View>
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 12 }}
                >
                    <DetailFact
                        icon="male-female-outline"
                        label="Gender policy"
                        value={policy}
                    />
                    <FactDivider stacked={stack} />
                    <DetailFact
                        icon="layers-outline"
                        label="Location type"
                        value={
                            data.nodeTypes.find(
                                (item) => item.id === node.nodeTypeId
                            )?.name || 'Unknown'
                        }
                    />
                </View>
            </View>
            {node.description ? (
                <Section title="Room description" icon="document-text-outline">
                    <View
                        style={{
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.surface.subtle,
                        }}
                    >
                        <Text
                            selectable
                            style={[body, { color: colors.text.secondary }]}
                        >
                            {node.description}
                        </Text>
                    </View>
                </Section>
            ) : null}
        </View>
    );
}

export function RoomActions({
    canDelete,
    onEdit,
    onAssign,
    onDelete,
}: {
    canDelete: boolean;
    onEdit?: () => void;
    onAssign: () => void;
    onDelete?: () => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    return (
        <Section title="Room actions" icon="settings-outline">
            <View
                style={{
                    flexDirection:
                        width < 360 || fontScale > 1.3 ? 'column' : 'row',
                    gap: 8,
                }}
            >
                {onEdit ? (
                    <ActionButton
                        size="form"
                        label="Edit room"
                        colorStyle="outline"
                        colorFamily="blue"
                        onPress={onEdit}
                        textStyle={[body, { fontWeight: '600' }]}
                        style={{ flex: 1 }}
                        icon={(color) => (
                            <Ionicons
                                name="create-outline"
                                size={18}
                                color={color}
                                accessible={false}
                            />
                        )}
                    />
                ) : null}
                <ActionButton
                    colorStyle="outline"
                    colorFamily="blue"
                    size="form"
                    label="Assign resident"
                    onPress={onAssign}
                    textStyle={[body, { fontWeight: '600' }]}
                    style={{ flex: 1 }}
                    icon={(color) => (
                        <Ionicons
                            name="person-add-outline"
                            size={18}
                            color={color}
                            accessible={false}
                        />
                    )}
                />
            </View>
            {onDelete ? (
                <LocationDeleteButton
                    label="Delete room"
                    disabled={!canDelete}
                    onPress={onDelete}
                />
            ) : null}
            {onDelete && !canDelete ? (
                <Text style={[caption, { color: colors.text.muted }]}>
                    Locations with child locations, occupancy, or assignment
                    history cannot be deleted here. Disable the location to
                    retain its records.
                </Text>
            ) : null}
        </Section>
    );
}

export function RoomResidentsHeader({
    history,
    count,
    onToggle,
}: {
    history: boolean;
    count: number;
    onToggle: () => void;
}) {
    return (
        <View className="flex-row items-center gap-dormly-8">
            <Text
                accessibilityRole="header"
                style={[
                    type.supporting,
                    {
                        flex: 1,
                        minWidth: 0,
                        maxWidth: '100%',
                        color: colors.text.primary,
                        fontWeight: '600',
                    },
                ]}
            >
                {history ? 'Assignment history' : 'Current residents'} ({count})
            </Text>
            <LabeledButton
                size="compact"
                colorStyle="ghost"
                colorFamily="blue"
                accessibilityRole="button"
                accessibilityLabel={
                    history ? 'Show current residents' : 'View assignment history'
                }
                accessibilityState={{ selected: history }}
                onPress={onToggle}
                style={{
                    minHeight: 48,
                    flexShrink: 0,
                    maxWidth: '100%',
                    paddingHorizontal: 8,
                    justifyContent: 'center',
                }}
            >
                {({ label: renderLabel }) => (
                    <>
                        {renderLabel({
                            style: [body, { fontWeight: '600' }],
                            children: history ? 'Current\u00a0only' : 'View\u00a0history',
                        })}
                    </>
                )}
            </LabeledButton>
        </View>
    );
}
