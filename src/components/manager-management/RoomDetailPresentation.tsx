import ActionButton, { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/constants/theme';
import type {
    ManagedAssignment,
    ManagedNode,
    RoomManagementData,
} from '@/types/roomManagement';
import {
    assignmentWasCancelled,
    effectiveGender,
    nodePath,
} from '@/utils/room-management';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
    type ViewStyle,
} from 'react-native';

const body = { ...type.supporting, fontSize: 13, lineHeight: 18 } as const;
const caption = { ...type.caption, fontSize: 12, lineHeight: 16 } as const;
const assignmentDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});
const assignmentTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

function formatAssignmentTime(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : `${assignmentDate.format(date)} ${assignmentTime.format(date)}`;
}
const card: ViewStyle = {
    padding: 12,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.status.info,
    backgroundColor: colors.surface.default,
    boxShadow: '0px 2px 8px rgba(15, 23, 42, 0.06)',
};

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
                    <RoomDetailFact
                        icon="male-female-outline"
                        label="Gender policy"
                        value={policy}
                    />
                    <FactDivider stacked={stack} />
                    <RoomDetailFact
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
                        size="compact"
                        label="Edit room"
                        variant="secondary"
                        onPress={onEdit}
                        textStyle={[body, { fontWeight: '600' }]}
                        style={{ flex: 1, minHeight: 48, paddingVertical: 8 }}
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
                    size="compact"
                    label="Assign resident"
                    onPress={onAssign}
                    textStyle={[body, { fontWeight: '600' }]}
                    style={{ flex: 1, minHeight: 48, paddingVertical: 8 }}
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
                <LabeledButton
                    size="compact"
                    accessibilityRole="button"
                    accessibilityLabel="Delete room"
                    accessibilityState={{ disabled: !canDelete }}
                    disabled={!canDelete}
                    onPress={onDelete}
                    activeOpacity={0.7}
                    style={{
                        minHeight: 48,
                        flexDirection: 'row',
                        gap: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 12,
                        backgroundColor: canDelete
                            ? colors.status.danger
                            : colors.surface.subtle,
                    }}
                >
                    <Ionicons
                        name="trash-outline"
                        size={18}
                        color={
                            canDelete
                                ? colors.action.destructive
                                : colors.text.muted
                        }
                        accessible={false}
                    />
                    <ButtonLabel
                        style={[
                            body,
                            {
                                fontWeight: '600',
                                color: canDelete
                                    ? colors.action.destructive
                                    : colors.text.muted,
                            },
                        ]}
                    >
                        Delete room
                    </ButtonLabel>
                </LabeledButton>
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
                accessibilityRole="button"
                accessibilityLabel={
                    history
                        ? 'Show current residents'
                        : 'View assignment history'
                }
                accessibilityState={{ selected: history }}
                onPress={onToggle}
                activeOpacity={0.7}
                style={{
                    minHeight: 48,
                    flexShrink: 0,
                    maxWidth: '100%',
                    paddingHorizontal: 8,
                    justifyContent: 'center',
                }}
            >
                <ButtonLabel
                    style={[
                        body,
                        { color: colors.action.primary, fontWeight: '600' },
                    ]}
                >
                    {history ? 'Current\u00a0only' : 'View\u00a0history'}
                </ButtonLabel>
            </LabeledButton>
        </View>
    );
}

export function RoomAssignmentItem({
    assignment,
    name,
    roomPath,
    active,
    scheduled,
    highlighted = false,
    historyCard = false,
    onResident,
    onRoom,
    onContract,
    onMoveOut,
}: {
    assignment: ManagedAssignment;
    name: string;
    roomPath?: string;
    active: boolean;
    scheduled: boolean;
    highlighted?: boolean;
    historyCard?: boolean;
    onResident?: () => void;
    onRoom?: () => void;
    onContract?: () => void;
    onMoveOut?: () => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const status = assignmentWasCancelled(assignment)
        ? 'CANCELLED'
        : active
          ? 'CURRENT'
          : scheduled
            ? 'SCHEDULED'
            : 'ENDED';
    const formatTime = historyCard
        ? formatAssignmentTime
        : (value: string) => new Date(value).toLocaleString();
    const start = formatTime(assignment.startDate);
    const end = assignment.endDate
        ? formatTime(assignment.endDate)
        : 'Open-ended';
    const dates = `${start} \u2192 ${end}`;
    const badge = (
        <Text
            style={[
                caption,
                {
                    alignSelf: 'flex-start',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: active
                        ? colors.status.success
                        : scheduled
                          ? colors.status.warning
                          : colors.status.neutral,
                    color: active
                        ? colors.status.onSuccess
                        : scheduled
                          ? colors.status.onWarning
                          : colors.status.onNeutral,
                },
            ]}
        >
            {status}
        </Text>
    );
    const identityLayout = {
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    } as const;
    const identity = (
        <>
            <View
                style={{
                    width: historyCard ? 36 : 28,
                    height: historyCard ? 36 : 28,
                    borderRadius: historyCard ? 18 : 14,
                    backgroundColor: colors.action.secondary,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Ionicons
                    name="person-outline"
                    size={18}
                    color={colors.action.primary}
                    accessible={false}
                />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
                <Text
                    style={[
                        body,
                        {
                            color: colors.text.primary,
                            fontWeight: highlighted ? '700' : '500',
                            ...(historyCard
                                ? { fontSize: 16, lineHeight: 22 }
                                : {}),
                        },
                    ]}
                >
                    {name}
                </Text>
                <Text style={[caption, { color: colors.text.muted }]}>
                    {roomPath || 'Room unavailable'}
                </Text>
            </View>
        </>
    );
    return (
        <View
            style={{
                padding: 12,
                gap: historyCard ? 12 : 8,
                borderRadius: historyCard ? 16 : 12,
                borderWidth: highlighted ? 0 : 1,
                boxShadow: highlighted ? card.boxShadow : undefined,
                borderColor: colors.border.decorative,
                backgroundColor: colors.surface.default,
            }}
        >
            <View className="flex-row items-center gap-dormly-8">
                {onResident ? (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`View resident ${name}`}
                        onPress={onResident}
                        activeOpacity={0.7}
                        style={identityLayout}
                    >
                        {identity}
                    </TouchableOpacity>
                ) : (
                    <View style={identityLayout}>{identity}</View>
                )}
                {highlighted && !stack ? badge : null}
                {onRoom ? (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Open room details"
                        onPress={onRoom}
                        style={{
                            width: 48,
                            minHeight: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={
                                highlighted ? 'location-outline' : 'bed-outline'
                            }
                            size={18}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </TouchableOpacity>
                ) : null}
            </View>
            {highlighted && stack ? badge : null}
            {historyCard ? (
                <>
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.status.info,
                        }}
                    >
                        <Ionicons
                            name="calendar-outline"
                            size={20}
                            color={colors.action.primary}
                            accessible={false}
                        />
                        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                            <Text
                                style={[
                                    caption,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                Assignment period
                            </Text>
                            <View
                                style={{
                                    flexDirection: 'row',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    gap: 6,
                                }}
                            >
                                <Text
                                    style={[
                                        body,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '700',
                                        },
                                    ]}
                                >
                                    {start}
                                </Text>
                                <Text
                                    style={[
                                        body,
                                        { color: colors.text.secondary },
                                    ]}
                                >
                                    →
                                </Text>
                                <Text
                                    style={[
                                        body,
                                        assignment.endDate
                                            ? {
                                                  color: colors.text.primary,
                                                  fontWeight: '700',
                                              }
                                            : {
                                                  color: colors.status
                                                      .onSuccess,
                                                  backgroundColor:
                                                      colors.status.success,
                                                  borderRadius: 8,
                                                  paddingHorizontal: 8,
                                                  paddingVertical: 4,
                                                  fontWeight: '600',
                                              },
                                    ]}
                                >
                                    {end}
                                </Text>
                            </View>
                        </View>
                    </View>
                    {assignment.assignedBy ? (
                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                borderTopWidth: 1,
                                borderTopColor: colors.border.decorative,
                                paddingTop: 10,
                            }}
                        >
                            <Ionicons
                                name="person-outline"
                                size={18}
                                color={colors.action.primary}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    body,
                                    {
                                        flex: 1,
                                        color: colors.text.secondary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                Assigned by: {assignment.assignedBy}
                            </Text>
                        </View>
                    ) : null}
                </>
            ) : highlighted ? (
                <View
                    style={{
                        flexDirection: stack ? 'column' : 'row',
                        paddingVertical: 4,
                        gap: 12,
                    }}
                >
                    <RoomDetailFact
                        icon="calendar-outline"
                        label="Assigned time"
                        value={dates}
                    />
                    {assignment.assignedBy ? (
                        <>
                            <FactDivider stacked={stack} />
                            <RoomDetailFact
                                icon="person-outline"
                                label="Assigned by"
                                value={assignment.assignedBy}
                            />
                        </>
                    ) : null}
                </View>
            ) : (
                <>
                    {badge}
                    <Text style={[caption, { color: colors.text.secondary }]}>
                        {dates}
                    </Text>
                    {assignment.assignedBy ? (
                        <Text style={[caption, { color: colors.text.muted }]}>
                            Assigned by: {assignment.assignedBy}
                        </Text>
                    ) : null}
                </>
            )}
            {assignment.notes ? (
                <Text
                    selectable
                    style={[body, { color: colors.text.secondary }]}
                >
                    {assignment.notes}
                </Text>
            ) : null}
            {onContract || (active && onMoveOut) ? (
                <View
                    className="flex-row flex-wrap gap-dormly-8"
                    style={
                        highlighted
                            ? {
                                  borderTopWidth: 1,
                                  borderTopColor: colors.border.decorative,
                                  justifyContent: 'center',
                              }
                            : undefined
                    }
                >
                    {onContract ? (
                        <LabeledButton
                            size="compact"
                            accessibilityRole="button"
                            onPress={onContract}
                            style={{
                                minHeight: 48,
                                paddingHorizontal: 8,
                                justifyContent: 'center',
                            }}
                        >
                            <ButtonLabel
                                style={[body, { color: colors.action.primary }]}
                            >
                                Open contract
                            </ButtonLabel>
                        </LabeledButton>
                    ) : null}
                    {active && onMoveOut ? (
                        <LabeledButton
                            size="compact"
                            accessibilityRole="button"
                            onPress={onMoveOut}
                            style={{
                                minHeight: 48,
                                paddingHorizontal: 8,
                                justifyContent: 'center',
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                            }}
                        >
                            {highlighted ? (
                                <Ionicons
                                    name="log-out-outline"
                                    size={18}
                                    color={colors.action.destructive}
                                    accessible={false}
                                />
                            ) : null}
                            <ButtonLabel
                                style={[
                                    body,
                                    {
                                        color: colors.action.destructive,
                                        fontWeight: highlighted
                                            ? '600'
                                            : undefined,
                                    },
                                ]}
                            >
                                Move out resident
                            </ButtonLabel>
                        </LabeledButton>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}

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
