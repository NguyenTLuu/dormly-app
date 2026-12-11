import ActionButton from '@/components/ui/ActionButton';
import FormField from '@/components/forms/FormField';
import FormSheet from '@/components/forms/FormSheet';
import { DormlyInput, DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import type { AdminUser } from '@/features/users/admin-user.types';
import type { TicketAction } from '@/features/tickets/ticket-workflow.types';
import { Ionicons } from '@expo/vector-icons';
import {
    useState,
    type ComponentProps,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];
const footerButton = {
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
};
const footerText = { ...DormlyTypography.caption, fontWeight: '600' } as const;
const subtitles: Partial<Record<TicketAction, string>> = {
    ASSIGN: 'Select staff or managers to handle this ticket.',
    START: 'Start working on this ticket. Add a note if needed.',
    REJECT: 'Explain why this ticket cannot be accepted.',
    UPDATE_PRIORITY: "Update the ticket's priority level.",
    UPDATE_DEADLINES:
        'Use local time. Leave a deadline empty to keep its current value.',
};

export default function TicketActionModal({
    action,
    title,
    icon,
    busy,
    pending,
    recovery,
    onRetry,
    onClose,
    onSubmit,
    selectedCount,
    error,
    children,
}: PropsWithChildren<{
    action: TicketAction;
    title: string;
    icon: IconName;
    busy: boolean;
    pending: boolean;
    recovery: ReactNode;
    onRetry: () => void;
    onClose: () => void;
    onSubmit: () => void;
    selectedCount: number;
    error?: string;
}>) {
    const destructive = action === 'REJECT' || action === 'ADMIN_CLOSE';
    const label =
        action === 'ASSIGN'
            ? selectedCount
                ? `Assign (${selectedCount})`
                : 'Clear assignments'
            : action === 'UPDATE_DEADLINES'
              ? 'Save deadlines'
              : action === 'UPDATE_PRIORITY'
                ? 'Save changes'
                : title;
    const stacked = action === 'START' || action === 'REJECT';
    const footer = recovery ? (
        <View className="gap-dormly-8">
            <ActionButton
                size="form"
                label="Cancel"
                variant="outline"
                disabled={pending}
                onPress={onClose}
                style={footerButton}
                textStyle={footerText}
            />
            <ActionButton
                size="standard"
                label="Retry previous submission"
                busy={pending}
                onPress={onRetry}
                style={{
                    ...footerButton,
                    borderColor: pending
                        ? colors.border.control
                        : colors.action.primaryPressed,
                }}
                textStyle={footerText}
            />
        </View>
    ) : (
        <View
            style={{
                flexDirection: stacked ? 'column-reverse' : 'row',
                gap: 8,
            }}
        >
            <ActionButton
                size="form"
                label="Cancel"
                variant="outline"
                disabled={busy}
                onPress={onClose}
                style={{
                    ...footerButton,
                    flex: stacked ? undefined : 1,
                }}
                textStyle={footerText}
            />
            <ActionButton
                size="form"
                label={label}
                variant={destructive ? 'destructive' : 'primary'}
                disabled={busy}
                busy={pending}
                onPress={onSubmit}
                style={{
                    ...footerButton,
                    flex: stacked ? undefined : 1.4,
                    borderColor: busy
                        ? colors.border.control
                        : destructive
                          ? colors.action.destructivePressed
                          : colors.action.primaryPressed,
                }}
                textStyle={footerText}
                icon={(color) => (
                    <Ionicons
                        name={
                            action === 'UPDATE_PRIORITY' ||
                            action === 'UPDATE_DEADLINES' ||
                            action === 'ASSIGN'
                                ? 'checkmark-outline'
                                : icon
                        }
                        size={20}
                        color={color}
                        accessible={false}
                    />
                )}
            />
        </View>
    );
    return (
        <FormSheet
            avoidKeyboard
            fixedHeight="72%"
            title={title}
            onClose={onClose}
            busy={pending}
            titleStyle={{ ...DormlyTypography.body, fontWeight: '700' }}
            headerStyle={{ marginBottom: 8 }}
            headerLeading={
                <View
                    style={{
                        width: 32,
                        height: 32,
                        borderRadius: 12,
                        backgroundColor: destructive
                            ? colors.status.danger
                            : colors.selection.background,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons
                        name={icon}
                        size={20}
                        color={
                            destructive
                                ? colors.status.onDanger
                                : colors.action.primary
                        }
                        accessible={false}
                    />
                </View>
            }
            footer={footer}
            contentContainerStyle={{ gap: 12 }}
        >
            {subtitles[action] ? (
                <Text
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.secondary },
                    ]}
                >
                    {subtitles[action]}
                </Text>
            ) : null}
            {error && !recovery ? (
                <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.status.onDanger },
                    ]}
                >
                    {error}
                </Text>
            ) : null}
            {recovery || children}
        </FormSheet>
    );
}

export const priorityOptions = [
    {
        value: 'LOW',
        label: 'Low',
        detail: 'Non-urgent, can be handled later',
        icon: 'leaf-outline',
        background: '#EFFAF4',
        ink: '#15803D',
    },
    {
        value: 'MEDIUM',
        label: 'Medium',
        detail: 'Normal priority, handle in standard time',
        icon: 'cellular-outline',
        background: '#EFF6FF',
        ink: '#2563EB',
    },
    {
        value: 'HIGH',
        label: 'High',
        detail: 'Important, should be handled soon',
        icon: 'alert-circle-outline',
        background: '#FFFBEB',
        ink: '#B45309',
    },
    {
        value: 'URGENT',
        label: 'Urgent',
        detail: 'Critical, requires immediate attention',
        icon: 'flash-outline',
        background: '#FFF1F2',
        ink: '#BE123C',
    },
] as const;

export function TicketPriorityPicker({
    value,
    onChange,
    disabled,
}: {
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
}) {
    return (
        <View className="gap-dormly-8">
            {priorityOptions.map((option) => (
                <TouchableOpacity
                    key={option.value}
                    onPress={() => onChange(option.value)}
                    disabled={disabled}
                    activeOpacity={0.7}
                    accessibilityRole="radio"
                    accessibilityLabel={`${option.label}. ${option.detail}`}
                    accessibilityState={{
                        checked: value === option.value,
                        selected: value === option.value,
                        disabled,
                    }}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        minHeight: 48,
                        padding: 8,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor:
                            value === option.value
                                ? colors.action.primary
                                : option.background,
                        backgroundColor: option.background,
                        opacity: disabled ? 0.6 : 1,
                    }}
                >
                    <View
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: colors.surface.default,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={option.icon}
                            size={18}
                            color={option.ink}
                            accessible={false}
                        />
                    </View>
                    <View className="min-w-0 flex-1">
                        <Text
                            style={[
                                DormlyTypography.supporting,
                                {
                                    color: colors.text.primary,
                                    fontWeight: '600',
                                },
                            ]}
                        >
                            {option.label}
                        </Text>
                        <Text
                            style={[
                                DormlyTypography.caption,
                                { color: colors.text.secondary },
                            ]}
                        >
                            {option.detail}
                        </Text>
                    </View>
                    <Ionicons
                        name={
                            value === option.value
                                ? 'radio-button-on'
                                : 'radio-button-off'
                        }
                        size={20}
                        color={
                            value === option.value
                                ? colors.action.primary
                                : colors.text.muted
                        }
                        accessible={false}
                    />
                </TouchableOpacity>
            ))}
        </View>
    );
}

export function staffInitials(name: string) {
    const words = name.trim().split(/\s+/).filter(Boolean);
    return words.length
        ? (
              Array.from(words[0])[0] +
              (words.length > 1 ? Array.from(words[words.length - 1])[0] : '')
          ).toUpperCase()
        : '?';
}

function StaffAvatar({ user }: { user: AdminUser }) {
    const [failed, setFailed] = useState<string | null>(null);
    const uri = user.avatar?.trim();
    return (
        <View
            style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.selection.background,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
            }}
        >
            {uri && uri !== failed ? (
                <Image
                    source={{ uri }}
                    onError={() => setFailed(uri)}
                    style={{ width: 32, height: 32 }}
                    accessible={false}
                />
            ) : (
                <Text
                    style={[
                        DormlyTypography.caption,
                        {
                            fontWeight: '700',
                            color: colors.selection.foreground,
                        },
                    ]}
                >
                    {staffInitials(user.fullName || user.email)}
                </Text>
            )}
        </View>
    );
}

/** Presentation only: eligibility and assignment validation stay in TicketWorkflowPanel. */
export function TicketStaffPicker({
    users,
    selected,
    onChange,
    disabled,
    loading,
    error,
    onRetry,
}: {
    users: AdminUser[];
    selected: string[];
    onChange: (ids: string[]) => void;
    disabled: boolean;
    loading: boolean;
    error: boolean;
    onRetry: () => void;
}) {
    const [search, setSearch] = useState('');
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
    const visible = users.filter((user) =>
        `${user.fullName} ${user.email}`
            .toLocaleLowerCase()
            .includes(search.trim().toLocaleLowerCase())
    );
    const manager = (user: AdminUser) =>
        user.roles.some(
            (role) => role.toUpperCase().replace(/^ROLE_/, '') === 'ADMIN'
        );
    const groups = [
        { name: 'Manager', users: visible.filter(manager) },
        { name: 'Staff', users: visible.filter((user) => !manager(user)) },
    ];
    return (
        <View className="gap-dormly-12">
            <FormField
                label="Search staff"
                placeholder="Search by name or email"
                leadingIcon={<Ionicons name="search-outline" size={DormlyInput.iconSize} color="#475569" accessible={false} />}
                value={search}
                onChangeText={setSearch}
                editable={!disabled}
                focusAppearance="border"
                style={{ ...DormlyTypography.supporting, minHeight: 48 }}
            />
            {loading ? (
                <Text style={DormlyTypography.supporting}>Loading staff…</Text>
            ) : null}
            {error ? (
                <ActionButton
                    size="standard"
                    label="Could not load staff. Retry."
                    onPress={onRetry}
                    variant="secondary"
                    disabled={disabled}
                    textStyle={DormlyTypography.supporting}
                />
            ) : null}
            {groups
                .filter((group) => group.users.length)
                .map((group) => (
                    <View
                        key={group.name}
                        style={{
                            borderWidth: 1,
                            borderColor: colors.border.decorative,
                            borderRadius: 12,
                            overflow: 'hidden',
                        }}
                    >
                        <TouchableOpacity
                            disabled={disabled}
                            onPress={() =>
                                setCollapsed((current) => ({
                                    ...current,
                                    [group.name]: !current[group.name],
                                }))
                            }
                            accessibilityRole="button"
                            accessibilityLabel={`${group.name} (${group.users.length})`}
                            accessibilityState={{
                                expanded: !collapsed[group.name],
                                disabled,
                            }}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                minHeight: 48,
                                paddingHorizontal: 12,
                                gap: 8,
                                backgroundColor: colors.status.info,
                            }}
                        >
                            <Ionicons
                                name="people-outline"
                                size={18}
                                color={colors.action.primary}
                                accessible={false}
                            />
                            <Text
                                style={[
                                    DormlyTypography.supporting,
                                    {
                                        flex: 1,
                                        color: colors.text.primary,
                                        fontWeight: '600',
                                    },
                                ]}
                            >
                                {group.name} ({group.users.length})
                            </Text>
                            <Ionicons
                                name={
                                    collapsed[group.name]
                                        ? 'chevron-down'
                                        : 'chevron-up'
                                }
                                size={18}
                                color={colors.text.secondary}
                                accessible={false}
                            />
                        </TouchableOpacity>
                        {!collapsed[group.name]
                            ? group.users.map((user) => (
                                  <TouchableOpacity
                                      key={user.id}
                                      disabled={disabled}
                                      onPress={() =>
                                          onChange(
                                              selected.includes(user.id)
                                                  ? selected.filter(
                                                        (id) => id !== user.id
                                                    )
                                                  : [...selected, user.id]
                                          )
                                      }
                                      accessibilityRole="checkbox"
                                      accessibilityLabel={`${user.fullName}, ${user.email}`}
                                      accessibilityState={{
                                          checked: selected.includes(user.id),
                                          disabled,
                                      }}
                                      style={{
                                          flexDirection: 'row',
                                          alignItems: 'center',
                                          gap: 8,
                                          padding: 12,
                                          minHeight: 56,
                                          borderTopWidth: 1,
                                          borderTopColor: colors.status.info,
                                          opacity: disabled ? 0.6 : 1,
                                      }}
                                  >
                                      <StaffAvatar user={user} />
                                      <View className="min-w-0 flex-1">
                                          <Text
                                              style={[
                                                  DormlyTypography.supporting,
                                                  {
                                                      color: colors.text
                                                          .primary,
                                                      fontWeight: '600',
                                                  },
                                              ]}
                                          >
                                              {user.fullName || 'Staff member'}
                                          </Text>
                                          <Text
                                              style={[
                                                  DormlyTypography.caption,
                                                  {
                                                      color: colors.text
                                                          .secondary,
                                                  },
                                              ]}
                                          >
                                              {user.email}
                                          </Text>
                                      </View>
                                      <Ionicons
                                          name={
                                              selected.includes(user.id)
                                                  ? 'checkbox'
                                                  : 'square-outline'
                                          }
                                          size={22}
                                          color={
                                              selected.includes(user.id)
                                                  ? colors.action.primary
                                                  : colors.text.muted
                                          }
                                          accessible={false}
                                      />
                                  </TouchableOpacity>
                              ))
                            : null}
                    </View>
                ))}
            {!loading && !error && !visible.length ? (
                <Text
                    style={[
                        DormlyTypography.supporting,
                        { color: colors.text.secondary },
                    ]}
                >
                    No matching staff.
                </Text>
            ) : null}
            <ActionButton
                size="compact"
                label="Clear staff selection"
                variant="ghost"
                onPress={() => onChange([])}
                disabled={disabled}
                textStyle={DormlyTypography.supporting}
                style={{ minHeight: 48, paddingVertical: 8 }}
            />
        </View>
    );
}
