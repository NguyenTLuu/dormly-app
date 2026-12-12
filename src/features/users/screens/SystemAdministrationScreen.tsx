import { dashboardKeys } from '@/features/dashboard/dashboard.keys';
import { residentKeys } from '@/features/residents/residents.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { userKeys } from '@/features/users/users.keys';
import { queryScope } from '@/providers/queryScope';
import HeaderChrome from '@/components/layout/header/HeaderChrome';
import { HeaderLayout } from '@/components/layout/header/HeaderMotion';
import { ScrollHeaderScope } from '@/components/layout/header/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/layout/header/HeaderScrollView';
import ActionButton from '@/components/ui/ActionButton';
import AsyncState from '@/components/feedback/AsyncState';
import FormField from '@/components/forms/FormField';
import FormSheet from '@/components/forms/FormSheet';
import ListRefreshButton from '@/components/layout/header/ListRefreshButton';
import { ManagementListTabs } from '@/components/forms/ManagementListControls';
import {
    DormlyLayout,
    DormlySpacing,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import {
    createSystemRecord,
    deleteSystemRecord,
    getSystemAdministration,
    updateSystemRecord,
    type SystemAdministrationRecord,
    type SystemResourceKind,
} from '@/features/users/system-administration.api';
import { useAuth } from '@/providers/AuthProvider';
import ManagerHeader from '@/components/layout/header/ManagerHeader';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { toast } from 'sonner-native';
import { SystemAdministrationChoices, strings, type Payload } from '@/features/users/components/SystemAdministrationChoices';

const titleText = { ...type.supporting, fontWeight: '600' } as const;
const captionText = { ...type.caption, fontSize: 12, lineHeight: 16 };
const controlStyle = {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 6,
};
const sectionLabels: Record<SystemResourceKind, string> = {
    roles: 'Roles',
    permissions: 'Permissions',
};
const normalized = (value: unknown) =>
    String(value)
        .replace(/^ROLE_/i, '')
        .toUpperCase();
export default function SystemAdministration() {
    const { session, hasRole } = useAuth();
    const scope = queryScope(session);
    const router = useRouter();
    const cache = useQueryClient();
    const [kind, setKind] = useState<SystemResourceKind>('roles');
    const [editor, setEditor] = useState<{
        row: SystemAdministrationRecord | null;
        value: Payload;
    } | null>(null);
    const [deleting, setDeleting] = useState<SystemAdministrationRecord | null>(null);
    const [busy, setBusy] = useState(false);
    const data = useQuery({
        queryKey: userKeys.systemAdministration(scope),
        enabled: hasRole('ADMIN'),
        queryFn: getSystemAdministration,
    });
    const roles = (data.data?.roles ?? []).filter((row) =>
        ['USER', 'STAFF', 'ADMIN'].includes(normalized(row.name))
    );
    const rows = kind === 'roles' ? roles : (data.data?.[kind] ?? []);
    const label = (row: SystemAdministrationRecord) =>
        String(
            row.fullName ||
                row.name ||
                row.code ||
                row.resource ||
                row.email ||
                row.id
        );
    const openEditor = (row: SystemAdministrationRecord | null) => {
        if (!hasRole('ADMIN')) return;
        const value: Payload = {};
        if (kind === 'roles') {
            value.name = String(row?.name || '');
            value.permissionIds = (data.data?.permissions ?? [])
                .filter((item) =>
                    strings(row?.permissions).includes(String(item.code))
                )
                .map((item) => item.id);
        } else if (kind === 'permissions') {
            value.resource = String(row?.resource || '');
            value.action = String(row?.action || 'READ');
            value.roleIds = (data.data?.roles ?? [])
                .filter((item) =>
                    strings(row?.roles).includes(String(item.name))
                )
                .map((item) => item.id);
        }
        setEditor({ row, value });
    };
    const invalidate = async () => {
        await Promise.all(
            [
                userKeys.systemAdministrationRoot,
                userKeys.adminRegistryRoot,
                residentKeys.directoryRoot,
                roomKeys.managementRoot,
                dashboardKeys.adminRoot,
                userKeys.activationsRoot,
            ].map((queryKey) => cache.invalidateQueries({ queryKey }))
        );
    };
    const save = async () => {
        if (!editor || !hasRole('ADMIN')) return;
        const payload: Record<string, unknown> = { ...editor.value };
        for (const key of ['name', 'resource'])
            if (typeof payload[key] === 'string')
                payload[key] = String(payload[key]).trim();
        if (
            !String(
                payload[kind === 'permissions' ? 'resource' : 'name'] || ''
            ).trim()
        )
            return toast.error('Complete required fields');
        setBusy(true);
        try {
            if (editor.row)
                await updateSystemRecord(kind, editor.row.id, payload);
            else await createSystemRecord(kind, payload);
            setEditor(null);
            await invalidate();
            toast.success('Configuration saved');
        } catch {
            toast.error('Could not save. Check duplicates and linked records.');
        } finally {
            setBusy(false);
        }
    };
    const remove = async () => {
        if (!deleting || !hasRole('ADMIN')) return;
        setBusy(true);
        try {
            await deleteSystemRecord(kind, deleting.id);
            setDeleting(null);
            await invalidate();
            toast.success('Deleted');
        } catch {
            toast.error('Could not delete. The record may still be in use.');
        } finally {
            setBusy(false);
        }
    };
    const change = (key: string, value: Payload[string]) =>
        setEditor((previous) =>
            previous
                ? { ...previous, value: { ...previous.value, [key]: value } }
                : previous
        );
    const choices = (
        key: string,
        options: { id: string; name: string }[],
        multiple = true
    ) => (
        <SystemAdministrationChoices
            field={key}
            options={options}
            multiple={multiple}
            value={editor?.value[key]}
            busy={busy}
            change={change}
        />
    );
    if (!hasRole('ADMIN'))
        return <Text className="p-6">Admin access required.</Text>;
    return (
        <ScrollHeaderScope>
            <View className="flex-1 bg-[#F4FAFD]">
                <HeaderChrome>
                    <ManagerHeader
                        title="System administration"
                        subtitle="Roles and permissions"
                        onBack={() => router.back()}
                    />
                    <HeaderLayout
                        style={{
                            paddingHorizontal: DormlyLayout.screen,
                            paddingTop: DormlySpacing[8],
                            paddingBottom: DormlySpacing[8],
                            backgroundColor: colors.background.screen,
                        }}
                    >
                        <ManagementListTabs
                            value={kind}
                            onChange={setKind}
                            accessibilityLabel="System administration sections"
                            options={[
                                {
                                    value: 'roles',
                                    label: 'Roles',
                                    icon: 'people-outline',
                                },
                                {
                                    value: 'permissions',
                                    label: 'Permissions',
                                    icon: 'key-outline',
                                },
                            ]}
                        />
                    </HeaderLayout>
                </HeaderChrome>
                <HeaderScrollView
                    className="px-4"
                    contentContainerStyle={{ paddingBottom: 40, gap: 12 }}
                >
                    <View className="flex-row items-center gap-2">
                        <View className="min-w-0 flex-1 gap-1">
                            <Text accessibilityRole="header" style={titleText}>
                                {sectionLabels[kind]}
                            </Text>
                            <Text
                                style={[
                                    captionText,
                                    { color: colors.text.secondary },
                                ]}
                            >
                                {kind === 'roles'
                                    ? 'Manage access for existing roles.'
                                    : 'Manage resource and action permissions.'}
                            </Text>
                        </View>
                        <ListRefreshButton
                            busy={data.isFetching}
                            onPress={() => void data.refetch()}
                        />
                    </View>
                    {data.isPending ? (
                        <AsyncState
                            kind="loading"
                            title="Loading configuration"
                        />
                    ) : null}
                    {data.isError ? (
                        <AsyncState
                            kind={data.data ? 'refresh-error' : 'error'}
                            title="Could not load configuration"
                            action={{
                                label: 'Retry',
                                onPress: () => void data.refetch(),
                            }}
                        />
                    ) : null}
                    {data.data && kind === 'permissions' ? (
                        <ActionButton
                            colorStyle="primary"
                            colorFamily="blue"
                            size="form"
                            label="Create permission"
                            icon={(color) => (
                                <Ionicons name="add-outline" size={18} color={color} />
                            )}
                            onPress={() => openEditor(null)}
                            textStyle={type.status}
                            style={controlStyle}
                        />
                    ) : null}
                    {data.data && !data.isError && !rows.length ? (
                        <AsyncState
                            kind="empty"
                            title={
                                kind === 'roles'
                                    ? 'No roles found'
                                    : 'No permissions found'
                            }
                        />
                    ) : null}
                    {rows.map((row) => {
                        const detail =
                            kind === 'roles'
                                ? `${strings(row.permissions).length} permissions`
                                : String(row.code || row.action || '');
                        return (
                            <View
                                key={row.id}
                                className="gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-dormly-card"
                            >
                                <View className="flex-row items-center gap-2">
                                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
                                        <Ionicons
                                            name={
                                                kind === 'roles'
                                                    ? 'shield-checkmark-outline'
                                                    : 'key-outline'
                                            }
                                            size={18}
                                            color={colors.action.onSecondary}
                                            accessible={false}
                                        />
                                    </View>
                                    <View className="min-w-0 flex-1 gap-1">
                                        <Text
                                            style={[
                                                titleText,
                                                { color: colors.text.primary },
                                            ]}
                                        >
                                            {label(row)}
                                        </Text>
                                        {detail ? (
                                            <Text
                                                style={[
                                                    captionText,
                                                    {
                                                        color: colors.text
                                                            .secondary,
                                                    },
                                                ]}
                                            >
                                                {detail}
                                            </Text>
                                        ) : null}
                                    </View>
                                    {kind === 'roles' ? (
                                        <ActionButton
                                            size="compact"
                                            colorStyle="outline"
                                            colorFamily="blue"
                                            label="Edit"
                                            accessibilityLabel={`Edit ${label(row)}`}
                                            onPress={() => openEditor(row)}
                                            style={[controlStyle, { alignSelf: 'center' }]}
                                            textStyle={type.status}
                                        />
                                    ) : null}
                                </View>
                                {kind === 'permissions' ? (
                                    <View className="flex-row flex-wrap justify-end gap-2 border-t border-slate-100 pt-2">
                                        <ActionButton
                                            size="compact"
                                            colorStyle="outline"
                                            colorFamily="blue"
                                            label="Edit"
                                            accessibilityLabel={`Edit ${label(row)}`}
                                            onPress={() => openEditor(row)}
                                            style={controlStyle}
                                            textStyle={type.status}
                                        />
                                        <ActionButton
                                            size="compact"
                                            colorStyle="saturated"
                                            colorFamily="red"
                                            label="Delete"
                                            accessibilityLabel={`Delete ${label(row)}`}
                                            onPress={() => setDeleting(row)}
                                            style={controlStyle}
                                            textStyle={type.status}
                                        />
                                    </View>
                                ) : null}
                            </View>
                        );
                    })}
                </HeaderScrollView>
                {editor ? (
                    <FormSheet
                        title={
                            kind === 'roles'
                                ? 'Edit role'
                                : editor.row
                                  ? 'Edit permission'
                                  : 'Create permission'
                        }
                        titleStyle={{ fontSize: 16, lineHeight: 22 }}
                        busy={busy}
                        onClose={() => setEditor(null)}
                        footer={
                            <View className="flex-row flex-wrap gap-2">
                                <ActionButton
                                    size="form"
                                    label="Cancel"
                                    colorStyle="outline"
                                    colorFamily="slate"
                                    disabled={busy}
                                    onPress={() => setEditor(null)}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                                <ActionButton
                                    colorStyle="primary"
                                    colorFamily="blue"
                                    size="form"
                                    label="Save"
                                    busy={busy}
                                    onPress={() => void save()}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                            </View>
                        }
                    >
                        {kind === 'roles' ? (
                            <>
                                <FormField
                                    label="Role name"
                                    value={String(editor.value.name)}
                                    editable={false}
                                />
                                {choices(
                                    'permissionIds',
                                    (data.data?.permissions ?? []).map(
                                        (row) => ({
                                            id: row.id,
                                            name: String(row.code),
                                        })
                                    )
                                )}
                            </>
                        ) : (
                            <>
                                <FormField
                                    label="Resource"
                                    value={String(editor.value.resource)}
                                    editable={!busy}
                                    onChangeText={(text) =>
                                        change('resource', text)
                                    }
                                    autoCapitalize="sentences"
                                    focusAppearance="border"
                                />
                                {choices(
                                    'action',
                                    [
                                        'READ',
                                        'CREATE',
                                        'UPDATE',
                                        'DELETE',
                                        'VIEW',
                                    ].map((name) => ({ id: name, name })),
                                    false
                                )}
                                {choices(
                                    'roleIds',
                                    roles.map((row) => ({
                                        id: row.id,
                                        name: String(row.name),
                                    }))
                                )}
                            </>
                        )}
                    </FormSheet>
                ) : null}
                {deleting ? (
                    <FormSheet
                        title="Delete permission"
                        titleStyle={{ fontSize: 16, lineHeight: 22 }}
                        busy={busy}
                        onClose={() => setDeleting(null)}
                        footer={
                            <View className="flex-row flex-wrap gap-2">
                                <ActionButton
                                    size="form"
                                    label="Cancel"
                                    colorStyle="outline"
                                    colorFamily="slate"
                                    disabled={busy}
                                    onPress={() => setDeleting(null)}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                                <ActionButton
                                    size="form"
                                    label="Confirm delete"
                                    colorStyle="primary"
                                    colorFamily="red"
                                    busy={busy}
                                    onPress={() => void remove()}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                            </View>
                        }
                    >
                        <Text
                            style={[
                                type.navigation,
                                { color: colors.text.secondary },
                            ]}
                        >
                            Delete {label(deleting)}? This can affect linked
                            records.
                        </Text>
                    </FormSheet>
                ) : null}
            </View>
        </ScrollHeaderScope>
    );
}
