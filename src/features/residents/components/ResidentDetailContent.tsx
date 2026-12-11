import ActionButton from '@/components/ui/ActionButton';
import {
    DormlyLayout,
    DormlyRadius,
    DormlyShadow,
    DormlySpacing,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import type { AdminUser } from '@/features/users/admin-user.types';
import type { ResidentDocument } from '@/features/residents/manager-resident.types';
import type { RoomManagementData } from '@/features/rooms/room-management.types';
import { activeAssignment, nodePath } from '@/features/rooms/room-management.utils';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import {
    Image,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
    type ViewStyle,
} from 'react-native';

import { FactDivider, DetailFact } from '@/components/data-display/DetailFacts';

export const residentDetailType = {
    body: { ...type.supporting, fontSize: 13, lineHeight: 18 },
    caption: { ...type.caption, fontSize: 12, lineHeight: 16 },
    heading: { ...type.supporting, fontWeight: '600' },
} as const;
const { body, caption, heading } = residentDetailType;
const surface: ViewStyle = {
    padding: DormlySpacing[12],
    gap: DormlyLayout.itemGap,
    borderWidth: 1,
    borderColor: colors.status.info,
    borderRadius: DormlyRadius.card,
    backgroundColor: colors.surface.default,
    boxShadow: DormlyShadow.listItem.boxShadow,
};

export function ResidentSection({
    title,
    icon,
    children,
}: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: ReactNode;
}) {
    return (
        <View style={surface}>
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
                    style={[heading, { flex: 1, color: colors.text.primary }]}
                >
                    {title}
                </Text>
            </View>
            {children}
        </View>
    );
}

export function ResidentField({
    label,
    value,
}: {
    label: string;
    value?: string | null;
}) {
    return (
        <View
            style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}
        >
            <Text style={[caption, { width: 96, color: colors.text.muted }]}>
                {label}
            </Text>
            <Text
                selectable
                style={[
                    body,
                    {
                        flex: 1,
                        minWidth: 0,
                        color: colors.text.primary,
                        fontWeight: '500',
                    },
                ]}
            >
                {value || 'Not provided'}
            </Text>
        </View>
    );
}

function ResidentAvatar({ user }: { user: AdminUser }) {
    const [failed, setFailed] = useState(false);
    const words = user.fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
    const initials =
        words.length > 1
            ? `${words[0][0]}${words[words.length - 1][0]}`
            : words[0]?.slice(0, 2) || 'R';
    return (
        <View
            style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                overflow: 'hidden',
                backgroundColor: colors.action.secondary,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            {user.avatar && !failed ? (
                <Image
                    source={{ uri: user.avatar }}
                    accessibilityLabel={`${user.fullName || 'Resident'} avatar`}
                    style={{ width: 40, height: 40 }}
                    onError={() => setFailed(true)}
                />
            ) : (
                <Text
                    accessible={false}
                    style={[
                        type.body,
                        { color: colors.action.onSecondary, fontWeight: '500' },
                    ]}
                >
                    {initials.toUpperCase()}
                </Text>
            )}
        </View>
    );
}

export function ResidentSummary({
    user,
    data,
    onEdit,
    onAssign,
    onRoom,
}: {
    user: AdminUser;
    data: RoomManagementData;
    onEdit?: () => void;
    onAssign: () => void;
    onRoom: (id: string) => void;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    const current = data.assignments.filter(
        (item) => item.userId === user.id && activeAssignment(item, data.asOf)
    );
    return (
        <View style={surface}>
            <View className="flex-row items-center gap-dormly-8">
                <ResidentAvatar key={user.avatar || user.id} user={user} />
                <View style={{ flex: 1, gap: 4 }}>
                    <Text
                        style={[
                            type.body,
                            { color: colors.text.primary, fontWeight: '700' },
                        ]}
                    >
                        {user.fullName || 'Resident'}
                    </Text>
                    <Text
                        selectable
                        style={[body, { color: colors.text.secondary }]}
                    >
                        {user.email}
                    </Text>
                </View>
                <Text
                    style={[
                        caption,
                        {
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            flexShrink: 1,
                            fontWeight: '600',
                            backgroundColor: user.isActive
                                ? colors.status.success
                                : colors.status.neutral,
                            color: user.isActive
                                ? colors.status.onSuccess
                                : colors.status.onNeutral,
                        },
                    ]}
                >
                    {user.isActive ? 'Active' : 'Inactive'}
                </Text>
            </View>
            <View
                style={{
                    borderTopWidth: 1,
                    borderTopColor: colors.border.decorative,
                    paddingTop: 12,
                    gap: 4,
                }}
            >
                <View className="flex-row items-center gap-dormly-8">
                    <Ionicons
                        name="location-outline"
                        size={18}
                        color={colors.action.primary}
                        accessible={false}
                    />
                    <Text
                        style={[
                            body,
                            {
                                color: colors.action.onSecondary,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        Current room
                    </Text>
                </View>
                {!current.length ? (
                    <Text style={[body, { color: colors.text.secondary }]}>
                        No current room assignment.
                    </Text>
                ) : (
                    current.map((assignment) => {
                        const room = data.nodes.find(
                            (node) => node.id === assignment.roomNodeId
                        );
                        return room ? (
                            <TouchableOpacity
                                key={assignment.id}
                                accessibilityRole="button"
                                accessibilityLabel={`Open room ${nodePath(room, data)}`}
                                onPress={() => onRoom(room.id)}
                                activeOpacity={0.7}
                                style={{
                                    minHeight: 48,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 8,
                                }}
                            >
                                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                                    <Text
                                        style={[
                                            heading,
                                            { color: colors.text.primary },
                                        ]}
                                    >
                                        {room.name}
                                    </Text>
                                    <Text
                                        style={[
                                            caption,
                                            { color: colors.text.secondary },
                                        ]}
                                    >
                                        {nodePath(room, data)}
                                    </Text>
                                </View>
                                <Ionicons
                                    name="chevron-forward-outline"
                                    size={18}
                                    color={colors.action.primary}
                                    accessible={false}
                                />
                            </TouchableOpacity>
                        ) : (
                            <Text
                                key={assignment.id}
                                style={[body, { color: colors.text.muted }]}
                            >
                                Room unavailable
                            </Text>
                        );
                    })
                )}
            </View>
            <View style={{ gap: 8 }}>
                <Text
                    accessibilityRole="header"
                    style={[
                        body,
                        { color: colors.text.primary, fontWeight: '600' },
                    ]}
                >
                    Contact details
                </Text>
                <View
                    style={{ flexDirection: stack ? 'column' : 'row', gap: 8 }}
                >
                    <DetailFact
                        icon="call-outline"
                        label="Phone"
                        value={user.phoneNumber || 'Not provided'}
                        selectable
                    />
                    <FactDivider stacked={stack} />
                    <DetailFact
                        icon="male-female-outline"
                        label="Gender"
                        value={user.gender || 'Not provided'}
                        selectable
                    />
                    <FactDivider stacked={stack} />
                    <DetailFact
                        icon="calendar-outline"
                        label="Birth date"
                        value={user.dateOfBirth?.slice(0, 10) || 'Not provided'}
                        selectable
                    />
                </View>
            </View>
            <View
                style={{
                    flexDirection: stack ? 'column' : 'row',
                    gap: 8,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: colors.border.decorative,
                }}
            >
                {onEdit ? (
                    <ActionButton
                        size="form"
                        label="Edit contact"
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
                    size="compact"
                    label={'Assign\nChange room'}
                    accessibilityLabel="Assign / change room"
                    onPress={onAssign}
                    disabled={!user.isActive}
                    textStyle={[body, { fontWeight: '600' }]}
                    style={{ flex: 1, minHeight: 48, paddingVertical: 8 }}
                    icon={(color) => (
                        <Ionicons
                            name="swap-horizontal-outline"
                            size={18}
                            color={color}
                            accessible={false}
                        />
                    )}
                />
            </View>
        </View>
    );
}

export function ResidentDocumentRow({
    document,
    onView,
}: {
    document: ResidentDocument;
    onView: () => void;
}) {
    const statusColor =
        document.status === 'APPROVED'
            ? colors.status.onSuccess
            : document.status === 'REJECTED'
              ? colors.status.onDanger
              : document.status === 'PENDING'
                ? colors.status.onWarning
                : colors.text.secondary;
    const date = document.createdAt ? new Date(document.createdAt) : null;
    return (
        <View
            style={{
                borderTopWidth: 1,
                borderTopColor: colors.border.decorative,
                paddingTop: 12,
                gap: 8,
            }}
        >
            <View className="flex-row flex-wrap items-center justify-between gap-dormly-8">
                <Text
                    style={[
                        body,
                        {
                            color: colors.text.primary,
                            fontWeight: '500',
                            flexShrink: 1,
                        },
                    ]}
                >
                    {document.documentType
                        .replace(/_/g, ' ')
                        .toLowerCase()
                        .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                </Text>
                <Text style={[caption, { color: statusColor }]}>
                    {document.status}
                </Text>
            </View>
            {document.rejectReason ? (
                <Text
                    selectable
                    style={[body, { color: colors.action.destructive }]}
                >
                    Reason: {document.rejectReason}
                </Text>
            ) : null}
            {document.createdAt ? (
                <Text style={[caption, { color: colors.text.muted }]}>
                    Submitted{' '}
                    {date && Number.isFinite(date.getTime())
                        ? date.toLocaleDateString()
                        : document.createdAt}
                </Text>
            ) : null}
            <ActionButton
                size="compact"
                label="View file"
                accessibilityLabel={`View ${document.documentType.replace(/_/g, ' ')} file`}
                colorStyle="outline"
                colorFamily="blue"
                onPress={onView}
                textStyle={body}
                style={{ minHeight: 48, paddingVertical: 8 }}
                icon={(color) => (
                    <Ionicons name="eye-outline" size={18} color={color} accessible={false} />
                )}
            />
        </View>
    );
}
