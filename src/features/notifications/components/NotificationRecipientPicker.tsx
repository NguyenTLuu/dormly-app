import { notificationKeys } from '@/features/notifications/notifications.keys';
import { roomKeys } from '@/features/rooms/rooms.keys';
import { userKeys } from '@/features/users/users.keys';
import { queryScope } from '@/providers/queryScope';
import { useAuth } from '@/providers/AuthProvider';
import { getAdminUsers } from '@/features/users/admin-user.api';
import { getResidentUsers } from '@/features/residents/manager-resident.api';
import { getRoomManagementData } from '@/features/rooms/room-management.api';
import {
    activeAssignment,
    isResidentRole,
    nodeAncestors,
    nodePath,
    nodeTypeKind,
} from '@/features/rooms/room-management.utils';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import FormField from '@/components/forms/FormField';
import ActionButton from '@/components/ui/ActionButton';
import {
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import {
    AudienceChoices,
    AudienceOptions,
    RecipientPreview,
} from './NotificationAudienceViews';
import { ActivityIndicator, Text, View } from 'react-native';

const audiences = [
    { id: 'people', label: 'Specific people' },
    { id: 'room', label: 'Room' },
    { id: 'floor', label: 'Floor' },
    { id: 'building', label: 'Block' },
    { id: 'users', label: 'All users (USER)' },
    { id: 'team', label: 'All Admin / Staff' },
] as const;

type AudienceSelection =
    | { kind: 'people'; emails: string[] }
    | { kind: 'room' | 'floor' | 'building'; nodeId: string }
    | { kind: 'users' | 'team' };

export function useNotificationAudience() {
    const scope = queryScope(useAuth().session);
    const [selection, setSelection] = useState<AudienceSelection>({
        kind: 'people',
        emails: [],
    });
    const location = 'nodeId' in selection;
    const usesAccountRegistry =
        selection.kind === 'people' || selection.kind === 'team';
    const users = useQuery({
        queryKey: usesAccountRegistry ? userKeys.adminRegistry(scope) : notificationKeys.recipientResidents(scope),
        queryFn: usesAccountRegistry ? getAdminUsers : getResidentUsers,
        enabled: !location,
    });
    const rooms = useQuery({
        queryKey: roomKeys.management(scope),
        queryFn: getRoomManagementData,
        enabled: location,
    });
    const source = location ? rooms : users;
    const data = rooms.data;
    const locations =
        data && location
            ? data.nodes
                  .flatMap((node) => {
                      const type = data.nodeTypes.find(
                          (item) => item.id === node.nodeTypeId
                      );
                      return type &&
                          nodeTypeKind(type, data.nodeTypes) === selection.kind
                          ? [{ id: node.id, label: nodePath(node, data) }]
                          : [];
                  })
                  .sort((a, b) =>
                      a.label.localeCompare(b.label, undefined, {
                          numeric: true,
                      })
                  )
            : [];
    const accounts = location ? data?.users : users.data;
    const selectedLocation =
        location && locations.find((node) => node.id === selection.nodeId);
    const residentIds = new Set<string>();
    if (location && selectedLocation && data) {
        const roomIds = new Set(
            data.nodes
                .filter(
                    (node) =>
                        node.id === selection.nodeId ||
                        nodeAncestors(node, data.nodes).some(
                            (parent) => parent.id === selection.nodeId
                        )
                )
                .map((node) => node.id)
        );
        for (const assignment of data.assignments) {
            if (
                roomIds.has(assignment.roomNodeId) &&
                activeAssignment(assignment)
            ) {
                residentIds.add(assignment.userId);
            }
        }
    }
    const emails = new Map<string, string>();
    for (const account of accounts ?? []) {
        const email = account.email?.trim();
        if (!email) continue;
        const key = email.toLowerCase();
        const roles = account.roles ?? [];
        if (
            (selection.kind === 'people' && selection.emails.includes(key)) ||
            (selection.kind === 'users' && isResidentRole(roles)) ||
            (selection.kind === 'team' &&
                roles.some((role) =>
                    ['ADMIN', 'STAFF'].includes(
                        role.toUpperCase().replace(/^ROLE_/, '')
                    )
                )) ||
            residentIds.has(account.id)
        )
            emails.set(key, email);
    }

    return {
        selection,
        setSelection,
        locations,
        accounts: accounts ?? [],
        recipients: [...emails.values()].sort((a, b) => a.localeCompare(b)),
        label: selectedLocation
            ? selectedLocation.label
            : audiences.find((item) => item.id === selection.kind)?.label,
        ready: source.isSuccess && !source.isFetching,
        loading: source.isFetching,
        failed: source.isError,
        refresh: () => void source.refetch(),
    };
}

export default function NotificationRecipientPicker({
    audience,
    disabled,
}: {
    audience: ReturnType<typeof useNotificationAudience>;
    disabled: boolean;
}) {
    const { selection, setSelection, locations, accounts, recipients } =
        audience;
    const [search, setSearch] = useState('');
    const [showRecipients, setShowRecipients] = useState(false);
    const query = search.trim().toLowerCase();
    const suggestions = new Map<string, { label: string; detail?: string }>();
    if (selection.kind === 'people') {
        for (const account of accounts) {
            const label = account.email?.trim();
            const key = label?.toLowerCase();
            if (
                key &&
                !selection.emails.includes(key) &&
                (key.includes(query) ||
                    account.fullName?.toLowerCase().includes(query))
            ) {
                suggestions.set(key, { label, detail: account.fullName });
            }
        }
    } else if ('nodeId' in selection) {
        for (const option of locations) {
            if (option.label.toLowerCase().includes(query))
                suggestions.set(option.id, option);
        }
    }
    const options = [...suggestions.entries()].slice(0, 8);
    const isPicker = selection.kind === 'people' || 'nodeId' in selection;

    return (
        <View className="gap-dormly-12">
            <Text
                style={[
                    type.supporting,
                    { color: colors.text.primary, fontWeight: '600' },
                ]}
            >
                Audience
            </Text>
            <AudienceChoices
                options={audiences}
                value={selection.kind}
                disabled={disabled}
                onChange={(id) => {
                    if (selection.kind === id) return;
                    setSearch('');
                    setShowRecipients(false);
                    if (id === 'people') setSelection({ kind: id, emails: [] });
                    else if (id === 'users' || id === 'team')
                        setSelection({ kind: id });
                    else setSelection({ kind: id, nodeId: '' });
                }}
            />
            {isPicker ? (
                <FormField
                    label={
                        selection.kind === 'people'
                            ? 'Find people'
                            : selection.kind === 'room'
                              ? 'Choose a room'
                              : selection.kind === 'floor'
                                ? 'Choose a floor'
                                : 'Choose a block'
                    }
                    editable={!disabled}
                    value={search}
                    onChangeText={setSearch}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder={
                        selection.kind === 'people'
                            ? 'Search by login email or name'
                            : 'Search by location name'
                    }
                    focusAppearance="border"
                    style={[type.supporting, { minHeight: 48, padding: 12 }]}
                />
            ) : (
                <Text style={[type.caption, { color: colors.text.muted }]}>
                    {selection.kind === 'users'
                        ? 'Accounts with the User role.'
                        : 'Accounts with the Admin or Staff role.'}
                </Text>
            )}
            {audience.loading ? (
                <View className="flex-row items-center gap-dormly-8">
                    <ActivityIndicator color={colors.action.primary} />
                    <Text style={[type.caption, { color: colors.text.muted }]}>
                        Loading recipients…
                    </Text>
                </View>
            ) : null}
            {audience.failed ? (
                <ActionButton
                    size="standard"
                    label="Could not load recipients. Tap to retry."
                    colorStyle="outline"
                    colorFamily="blue"
                    onPress={audience.refresh}
                    disabled={disabled}
                    textStyle={type.supporting}
                />
            ) : null}
            {audience.ready &&
            isPicker &&
            (selection.kind !== 'people' || query.length > 0) ? (
                <View className="gap-dormly-8">
                    {options.length ? (
                        <AudienceOptions
                            options={options}
                            kind={selection.kind}
                            selectedId={
                                'nodeId' in selection
                                    ? selection.nodeId
                                    : undefined
                            }
                            disabled={disabled}
                            onSelect={(id) => {
                                if (selection.kind === 'people') {
                                    setSelection({
                                        ...selection,
                                        emails: [...selection.emails, id],
                                    });
                                    setSearch('');
                                } else if ('nodeId' in selection)
                                    setSelection({ ...selection, nodeId: id });
                            }}
                        />
                    ) : (
                        <Text
                            style={[type.caption, { color: colors.text.muted }]}
                        >
                            No matching options.
                        </Text>
                    )}
                    {suggestions.size > options.length ? (
                        <Text
                            style={[type.caption, { color: colors.text.muted }]}
                        >
                            Type to narrow the suggestions.
                        </Text>
                    ) : null}
                </View>
            ) : null}
            {audience.ready ? (
                <RecipientPreview
                    emails={recipients}
                    label={audience.label}
                    individual={selection.kind === 'people'}
                    expanded={showRecipients}
                    disabled={disabled}
                    onToggle={() => setShowRecipients(!showRecipients)}
                    onRemove={(email) => {
                        if (selection.kind === 'people')
                            setSelection({
                                ...selection,
                                emails: selection.emails.filter(
                                    (value) => value !== email.toLowerCase()
                                ),
                            });
                    }}
                />
            ) : null}
        </View>
    );
}
