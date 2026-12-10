import HeaderChrome from '@/components/HeaderChrome';
import { HeaderLayout } from '@/components/HeaderMotion';
import { ScrollHeaderScope } from '@/components/ScrollHeaderScope';
import { HeaderScrollView } from '@/components/HeaderScrollView';
import ActionButton from '@/components/ActionButton';
import AsyncState from '@/components/AsyncState';
import FormField from '@/components/FormField';
import FormSheet from '@/components/FormSheet';
import ListRefreshButton from '@/components/manager-management/ListRefreshButton';
import { ManagementListTabs } from '@/components/manager-management/ManagementListControls';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { axiosClient } from '@/api/axiosClient';
import { useAuth } from '@/auth/AuthContext';
import { ManagerHeader } from '@/components/manager-dashboard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

type Kind = 'roles' | 'permissions';
interface Row {
    id: string;
    [key: string]: unknown;
}
type Payload = Record<string, string | number | boolean | string[]>;
const kinds: Kind[] = ['roles', 'permissions'];
const titleText = { ...type.supporting, fontWeight: '600' } as const;
const captionText = { ...type.caption, fontSize: 12, lineHeight: 16 };
const controlStyle = {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 6,
};
const sectionLabels: Record<Kind, string> = {
    roles: 'Roles',
    permissions: 'Permissions',
};
const choiceLabels: Record<string, string> = {
    action: 'Action',
    roleIds: 'Linked roles',
    permissionIds: 'Permissions',
};
const strings = (value: unknown): string[] =>
    Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : [];
const normalized = (value: unknown) =>
    String(value)
        .replace(/^ROLE_/i, '')
        .toUpperCase();
export default function SystemAdministration() {
    const { hasRole } = useAuth();
    const router = useRouter();
    const cache = useQueryClient();
    const [kind, setKind] = useState<Kind>('roles');
    const [editor, setEditor] = useState<{
        row: Row | null;
        value: Payload;
    } | null>(null);
    const [deleting, setDeleting] = useState<Row | null>(null);
    const [busy, setBusy] = useState(false);
    const data = useQuery({
        queryKey: ['system-administration'],
        enabled: hasRole('ADMIN'),
        queryFn: async () => {
            const responses = await Promise.all(
                kinds.map(async (resource) => {
                    const response = await axiosClient.get<{ result: Row[] }>(
                        '/api/' + resource
                    );
                    return [resource, response.data.result] as const;
                })
            );
            return Object.fromEntries(responses) as Record<Kind, Row[]>;
        },
    });
    const roles = (data.data?.roles ?? []).filter((row) =>
        ['USER', 'STAFF', 'ADMIN'].includes(normalized(row.name))
    );
    const rows = kind === 'roles' ? roles : (data.data?.[kind] ?? []);
    const label = (row: Row) =>
        String(
            row.fullName ||
                row.name ||
                row.code ||
                row.resource ||
                row.email ||
                row.id
        );
    const openEditor = (row: Row | null) => {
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
                ['system-administration'],
                ['admin-users'],
                ['manager-resident-users'],
                ['room-management'],
                ['admin-dashboard'],
                ['inactive-resident-accounts'],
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
                await axiosClient.put(
                    '/api/' + kind + '/' + editor.row.id,
                    payload
                );
            else await axiosClient.post('/api/' + kind, payload);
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
            await axiosClient.delete('/api/' + kind + '/' + deleting.id);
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
        <View key={key} className="gap-2">
            <Text style={titleText}>{choiceLabels[key]}</Text>
            <View className="flex-row flex-wrap gap-2">
                {options.map((option) => {
                    const selected = multiple
                        ? strings(editor?.value[key]).includes(option.id)
                        : editor?.value[key] === option.id;
                    return (
                        <TouchableOpacity
                            key={option.id}
                            accessibilityRole={multiple ? 'checkbox' : 'radio'}
                            accessibilityState={{
                                checked: selected,
                                disabled: busy,
                            }}
                            disabled={busy}
                            onPress={() =>
                                change(
                                    key,
                                    multiple
                                        ? selected
                                            ? strings(
                                                  editor?.value[key]
                                              ).filter((id) => id !== option.id)
                                            : [
                                                  ...strings(
                                                      editor?.value[key]
                                                  ),
                                                  option.id,
                                              ]
                                        : option.id
                                )
                            }
                            className={
                                selected
                                    ? 'min-h-12 justify-center rounded-xl border border-blue-300 bg-blue-50 px-3 py-1.5'
                                    : 'min-h-12 justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5'
                            }
                        >
                            <Text
                                style={[
                                    type.status,
                                    {
                                        color: selected
                                            ? colors.action.onSecondary
                                            : colors.text.secondary,
                                    },
                                ]}
                            >
                                {option.name}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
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
                            paddingHorizontal: 16,
                            paddingTop: 8,
                            paddingBottom: 8,
                            backgroundColor: '#F4FAFD',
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
                            size="form"
                            label="Create permission"
                            icon={(color) => (
                                <Ionicons
                                    name="add-outline"
                                    size={18}
                                    color={color}
                                />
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
                                            variant="outline"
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
                                            variant="outline"
                                            label="Edit"
                                            accessibilityLabel={`Edit ${label(row)}`}
                                            onPress={() => openEditor(row)}
                                            style={controlStyle}
                                            textStyle={type.status}
                                        />
                                        <ActionButton
                                            size="compact"
                                            variant="outline"
                                            label="Delete"
                                            accessibilityLabel={`Delete ${label(row)}`}
                                            onPress={() => setDeleting(row)}
                                            style={controlStyle}
                                            textStyle={[
                                                type.status,
                                                {
                                                    color: colors.action
                                                        .destructive,
                                                },
                                            ]}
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
                                    variant="outline"
                                    disabled={busy}
                                    onPress={() => setEditor(null)}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                                <ActionButton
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
                                    variant="outline"
                                    disabled={busy}
                                    onPress={() => setDeleting(null)}
                                    style={[controlStyle, { flex: 1 }]}
                                    textStyle={type.status}
                                />
                                <ActionButton
                                    size="form"
                                    label="Confirm delete"
                                    variant="destructive"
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
