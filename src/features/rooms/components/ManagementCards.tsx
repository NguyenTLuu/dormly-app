import { Ionicons } from '@expo/vector-icons';
import { DormlyShadow } from '@/theme/theme';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];

function CardStatus({ label, active }: { label: string; active?: boolean }) {
    return (
        <View
            className={`self-start flex-row items-center gap-1.5 rounded-lg px-2 py-1 ${active === true ? 'bg-emerald-50' : active === false ? 'bg-amber-50' : 'bg-slate-100'}`}
        >
            {active != null ? (
                <Ionicons
                    name={active ? 'checkmark-circle' : 'pause-circle'}
                    size={13}
                    color={active ? '#047857' : '#92400E'}
                    accessible={false}
                />
            ) : null}
            <Text
                className={`text-xs font-semibold ${active === true ? 'text-emerald-700' : active === false ? 'text-amber-800' : 'text-slate-600'}`}
            >
                {label}
            </Text>
        </View>
    );
}

export function ManagementRoomCard({
    name,
    location,
    occupied,
    capacity,
    gender,
    status,
    onPress,
}: {
    name: string;
    location: string;
    occupied: number;
    capacity: number | null | undefined;
    gender: string;
    status: string;
    onPress: () => void;
}) {
    const full = capacity != null && occupied >= capacity;
    const color = full ? '#92400E' : occupied === 0 ? '#475569' : '#1D4ED8';
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${location}, ${occupied} of ${capacity ?? 'unknown'} residents, ${gender}, ${status}`}
            onPress={onPress}
            activeOpacity={0.7}
            className="rounded-2xl border border-slate-200 bg-white"
            style={[DormlyShadow.listItem, { flex: 1, minWidth: 0 }]}
        >
            <View className="p-3 gap-2">
                <View className="flex-row items-center justify-between gap-2">
                    <Ionicons
                        name="bed-outline"
                        size={20}
                        color="#2563EB"
                        accessible={false}
                    />
                    <Ionicons
                        name="chevron-forward"
                        size={16}
                        color="#64748B"
                        accessible={false}
                    />
                </View>
                <Text className="text-slate-800 text-xl font-bold">{name}</Text>
                <Text className="text-slate-500 text-xs">{location}</Text>
                <CardStatus label={status} />
            </View>
            <View
                className={`border-t border-slate-100 rounded-b-2xl px-3 py-2 flex-row items-center justify-between gap-2 ${full ? 'bg-amber-50' : occupied === 0 ? 'bg-slate-50' : 'bg-blue-50'}`}
            >
                <View className="flex-row items-center gap-2">
                    <Ionicons
                        name="people-outline"
                        size={18}
                        color={color}
                        accessible={false}
                    />
                    <Text
                        className="text-lg font-bold"
                        style={{ color, fontVariant: ['tabular-nums'] }}
                    >
                        {occupied}
                        <Text className="text-sm font-medium">
                            {' '}
                            / {capacity ?? '—'}
                        </Text>
                    </Text>
                </View>
                <Text
                    className="text-xs font-medium shrink text-right"
                    style={{ color }}
                >
                    {gender}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

export function ManagementResidentCard({
    name,
    email,
    active,
    room,
    location,
    onPress,
}: {
    name: string;
    email: string;
    active: boolean;
    room?: string;
    location?: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            onPress={onPress}
            activeOpacity={0.7}
            className="rounded-2xl border border-slate-200 bg-white p-4 gap-3"
            style={DormlyShadow.listItem}
        >
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                    <Ionicons
                        name="person-outline"
                        size={21}
                        color="#2563EB"
                        accessible={false}
                    />
                </View>
                <View className="flex-1 gap-0.5">
                    <Text className="text-slate-800 font-bold text-base">
                        {name}
                    </Text>
                    <Text
                        className="text-slate-500 text-xs"
                        numberOfLines={1}
                        accessibilityLabel={email}
                    >
                        {email}
                    </Text>
                </View>
                <Ionicons
                    name="chevron-forward"
                    size={18}
                    color="#64748B"
                    accessible={false}
                />
            </View>
            <View className="border-t border-slate-100 pt-3 gap-2">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2 shrink">
                        <Ionicons
                            name={room ? 'bed-outline' : 'home-outline'}
                            size={20}
                            color={room ? '#1D4ED8' : '#64748B'}
                            accessible={false}
                        />
                        <Text
                            className={`text-base font-bold shrink ${room ? 'text-blue-700' : 'text-slate-500'}`}
                        >
                            {room || 'No current room'}
                        </Text>
                    </View>
                    <CardStatus
                        label={active ? 'Active' : 'Inactive'}
                        active={active}
                    />
                </View>
                {location ? (
                    <Text className="text-slate-500 text-xs">{location}</Text>
                ) : null}
            </View>
        </TouchableOpacity>
    );
}

function LocationAction({
    label,
    icon,
    onPress,
    accessibilityLabel,
    primary = false,
}: {
    label: string;
    icon: IconName;
    onPress: () => void;
    accessibilityLabel: string;
    primary?: boolean;
}) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            onPress={onPress}
            activeOpacity={0.7}
            className={`min-h-12 flex-1 items-center justify-center rounded-xl border px-3 py-2 ${primary ? 'bg-blue-600 border-blue-600' : 'bg-blue-50 border-blue-200'}`}
        >
            <View className="flex-row items-center justify-center gap-2">
                <Ionicons
                    name={icon}
                    size={18}
                    color={primary ? '#FFFFFF' : '#1D4ED8'}
                    accessible={false}
                />
                <Text
                    className={`text-sm font-semibold text-center shrink ${primary ? 'text-white' : 'text-blue-700'}`}
                    style={{
                        textAlignVertical: 'center',
                        includeFontPadding: false,
                    }}
                >
                    {label}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

export function ManagementLocationCard({
    name,
    location,
    type,
    status,
    icon,
    onEdit,
    onDetails,
}: {
    name: string;
    location: string;
    type: string;
    status: string;
    icon: IconName;
    onEdit?: () => void;
    onDetails: () => void;
}) {
    return (
        <View
            className="rounded-2xl bg-white border border-slate-200 p-3 gap-2"
            style={DormlyShadow.listItem}
        >
            <View className="flex-row items-start gap-2">
                <Ionicons
                    name={icon}
                    size={22}
                    color="#2563EB"
                    accessible={false}
                />
                <View className="flex-1 gap-1">
                    <View className="flex-row flex-wrap items-center justify-between gap-2">
                        <Text className="text-slate-800 text-base font-bold shrink">
                            {name}
                        </Text>
                        <CardStatus label={status} />
                    </View>
                    <Text className="text-slate-500 text-xs">{location}</Text>
                    <Text className="text-slate-600 text-xs font-medium">
                        {type}
                    </Text>
                </View>
            </View>
            <View className="flex-row gap-2">
                {onEdit ? (
                    <LocationAction
                        label="Edit"
                        primary
                        icon="create-outline"
                        onPress={onEdit}
                        accessibilityLabel={`Edit location ${name}`}
                    />
                ) : null}
                <LocationAction
                    label="Details"
                    icon="arrow-forward-outline"
                    onPress={onDetails}
                    accessibilityLabel={`View details for ${name}`}
                />
            </View>
        </View>
    );
}
