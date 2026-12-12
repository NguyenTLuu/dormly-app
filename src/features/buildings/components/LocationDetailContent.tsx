import ActionButton from '@/components/ui/ActionButton';
import SectionCard from '@/components/ui/SectionCard';
import { DormlyLayout, DormlyShadow, DormlySpacing, DormlyColors as colors } from '@/theme/theme';
import type { ManagedNode, RoomManagementData } from '@/features/rooms/room-management.types';
import {
    effectiveGender,
    nodePath,
    nodeTypeKind,
} from '@/features/rooms/room-management.utils';
import { Ionicons } from '@expo/vector-icons';
import {
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { FactDivider, DetailFact } from '@/components/data-display/DetailFacts';
import LocationDeleteButton from '@/features/buildings/components/LocationDeleteButton';

const body = { fontSize: 13, lineHeight: 18 } as const;
const caption = { fontSize: 12, lineHeight: 16 } as const;
const heading = {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.text.primary,
} as const;
const cardStyle = {
    padding: DormlySpacing[12],
    gap: DormlyLayout.itemGap,
    borderWidth: 1,
    borderColor: colors.status.info,
    boxShadow: DormlyShadow.listItem.boxShadow,
} as const;

function statusColors(status?: string | null) {
    switch (status?.toUpperCase()) {
        case 'ACTIVE':
            return {
                backgroundColor: colors.status.success,
                color: colors.status.onSuccess,
            };
        case 'ENABLE':
            return {
                backgroundColor: colors.status.info,
                color: colors.status.onInfo,
            };
        case 'DISABLED':
            return {
                backgroundColor: colors.status.danger,
                color: colors.status.onDanger,
            };
        default:
            return {
                backgroundColor: colors.status.neutral,
                color: colors.status.onNeutral,
            };
    }
}

function locationIcon(kind: string) {
    switch (kind) {
        case 'building':
            return 'business-outline';
        case 'floor':
            return 'layers-outline';
        case 'room':
            return 'bed-outline';
        default:
            return 'location-outline';
    }
}

function LocationStatus({ status }: { status?: string | null }) {
    return (
        <Text
            style={[
                caption,
                {
                    flexShrink: 1,
                    fontWeight: '600',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                },
                statusColors(status),
            ]}
        >
            {status || 'Not set'}
        </Text>
    );
}

export default function LocationDetailContent({
    node,
    data,
    locations,
    canDelete,
    onEdit,
    onDelete,
    onOpenChild,
}: {
    node: ManagedNode;
    data: RoomManagementData;
    locations: ManagedNode[];
    canDelete: boolean;
    onEdit?: () => void;
    onDelete?: () => void;
    onOpenChild: (id: string) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const type = data.nodeTypes.find((item) => item.id === node.nodeTypeId);
    const kind = type ? nodeTypeKind(type, data.nodeTypes) : 'other';
    const useFormActions = kind === 'building' || kind === 'floor';
    const gender = effectiveGender(node, data);
    const genderLabel =
        gender === 'MALE'
            ? 'Male'
            : gender === 'FEMALE'
              ? 'Female'
              : gender === 'MIXED'
                ? 'Any gender'
                : 'No restriction';
    const items = locations.map((child) => {
        const childType = data.nodeTypes.find(
            (item) => item.id === child.nodeTypeId
        );
        const childKind = childType
            ? nodeTypeKind(childType, data.nodeTypes)
            : 'other';
        return { child, childType, kind: childKind };
    });
    const collection =
        kind === 'building' && items.every((item) => item.kind === 'floor')
            ? 'Floors'
            : kind === 'floor' && items.every((item) => item.kind === 'room')
              ? 'Rooms'
              : 'Child locations';
    return (
        <View className="gap-dormly-12">
            <SectionCard variant="grouped" style={cardStyle}>
                <View className="flex-row items-center gap-dormly-8">
                    <View
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: colors.action.secondary }}
                    >
                        <Ionicons
                            name={locationIcon(kind)}
                            size={20}
                            color={colors.action.primary}
                            accessible={false}
                        />
                    </View>
                    <Text
                        accessibilityRole="header"
                        style={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 16,
                            lineHeight: 22,
                            fontWeight: '700',
                            color: colors.text.primary,
                        }}
                    >
                        {node.name}
                    </Text>
                    <LocationStatus status={node.status} />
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
                        style={[
                            body,
                            { flex: 1, color: colors.text.secondary },
                        ]}
                    >
                        {nodePath(node, data)}
                    </Text>
                </View>
                <FactDivider stacked />
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 12 }}
                >
                    <DetailFact
                        icon={locationIcon(kind)}
                        label="Location type"
                        value={type?.name || 'Unknown'}
                    />
                    <FactDivider stacked={stack} />
                    <DetailFact
                        icon="male-female-outline"
                        label="Gender policy"
                        value={genderLabel}
                    />
                </View>
            </SectionCard>
            {node.description ? (
                <SectionCard variant="grouped" style={cardStyle}>
                    <Text accessibilityRole="header" style={heading}>
                        Description
                    </Text>
                    <Text
                        selectable
                        style={[
                            body,
                            {
                                padding: 10,
                                borderRadius: 10,
                                backgroundColor: colors.surface.subtle,
                                color: colors.text.primary,
                            },
                        ]}
                    >
                        {node.description}
                    </Text>
                </SectionCard>
            ) : null}
            {onEdit && onDelete ? (
                <SectionCard variant="grouped" style={cardStyle}>
                    <Text accessibilityRole="header" style={heading}>
                        Location actions
                    </Text>
                    <View
                        style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}
                    >
                        <ActionButton
                            size={useFormActions ? 'form' : 'compact'}
                            label="Edit location"
                            colorStyle="outline"
                            colorFamily="blue"
                            onPress={onEdit}
                            textStyle={body}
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
                        {useFormActions ? (
                            <LocationDeleteButton
                                label="Delete location"
                                disabled={!canDelete}
                                onPress={onDelete}
                                style={{ flex: 1 }}
                            />
                        ) : (
                            <ActionButton
                                size="compact"
                                label="Delete location"
                                colorStyle="saturated"
                                colorFamily="red"
                                disabled={!canDelete}
                                onPress={onDelete}
                                textStyle={body}
                                style={{ flex: 1 }}
                                icon={(color) => (
                                    <Ionicons
                                        name="trash-outline"
                                        size={18}
                                        color={color}
                                        accessible={false}
                                    />
                                )}
                            />
                        )}
                    </View>
                    {!canDelete ? (
                        <Text style={[caption, { color: colors.text.secondary }]}>
                            Locations with child locations, occupancy, or assignment
                            history cannot be deleted here. Disable the location to
                            retain its records.
                        </Text>
                    ) : null}
                </SectionCard>
            ) : null}
            <SectionCard variant="grouped" style={cardStyle}>
                <Text accessibilityRole="header" style={heading}>
                    {`${collection} (${items.length})`}
                </Text>
                {items.length ? (
                    items.map(({ child, childType, kind: childKind }) => (
                        <TouchableOpacity
                            key={child.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Open ${child.name}`}
                            onPress={() => onOpenChild(child.id)}
                            activeOpacity={0.72}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                minHeight: 48,
                                gap: 8,
                                paddingVertical: 8,
                                borderTopWidth: 1,
                                borderTopColor: colors.border.decorative,
                            }}
                        >
                            <View
                                className="h-8 w-8 items-center justify-center rounded-lg"
                                style={{
                                    backgroundColor: colors.action.secondary,
                                }}
                            >
                                <Ionicons
                                    name={locationIcon(childKind)}
                                    size={16}
                                    color={colors.action.primary}
                                    accessible={false}
                                />
                            </View>
                            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                                <Text
                                    style={[
                                        body,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '600',
                                        },
                                    ]}
                                >
                                    {child.name}
                                </Text>
                                <Text
                                    style={[
                                        caption,
                                        { color: colors.text.secondary },
                                    ]}
                                >
                                    {childType?.name || 'Unknown'}
                                    {childKind === 'room' &&
                                    child.maxCapacity != null
                                        ? ` · Capacity ${child.maxCapacity}`
                                        : ''}
                                </Text>
                            </View>
                            <LocationStatus status={child.status} />
                            <Ionicons
                                name="chevron-forward-outline"
                                size={16}
                                color={colors.text.muted}
                                accessible={false}
                            />
                        </TouchableOpacity>
                    ))
                ) : (
                    <Text style={[body, { color: colors.text.muted }]}>
                        {collection === 'Floors'
                            ? 'No floors in this building.'
                            : collection === 'Rooms'
                              ? 'No rooms on this floor.'
                              : 'No child locations.'}
                    </Text>
                )}
            </SectionCard>
        </View>
    );
}
