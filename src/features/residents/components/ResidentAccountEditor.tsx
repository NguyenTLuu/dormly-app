import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { notificationKeys } from '@/features/notifications/notifications.keys';
import { residentKeys } from '@/features/residents/residents.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { userKeys } from '@/features/users/users.keys';
import { queryScope } from '@/providers/queryScope';
import {
    createResidentAccount,
    getResidentAccountRoles,
    updateResidentAccountRoles,
} from '@/features/residents/manager-resident.api';
import { useAuth } from '@/providers/AuthProvider';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import FormField from '@/components/forms/FormField';
import FormSheet from '@/components/forms/FormSheet';
import {
    DormlyColors as colors,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import type { ResidentUser } from '@/features/residents/manager-resident.types';
import {
    canManageResidentAccount,
    isManagedAccountRole,
    normalizedAccountRole,
    residentAccountInput,
    residentAccountRoleOptions,
    validateResidentAccountDraft,
    type ResidentAccountDraft,
    type ResidentAccountErrors,
} from '@/features/residents/resident-account-form.utils';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiErrorBody } from '@/services/api/apiError';
import { useRef, useState, type ComponentRef } from 'react';
import {
    Keyboard,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { toast } from 'sonner-native';

// Match change-password inputs: text-sm, line-height20, py-3.5 and text-xs labels.
const accountInputStyle = {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 48,
    paddingVertical: 14,
};
const accountLabelStyle = { fontSize: 12, lineHeight: 16 };

export default function ResidentAccountEditor({
    user,
    onClose,
}: {
    user?: ResidentUser;
    onClose: () => void;
}) {
    const { hasRole, session } = useAuth();
    const scope = queryScope(session);
    const cache = useQueryClient();
    const canManage = canManageResidentAccount(
        hasRole('ADMIN'),
        session?.userId,
        user?.id
    );
    const [draft, setDraft] = useState<ResidentAccountDraft>({
        fullName: '',
        email: '',
        password: '',
        phoneNumber: '',
    });
    const [selected, setSelected] = useState<string[]>(() =>
        (user?.roles ?? [])
            .filter(isManagedAccountRole)
            .map(normalizedAccountRole)
    );
    const [errors, setErrors] = useState<ResidentAccountErrors>({});
    const [submitError, setSubmitError] = useState('');
    const [passwordVisible, setPasswordVisible] = useState(false);
    const submitting = useRef(false);
    const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
    const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
    const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
    const roles = useQuery({
        queryKey: residentKeys.accountRoles(scope),
        queryFn: getResidentAccountRoles,
        enabled: canManage,
    });
    const options = residentAccountRoleOptions(roles.data ?? []);
    const retainedRoles = (user?.roles ?? []).filter(
        (role) => !isManagedAccountRole(role)
    );
    const mutation = useMutation({
        mutationFn: async (roleNames: string[]) => {
            if (
                !canManageResidentAccount(
                    hasRole('ADMIN'),
                    session?.userId,
                    user?.id
                )
            )
                throw new Error('Admin access required.');
            return user
                ? updateResidentAccountRoles(user.id, [
                      ...roleNames,
                      ...retainedRoles,
                  ])
                : createResidentAccount(residentAccountInput(draft, roleNames));
        },
        onSuccess: async (saved) => {
            // A completed write must not be retried because refreshing a list failed.
            await Promise.allSettled(
                [
                    residentKeys.directoryRoot,
                    residentKeys.documentsRoot,
                    userKeys.adminRegistryRoot,
                    notificationKeys.recipientResidentsRoot,
                    dashboardKeys.adminRoot,
                    userKeys.activationsRoot,
                    roomKeys.managementRoot,
                    residentKeys.profileResource(saved.id),
                ].map((queryKey) => cache.invalidateQueries({ queryKey }))
            );
            toast.success(
                user
                    ? 'Roles updated. The account may need to sign in again.'
                    : 'Account created inactive. Activate it from Residents when ready.'
            );
            onClose();
        },
        onError: (error) => {
            const serverMessage = apiErrorBody(error)?.message;
            const message =
                typeof serverMessage === 'string'
                    ? serverMessage
                    : 'Could not save the account. Check your connection and try again.';
            setSubmitError(message);
            toast.error(message);
        },
        onSettled: () => {
            submitting.current = false;
        },
    });
    const save = () => {
        if (submitting.current || mutation.isPending) return;
        if (
            !canManageResidentAccount(
                hasRole('ADMIN'),
                session?.userId,
                user?.id
            )
        )
            return;
        const nextErrors: ResidentAccountErrors = user
            ? {}
            : validateResidentAccountDraft(draft);
        const roleNames = options
            .filter((role) =>
                selected.includes(normalizedAccountRole(role.name))
            )
            .map((role) => role.name);
        if (!roleNames.length) nextErrors.roles = 'Choose at least one role.';
        if (roles.isLoading || roles.isError || !options.length) return;
        setErrors(nextErrors);
        setSubmitError('');
        if (Object.keys(nextErrors).length) return;
        submitting.current = true;
        mutation.mutate(roleNames);
    };
    const change = (key: keyof ResidentAccountDraft, value: string) => {
        setDraft((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
    };
    if (!canManage) return null;
    const close = () => {
        if (!submitting.current && !mutation.isPending) onClose();
    };
    return (
        <FormSheet
            title={user ? 'Edit account roles' : 'New account'}
            titleStyle={{
                color: colors.action.onSecondary,
                fontSize: 20,
                lineHeight: 28,
            }}
            headerStyle={{
                marginBottom: 0,
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border.decorative,
            }}
            contentContainerStyle={{ paddingTop: 16 }}
            busy={mutation.isPending}
            onClose={close}
        >
            {user ? (
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingVertical: 4,
                    }}
                >
                    <View
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            backgroundColor: colors.action.secondary,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name="person-outline"
                            size={20}
                            color={colors.action.onSecondary}
                            accessible={false}
                        />
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                        <Text
                            style={[
                                DormlyTypography.body,
                                {
                                    color: colors.text.primary,
                                    fontSize: 16,
                                    lineHeight: 22,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            {user.fullName || user.email}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                {
                                    color: colors.text.secondary,
                                    fontSize: 13,
                                    lineHeight: 18,
                                },
                            ]}
                        >
                            {user.email}
                        </Text>
                    </View>
                </View>
            ) : (
                <>
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.text.secondary },
                        ]}
                    >
                        New accounts start inactive. Activate the account from
                        Residents after creation.
                    </Text>
                    <FormField
                        style={accountInputStyle}
                        labelStyle={accountLabelStyle}
                        focusAppearance="border"
                        label="Full name"
                        requirement="required"
                        value={draft.fullName}
                        onChangeText={(v) => change('fullName', v)}
                        error={errors.fullName}
                        disabled={mutation.isPending}
                        autoCapitalize="words"
                        returnKeyType="next"
                        onSubmitEditing={() => emailRef.current?.focus()}
                    />
                    <FormField
                        style={accountInputStyle}
                        labelStyle={accountLabelStyle}
                        focusAppearance="border"
                        ref={emailRef}
                        label="Email"
                        requirement="required"
                        value={draft.email}
                        onChangeText={(v) => change('email', v)}
                        error={errors.email}
                        disabled={mutation.isPending}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                    <FormField
                        style={accountInputStyle}
                        labelStyle={accountLabelStyle}
                        focusAppearance="border"
                        ref={passwordRef}
                        label="Password"
                        requirement="required"
                        value={draft.password}
                        onChangeText={(v) => change('password', v)}
                        error={errors.password}
                        disabled={mutation.isPending}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        onSubmitEditing={() => phoneRef.current?.focus()}
                        passwordVisibility={{
                            visible: passwordVisible,
                            onToggle: () => setPasswordVisible((v) => !v),
                        }}
                    />
                    <FormField
                        style={accountInputStyle}
                        labelStyle={accountLabelStyle}
                        focusAppearance="border"
                        ref={phoneRef}
                        label="Phone number"
                        requirement="optional"
                        value={draft.phoneNumber}
                        onChangeText={(v) => change('phoneNumber', v)}
                        error={errors.phoneNumber}
                        disabled={mutation.isPending}
                        keyboardType="phone-pad"
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                    />
                </>
            )}
            <View style={{ gap: DormlySpacing[8] }}>
                <Text
                    style={[
                        DormlyTypography.fieldLabel,
                        { color: colors.text.primary },
                    ]}
                >
                    Roles (required)
                </Text>
                {user ? (
                    <Text
                        style={{
                            color: colors.text.secondary,
                            fontSize: 13,
                            lineHeight: 19,
                            marginBottom: 4,
                        }}
                    >
                        Select one or more roles. The account may need to sign
                        in again after changes.
                    </Text>
                ) : null}
                {roles.isLoading ? (
                    <AsyncState kind="loading" title="Loading roles..." />
                ) : roles.isError ? (
                    <AsyncState
                        kind="error"
                        title="Could not load roles"
                        action={{
                            label: 'Try again',
                            onPress: () => void roles.refetch(),
                        }}
                    />
                ) : !options.length ? (
                    <AsyncState
                        kind="unavailable"
                        title="No supported roles available"
                    />
                ) : (
                    <View
                        style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            gap: DormlySpacing[16],
                        }}
                    >
                        {options.map((role) => {
                            const name = normalizedAccountRole(role.name);
                            const checked = selected.includes(name);
                            return (
                                <TouchableOpacity
                                    key={role.id}
                                    activeOpacity={0.7}
                                    disabled={mutation.isPending}
                                    accessibilityRole="checkbox"
                                    accessibilityLabel={name}
                                    accessibilityState={{
                                        checked,
                                        disabled: mutation.isPending,
                                    }}
                                    onPress={() => {
                                        setSelected((current) =>
                                            current.includes(name)
                                                ? current.filter(
                                                      (r) => r !== name
                                                  )
                                                : [...current, name]
                                        );
                                        setErrors((current) => ({
                                            ...current,
                                            roles: undefined,
                                        }));
                                    }}
                                    style={{
                                        minHeight: 32,
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 6,
                                        paddingHorizontal: 4,
                                        paddingVertical: 6,
                                    }}
                                    hitSlop={8}
                                >
                                    <Ionicons
                                        name={
                                            checked
                                                ? 'checkbox'
                                                : 'square-outline'
                                        }
                                        size={14}
                                        color={colors.action.onSecondary}
                                        accessible={false}
                                    />
                                    <Text
                                        style={[
                                            DormlyTypography.fieldLabel,
                                            {
                                                color: checked
                                                    ? colors.action.onSecondary
                                                    : colors.text.secondary,
                                                fontSize: 13,
                                                lineHeight: 18,
                                            },
                                        ]}
                                    >
                                        {name}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
                {errors.roles ? (
                    <Text
                        accessibilityRole="alert"
                        style={[
                            DormlyTypography.supporting,
                            { color: colors.action.destructive },
                        ]}
                    >
                        {errors.roles}
                    </Text>
                ) : null}
                {retainedRoles.length ? (
                    <Text
                        style={[
                            DormlyTypography.caption,
                            { color: colors.text.secondary },
                        ]}
                    >
                        Other existing roles are retained:{' '}
                        {retainedRoles.join(', ')}
                    </Text>
                ) : null}
            </View>
            {submitError ? (
                <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.action.destructive },
                    ]}
                >
                    {submitError}
                </Text>
            ) : null}
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 12,
                    paddingTop: 4,
                }}
            >
                <ActionButton
                    size="form"
                    label="Cancel"
                    colorStyle="outline"
                    colorFamily="slate"
                    disabled={mutation.isPending}
                    onPress={close}
                    style={{
                        flexGrow: 1,
                        flexBasis: 0,
                        minWidth: 100,
                        minHeight: 44,
                        paddingVertical: 10,
                    }}
                    textStyle={{ fontSize: 14, lineHeight: 20 }}
                />
                <ActionButton
                    colorStyle="primary"
                    colorFamily="blue"
                    size="form"
                    label={user ? 'Save roles' : 'Create account'}
                    busy={mutation.isPending}
                    disabled={roles.isLoading || roles.isError || !options.length}
                    onPress={save}
                    style={{
                        flexGrow: 2,
                        flexBasis: 0,
                        minWidth: 160,
                        minHeight: 44,
                        paddingVertical: 10,
                    }}
                    textStyle={{ fontSize: 14, lineHeight: 20 }}
                />
            </View>
        </FormSheet>
    );
}
