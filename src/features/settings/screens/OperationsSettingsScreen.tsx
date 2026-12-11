import { residentKeys } from '@/features/residents/residents.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { settingsKeys } from '@/features/settings/settings.keys';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { userKeys } from '@/features/users/users.keys';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';

import { getStaffProfile, updateStaffProfile } from '@/features/settings/staff-profile.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import { ManagerHeader } from '@/components/manager-dashboard';
import {
    DormlyColors as colors,
    DormlyInput,
    DormlyTypography as type,
} from '@/theme/theme';
import type { AdminUser } from '@/features/users/admin-user.types';
import { profileBirthDate } from '@/features/residents/resident-profile.utils';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    type TextInputProps,
} from 'react-native';
import { toast } from 'sonner-native';

const groupTitle = { ...type.supporting, fontWeight: '600' } as const;
const profileName = {
    ...type.body,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
} as const;
const caption = { ...type.caption, fontSize: 12, lineHeight: 16 };
const buttonStyle = {
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 12,
};

interface ProfileDraft {
    name: string;
    phone: string;
    birthDate: string;
}

function draftFromProfile(profile: AdminUser): ProfileDraft {
    return {
        name: profile.fullName || '',
        phone: profile.phoneNumber || '',
        birthDate: profile.dateOfBirth?.slice(0, 10) || '',
    };
}

export default function ManagerSettingScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { session, signOut, updateProfileName, hasRole } = useAuth();
    const userId = session?.userId;
    const [draft, setDraft] = useState<ProfileDraft | null>(null);
    const profile = useQuery({
        queryKey: settingsKeys.staffProfile(userId),
        queryFn: () => getStaffProfile(userId!),
        enabled: Boolean(userId),
    });
    const save = useMutation({
        mutationFn: (input: {
            fullName: string;
            phoneNumber?: string;
            dateOfBirth?: string;
        }) => updateStaffProfile(userId!, input),
        onSuccess: (updated) => {
            queryClient.setQueryData(settingsKeys.staffProfile(userId), updated);
            setDraft(null);
            void updateProfileName(updated.fullName).catch(() =>
                toast.error(
                    'Profile saved, but the session name could not refresh'
                )
            );
            void Promise.all(
                [
                    userKeys.adminRegistryRoot,
                    residentKeys.directoryRoot,
                    roomKeys.managementRoot,
                    ticketKeys.managerLists,
                    ticketKeys.adminLists,
                ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
            );
            toast.success('Profile updated');
        },
        onError: () => toast.error('Could not update profile'),
    });
    const current = profile.data;
    const editing = draft !== null;
    const name = current?.fullName || session?.fullName || session?.email || '';
    const roleNames = current?.roles ?? session?.roles ?? [];
    const role = roleNames.some(
        (item) => item.replace(/^ROLE_/i, '').toUpperCase() === 'ADMIN'
    )
        ? 'Administrator'
        : 'Staff';

    const saveProfile = () => {
        if (!draft || !current || !userId) return;
        const fullName = draft.name.trim();
        const phoneNumber = draft.phone.trim();
        const birthDate = draft.birthDate.trim();
        if (!fullName || fullName.length > 255) {
            toast.error('Enter a name of up to 255 characters');
            return;
        }
        if (current.phoneNumber && !phoneNumber) {
            toast.error('This API cannot clear an existing phone number');
            return;
        }
        if (
            phoneNumber &&
            (!/^\+?[0-9]{10,15}$/.test(phoneNumber) || phoneNumber.length > 15)
        ) {
            toast.error('Enter a phone number with 10–15 digits');
            return;
        }
        if (current.dateOfBirth && !birthDate) {
            toast.error('This API cannot clear an existing birth date');
            return;
        }
        const dateOfBirth = birthDate ? profileBirthDate(birthDate) : null;
        if (birthDate && !dateOfBirth) {
            toast.error('Enter a valid past birth date (YYYY-MM-DD)');
            return;
        }
        save.mutate({
            fullName,
            ...(phoneNumber ? { phoneNumber } : {}),
            ...(dateOfBirth ? { dateOfBirth } : {}),
        });
    };

    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <StatusBar barStyle="light-content" />
                <HeaderChrome>
                    <ManagerHeader
                        title="Settings"
                        subtitle="Manage account and review activity"
                    />
                </HeaderChrome>
                <HeaderScrollView
                    keyboardAware
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={profile.isRefetching}
                            onRefresh={() => void profile.refetch()}
                            tintColor="#2563EB"
                        />
                    }
                >
                    <View className="mt-2 px-4 pb-8 gap-4">
                        <View className="bg-white rounded-3xl p-4 border border-gray-100 shadow-dormly-card">
                            <SettingTitle
                                title="My Profile"
                                icon="person-outline"
                                color="#2563EB"
                                actionLabel={
                                    current
                                        ? editing
                                            ? 'Cancel'
                                            : 'Edit'
                                        : undefined
                                }
                                actionDisabled={save.isPending}
                                onAction={() => {
                                    if (!current || save.isPending) return;
                                    setDraft(
                                        editing
                                            ? null
                                            : draftFromProfile(current)
                                    );
                                }}
                            />
                            {profile.isLoading ? (
                                <ActivityIndicator color="#2563EB" />
                            ) : null}
                            {profile.isError ? (
                                <ActionButton
                                    size="standard"
                                    label="Could not load your profile. Retry"
                                    variant="outline"
                                    onPress={() => void profile.refetch()}
                                    textStyle={[
                                        type.status,
                                        { color: colors.action.destructive },
                                    ]}
                                    style={[
                                        buttonStyle,
                                        { borderColor: colors.status.onDanger },
                                    ]}
                                />
                            ) : null}
                            {current ? (
                                <>
                                    <View className="flex-row items-center mb-4">
                                        <View className="w-16 h-16 rounded-full bg-blue-50 items-center justify-center">
                                            <Text
                                                className="text-[#2563EB]"
                                                style={profileName}
                                            >
                                                {name
                                                    .split(' ')
                                                    .filter(Boolean)
                                                    .slice(-2)
                                                    .map((part) => part[0])
                                                    .join('')
                                                    .toUpperCase()}
                                            </Text>
                                        </View>
                                        <View className="ml-3 flex-1">
                                            <Text
                                                className="text-[#1E293B]"
                                                style={profileName}
                                            >
                                                {name}
                                            </Text>
                                            <Text
                                                className="mt-1 text-[#64748B]"
                                                style={caption}
                                            >
                                                {role}
                                            </Text>
                                        </View>
                                    </View>
                                    <View className="gap-3">
                                        <ProfileField
                                            label="Full name"
                                            value={
                                                draft?.name ?? current.fullName
                                            }
                                            editable={
                                                editing && !save.isPending
                                            }
                                            onChangeText={(value) =>
                                                setDraft((previous) =>
                                                    previous
                                                        ? {
                                                              ...previous,
                                                              name: value,
                                                          }
                                                        : previous
                                                )
                                            }
                                        />
                                        <ProfileField
                                            label="Email"
                                            value={current.email}
                                            editable={false}
                                        />
                                        <ProfileField
                                            label="Phone"
                                            value={
                                                draft?.phone ??
                                                current.phoneNumber ??
                                                ''
                                            }
                                            editable={
                                                editing && !save.isPending
                                            }
                                            keyboardType="phone-pad"
                                            onChangeText={(value) =>
                                                setDraft((previous) =>
                                                    previous
                                                        ? {
                                                              ...previous,
                                                              phone: value,
                                                          }
                                                        : previous
                                                )
                                            }
                                        />
                                        <ProfileField
                                            label="Birth date (YYYY-MM-DD)"
                                            value={
                                                draft?.birthDate ??
                                                current.dateOfBirth?.slice(
                                                    0,
                                                    10
                                                ) ??
                                                ''
                                            }
                                            editable={
                                                editing && !save.isPending
                                            }
                                            placeholder="YYYY-MM-DD"
                                            onChangeText={(value) =>
                                                setDraft((previous) =>
                                                    previous
                                                        ? {
                                                              ...previous,
                                                              birthDate: value,
                                                          }
                                                        : previous
                                                )
                                            }
                                        />
                                    </View>
                                    {editing ? (
                                        <ActionButton
                                            size="form"
                                            label={
                                                save.isPending
                                                    ? 'Saving...'
                                                    : 'Save profile'
                                            }
                                            busy={save.isPending}
                                            onPress={saveProfile}
                                            textStyle={type.status}
                                            style={[
                                                buttonStyle,
                                                {
                                                    marginTop: 12,
                                                    borderWidth: 1,
                                                    borderColor: save.isPending
                                                        ? colors.action.disabled
                                                        : colors.action.primaryPressed,
                                                },
                                            ]}
                                        />
                                    ) : null}
                                </>
                            ) : null}
                        </View>

                        <View className="bg-white rounded-3xl p-4 border border-gray-100 shadow-dormly-card">
                            <SettingTitle
                                title="System Settings"
                                icon="options-outline"
                                color="#7C3AED"
                            />
                            <View>
                                {hasRole('ADMIN') ? (
                                    <SettingsLink
                                        showDivider
                                        title="System administration"
                                        subtitle="Roles, permissions and system configuration"
                                        icon="shield-checkmark-outline"
                                        color="#7C3AED"
                                        onPress={() =>
                                            router.push(
                                                '/admin/system'
                                            )
                                        }
                                    />
                                ) : null}
                                <SettingsLink
                                    showDivider={hasRole('ADMIN')}
                                    title="Change password"
                                    subtitle="Update your account password"
                                    icon="lock-closed-outline"
                                    color="#2563EB"
                                    onPress={() =>
                                        router.push(
                                            '/operations/settings/change-password'
                                        )
                                    }
                                />
                                {hasRole('ADMIN') ? (
                                    <SettingsLink
                                        title="Activity Log"
                                        subtitle="Review staff, student, and system activity"
                                        icon="time-outline"
                                        color="#0F766E"
                                        onPress={() =>
                                            router.push(
                                                '/admin/activity-log'
                                            )
                                        }
                                    />
                                ) : null}
                            </View>
                        </View>

                        <ActionButton
                            size="form"
                            label="Log out"
                            variant="outline"
                            textStyle={{ color: colors.status.onDanger }}
                            style={({ pressed }) => ({
                                backgroundColor: pressed
                                    ? colors.status.danger
                                    : '#FFF5F5',
                                borderColor: colors.status.danger,
                            })}
                            onPress={() => {
                                void signOut();
                            }}
                            icon={() => (
                                <Ionicons
                                    name="log-out-outline"
                                    size={18}
                                    color={colors.status.onDanger}
                                />
                            )}
                        />
                    </View>
                </HeaderScrollView>
            </View>
        </ScrollHeaderScope>
    );
}

function SettingsLink({
    title,
    subtitle,
    icon,
    color,
    onPress,
    showDivider = false,
}: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    onPress: () => void;
    showDivider?: boolean;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={onPress}
            className={`flex-row items-center gap-3 ${showDivider ? 'border-b border-gray-100' : ''}`}
            style={[buttonStyle, { paddingVertical: 12 }]}
        >
            <View
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${color}18` }}
            >
                <Ionicons
                    name={icon}
                    size={18}
                    color={color}
                    accessible={false}
                />
            </View>
            <View className="min-w-0 flex-1">
                <Text className="text-[#1E293B]" style={type.status}>
                    {title}
                </Text>
                <Text className="mt-1 text-[#64748B]" style={caption}>
                    {subtitle}
                </Text>
            </View>
            <Ionicons
                name="chevron-forward"
                size={18}
                color="#94A3B8"
                accessible={false}
            />
        </TouchableOpacity>
    );
}

function SettingTitle({
    title,
    icon,
    color,
    actionLabel,
    actionDisabled,
    onAction,
}: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    actionLabel?: string;
    actionDisabled?: boolean;
    onAction?: () => void;
}) {
    return (
        <View className="mb-3 flex-row items-center gap-2">
            <View
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${color}18` }}
            >
                <Ionicons
                    name={icon}
                    size={18}
                    color={color}
                    accessible={false}
                />
            </View>
            <Text
                accessibilityRole="header"
                className="min-w-0 flex-1 text-[#1E293B]"
                style={groupTitle}
            >
                {title}
            </Text>
            {actionLabel && onAction && (
                <ActionButton
                    size="compact"
                    label={actionLabel}
                    variant="outline"
                    disabled={actionDisabled}
                    onPress={onAction}
                    icon={
                        actionLabel === 'Edit'
                            ? (color) => (
                                  <FontAwesome5
                                      name="pen"
                                      size={12}
                                      color={color}
                                  />
                              )
                            : undefined
                    }
                />
            )}
        </View>
    );
}

const profileFieldIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    'Full name': 'person-outline',
    Email: 'mail-outline',
    Phone: 'call-outline',
    'Birth date (YYYY-MM-DD)': 'calendar-outline',
};

function ProfileField({ label, editable, ...props }: TextInputProps & { label: string }) {
    const [focused, setFocused] = useState(false);
    return (
        <View className="gap-2">
            <Text style={[type.status, { color: colors.text.primary }]}>
                {label}
            </Text>
            <View
                className="flex-row items-center dormly-input-icon-row"
                style={{
                    ...DormlyInput.frame,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: focused && editable !== false
                        ? colors.focus.ring
                        : colors.border.decorative,
                    backgroundColor: editable === false
                        ? colors.surface.subtle
                        : colors.surface.default,
                }}
            >
                <Ionicons
                    name={profileFieldIcons[label]}
                    color={colors.text.muted}
                    size={DormlyInput.iconSize}
                    accessible={false}
                />
                <TextInput
                    {...props}
                    accessibilityLabel={label}
                    editable={editable}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    underlineColorAndroid="transparent"
                    placeholderTextColor="#94A3B8"
                    className="dormly-input-text min-w-0 flex-1 text-[#1E293B]"
                />
            </View>
        </View>
    );
}
