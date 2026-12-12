import { LabeledButton } from '@/components/ui/ActionButton';
import { DormlyShadow } from '@/theme/theme';
import type { ResidentDocumentItem, ResidentUser } from '@/features/residents/manager-resident.types';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { normalizeRole, formatLabel, formatDate } from '@/features/residents/resident-directory.utils';

export function AccountCard({
    user,
    busy,
    onToggle,
    onOpen,
    onEditRoles,
}: {
    user: ResidentUser;
    busy: boolean;
    onToggle?: () => void;
    onOpen: () => void;
    onEditRoles?: () => void;
}) {
    const role = normalizeRole(user.roles[0]);
    const status = user.isActive
        ? accountPalette('ACTIVE')
        : accountPalette('INACTIVE');
    const showProfile = user.roles.map(normalizeRole).includes('USER');
    return (
        <View
            className="bg-white rounded-2xl p-4 border border-slate-100"
            style={DormlyShadow.listItem}
        >
            <View className="flex-row items-start">
                <View className="w-12 h-12 rounded-full bg-blue-50 items-center justify-center">
                    <Ionicons name="person-outline" size={23} color="#2563EB" />
                </View>
                <View className="flex-1 ml-3">
                    <Text className="text-[#1E293B] text-base font-bold">
                        {user.fullName || 'Unnamed resident'}
                    </Text>
                    <Text className="text-[#64748B] text-sm mt-1">
                        {user.email}
                    </Text>
                    {user.phoneNumber ? (
                        <Text className="text-[#64748B] text-xs mt-1">
                            {user.phoneNumber}
                        </Text>
                    ) : null}
                </View>
                <View className="items-end gap-2">
                    {[
                        ...new Set(
                            user.roles.length
                                ? user.roles.map(normalizeRole)
                                : [role]
                        ),
                    ].map((name) => (
                        <Badge
                            key={name}
                            label={name}
                            palette={rolePalette(name)}
                        />
                    ))}
                    <Badge
                        label={user.isActive ? 'ACTIVE' : 'INACTIVE'}
                        palette={status}
                    />
                </View>
            </View>
            <View className="border-t border-slate-100 mt-4 pt-3 flex-row items-center justify-between">
                <Text className="text-[#64748B] text-xs">
                    {user.createdAt
                        ? `Created ${formatDate(user.createdAt)}`
                        : 'Account information'}
                </Text>
                {onToggle ? (
                    <LabeledButton
                        colorStyle="saturated"
                        colorFamily={user.isActive ? 'red' : 'green'}
                        size="standard"
                        disabled={busy}
                        onPress={onToggle}
                    >
                        {({ label: renderLabel }) => (
                            <>
                                {renderLabel({
                                    children: user.isActive ? 'Deactivate' : 'Activate',
                                })}
                            </>
                        )}
                    </LabeledButton>
                ) : null}
            </View>
            {onEditRoles || showProfile ? (
                <View className="mt-3 flex-row gap-2">
                    {onEditRoles ? (
                        <LabeledButton
                            size="standard"
                            accessibilityLabel={`Edit roles for ${user.fullName || user.email}`}
                            colorStyle="outline"
                            colorFamily="blue"
                            onPress={onEditRoles}
                            style={{
                                flex: 1,
                                flexDirection: 'row',
                                justifyContent: 'center',
                                gap: 6,
                            }}
                        >
                            {({ label: renderLabel, icon: renderIcon }) => (
                                <>
                                    {renderIcon((color) => (
                                        <Ionicons
                                            name="shield-checkmark-outline"
                                            size={18}
                                            color={color}
                                            accessible={false}
                                        />
                                    ))}
                                    {renderLabel({ children: <>Edit roles</> })}
                                </>
                            )}
                        </LabeledButton>
                    ) : null}
                    {showProfile ? (
                        <LabeledButton
                            colorStyle="outline"
                            colorFamily="blue"
                            size="standard"
                            onPress={onOpen}
                            style={{ flex: 1 }}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>View resident profile</> })}</>
                            )}
                        </LabeledButton>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}

export function DocumentCard({
    document,
    busy,
    reviewed,
    onView,
    onApprove,
    onReject,
}: {
    document: ResidentDocumentItem;
    busy: boolean;
    reviewed: boolean;
    onView: () => void;
    onApprove: () => void;
    onReject: () => void;
}) {
    const status = documentStatusPalette(document.status);
    const reviewDisabled = busy || !reviewed;
    return (
        <View
            className="bg-white rounded-2xl p-4 border border-slate-100"
            style={DormlyShadow.listItem}
        >
            <View className="flex-row items-start">
                <View className="w-11 h-11 rounded-xl bg-purple-50 items-center justify-center">
                    <Ionicons
                        name="document-outline"
                        size={22}
                        color="#7C3AED"
                    />
                </View>
                <View className="ml-3 min-w-0 flex-1">
                    <Text className="text-[#1E293B] text-base font-bold">
                        {document.residentName}
                    </Text>
                    <Text className="text-[#64748B] text-xs mt-1">
                        {document.residentEmail}
                    </Text>
                    <Text className="text-[#7C3AED] text-xs font-bold mt-2">
                        {formatLabel(document.documentType)}
                    </Text>
                </View>
                <View className="ml-2 max-w-[48%] items-end gap-1">
                    <Badge label={formatLabel(document.status)} palette={status} />
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="blue"
                        size="compact"
                        onPress={onView}
                        accessibilityLabel={`View ${formatLabel(document.documentType)} for ${document.residentName}`}
                        style={{
                            alignSelf: 'flex-end',
                            flexDirection: 'row',
                            gap: 6,
                        }}
                    >
                        {({ label: renderLabel, icon: renderIcon }) => (
                            <>
                                {renderIcon((color) => (
                                    <Ionicons
                                        name="eye-outline"
                                        size={18}
                                        color={color}
                                        accessible={false}
                                    />
                                ))}
                                {renderLabel({ children: <>View file</> })}
                            </>
                        )}
                    </LabeledButton>
                </View>
            </View>
            {document.rejectReason ? (
                <Text className="text-red-700 text-xs font-semibold bg-red-50 rounded-xl p-2.5 mt-3">
                    Reason: {document.rejectReason}
                </Text>
            ) : null}
            {document.status === 'PENDING' && !reviewed ? (
                <Text className="text-amber-700 text-xs mt-2">
                    View the file before making a review decision.
                </Text>
            ) : null}
            <View className="border-t border-slate-100 mt-4 pt-3 flex-row items-center justify-between">
                <Text className="text-[#64748B] text-xs">
                    {document.createdAt
                        ? `Submitted ${formatDate(document.createdAt)}`
                        : 'Document submission'}
                </Text>
                {document.status === 'PENDING' ? (
                    <View className="flex-row gap-2">
                        <LabeledButton
                            colorStyle="saturated"
                            colorFamily="red"
                            size="standard"
                            disabled={reviewDisabled}
                            onPress={onReject}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Reject</> })}</>
                            )}
                        </LabeledButton>
                        <LabeledButton
                            colorStyle="saturated"
                            colorFamily="green"
                            size="standard"
                            disabled={reviewDisabled}
                            onPress={onApprove}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Approve</> })}</>
                            )}
                        </LabeledButton>
                    </View>
                ) : null}
            </View>
        </View>
    );
}

function Badge({
    label,
    palette,
}: {
    label: string;
    palette: { background: string; border: string; text: string };
}) {
    return (
        <View
            className="rounded-full px-2.5 py-1 border"
            style={{
                backgroundColor: palette.background,
                borderColor: palette.border,
            }}
        >
            <Text
                className="text-[10px] font-bold"
                style={{ color: palette.text }}
            >
                {label}
            </Text>
        </View>
    );
}

function accountPalette(value: string) {
    return value === 'ACTIVE'
        ? { background: '#DCFCE7', border: '#86EFAC', text: '#15803D' }
        : value === 'INACTIVE'
          ? { background: '#FEE2E2', border: '#FCA5A5', text: '#B91C1C' }
          : { background: '#E0F2FE', border: '#7DD3FC', text: '#0369A1' };
}

function rolePalette(value: string) {
    return value === 'ADMIN'
        ? { background: '#FEE2E2', border: '#FCA5A5', text: '#B91C1C' }
        : value === 'STAFF'
          ? { background: '#F3E8FF', border: '#D8B4FE', text: '#7E22CE' }
          : value === 'USER'
            ? { background: '#E0F2FE', border: '#7DD3FC', text: '#0369A1' }
            : { background: '#F1F5F9', border: '#CBD5E1', text: '#475569' };
}

function documentStatusPalette(value: string) {
    return value === 'APPROVED'
        ? { background: '#DCFCE7', border: '#86EFAC', text: '#15803D' }
        : value === 'REJECTED'
          ? { background: '#FEE2E2', border: '#FCA5A5', text: '#B91C1C' }
          : value === 'PENDING'
            ? { background: '#FEF3C7', border: '#FCD34D', text: '#A16207' }
            : { background: '#F3E8FF', border: '#D8B4FE', text: '#7E22CE' };
}
