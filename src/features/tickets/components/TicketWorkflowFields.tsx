import { ButtonLabel, LabeledButton } from '@/components/ui/ActionButton';
import FormField from '@/components/forms/FormField';
import DateTimeFields from '@/components/forms/DateTimeFields';
import { DormlyColors as colors, DormlyTypography } from '@/theme/theme';
import AttachmentPicker from '@/features/tickets/components/AttachmentPicker';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import type { TicketAction, TicketReopenRequest, TicketWorkflowState } from '@/features/tickets/ticket-workflow.types';
import type { AdminUser } from '@/features/users/admin-user.types';
import type { UseQueryResult } from '@tanstack/react-query';
import type { Dispatch, SetStateAction } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import TicketSlaFields from './TicketSlaFields';
import { TicketPriorityPicker, TicketStaffPicker } from './TicketActionModal';

type FieldQuery<T> = Pick<UseQueryResult<T>, 'data' | 'isPending' | 'isError' | 'refetch'>;

export function TicketWorkflowFields({
    action,
    presentation,
    priority,
    setPriority,
    busy,
    responseDueAt,
    resolutionDueAt,
    setResponseDueAt,
    setResolutionDueAt,
    ticket,
    reopens,
    requestId,
    setRequestId,
    decision,
    setDecision,
    needStaff,
    staff,
    assigneeIds,
    setAssigneeIds,
    reason,
    setReason,
    files,
    setFiles,
}: {
    action: TicketAction;
    presentation: 'legacy' | 'manager' | 'student';
    priority: string;
    setPriority: (value: string) => void;
    busy: boolean;
    responseDueAt: string;
    resolutionDueAt: string;
    setResponseDueAt: (value: string) => void;
    setResolutionDueAt: (value: string) => void;
    ticket: Pick<TicketWorkflowState, 'responseDueAt' | 'resolutionDueAt'> & { reporterId?: string | null };
    reopens: FieldQuery<TicketReopenRequest[]>;
    requestId: string;
    setRequestId: (value: string) => void;
    decision: 'APPROVE' | 'REJECT';
    setDecision: (value: 'APPROVE' | 'REJECT') => void;
    needStaff: boolean;
    staff: FieldQuery<AdminUser[]>;
    assigneeIds: string[];
    setAssigneeIds: Dispatch<SetStateAction<string[]>>;
    reason: string;
    setReason: (value: string) => void;
    files: TicketAttachment[];
    setFiles: (value: TicketAttachment[]) => void;
}) {
    const studentRework = presentation === 'student' && action === 'REQUEST_REWORK';
    return (
        <>
            {action === 'CONFIRM' && (
                <Text className="text-slate-700">
                    Confirm that the reported problem has been fixed. This
                    closes the ticket.
                </Text>
            )}
            {action === 'CLAIM' && (
                <Text className="text-slate-700">
                    Add yourself as the staff member responsible for this
                    ticket.
                </Text>
            )}
            {action === 'UPDATE_PRIORITY' &&
                (presentation === 'manager' ? (
                    <TicketPriorityPicker
                        value={priority}
                        onChange={setPriority}
                        disabled={busy}
                    />
                ) : (
                    <View className="flex-row flex-wrap gap-2">
                        {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((value) => (
                            <Choice
                                key={value}
                                label={value}
                                selected={priority === value}
                                disabled={busy}
                                onPress={() => setPriority(value)}
                            />
                        ))}
                    </View>
                ))}
            {action === 'UPDATE_DEADLINES' &&
                (presentation === 'manager' ? (
                    <TicketSlaFields
                        responseValue={responseDueAt}
                        resolutionValue={resolutionDueAt}
                        onResponseChange={setResponseDueAt}
                        onResolutionChange={setResolutionDueAt}
                        currentResponse={ticket.responseDueAt}
                        currentResolution={ticket.resolutionDueAt}
                        disabled={busy}
                    />
                ) : (
                    <>
                        <Text className="text-slate-600">
                            Local time. Leave both fields blank to
                            keep that deadline.
                        </Text>
                        <DateTimeFields
                            label="First response deadline"
                            value={responseDueAt}
                            onChange={setResponseDueAt}
                            disabled={busy}
                        />
                        <DateTimeFields
                            label="Resolution deadline"
                            value={resolutionDueAt}
                            onChange={setResolutionDueAt}
                            disabled={busy}
                        />
                    </>
                ))}
            {action === 'REVIEW_REOPEN' && (
                <>
                    {reopens.isPending && <Text>Loading requests…</Text>}
                    {reopens.isError && (
                        <LabeledButton
                            size="standard"
                            onPress={() => void reopens.refetch()}
                        >
                            <ButtonLabel className="text-red-700">
                                Could not load requests. Retry.
                            </ButtonLabel>
                        </LabeledButton>
                    )}
                    {(reopens.data ?? [])
                        .filter((request) => request.status === 'PENDING')
                        .map((request) => (
                            <Choice
                                key={request.id}
                                label={`${request.requesterName || 'Reporter'}: ${request.reason}`}
                                selected={requestId === request.id}
                                disabled={busy}
                                onPress={() => setRequestId(request.id)}
                            />
                        ))}
                    <Choice
                        label="Reject reopening"
                        selected={decision === 'REJECT'}
                        disabled={busy}
                        onPress={() => setDecision('REJECT')}
                    />
                    <Choice
                        label="Approve reopening and assign staff"
                        selected={decision === 'APPROVE'}
                        disabled={busy}
                        onPress={() => setDecision('APPROVE')}
                    />
                </>
            )}
            {needStaff &&
                (presentation === 'manager' ? (
                    <TicketStaffPicker
                        users={(staff.data ?? []).filter(
                            (user) =>
                                user.isActive &&
                                user.id !== ticket.reporterId &&
                                user.roles.some((role) =>
                                    ['ADMIN', 'STAFF'].includes(
                                        role.toUpperCase().replace(/^ROLE_/, '')
                                    )
                                )
                        )}
                        selected={assigneeIds}
                        onChange={setAssigneeIds}
                        disabled={busy}
                        loading={staff.isPending}
                        error={staff.isError}
                        onRetry={() => void staff.refetch()}
                    />
                ) : (
                    <>
                        <Text className="text-slate-700">
                            Active staff (select at least one for reopening
                            approval)
                        </Text>
                        <LabeledButton
                            colorStyle="ghost"
                            colorFamily="slate"
                            size="compact"
                            disabled={busy}
                            onPress={() => setAssigneeIds([])}
                        >
                            {({ label: renderLabel }) => (
                                <>{renderLabel({ children: <>Clear staff selection</> })}</>
                            )}
                        </LabeledButton>
                        {staff.isPending && <Text>Loading staff…</Text>}
                        {staff.isError && (
                            <LabeledButton
                                size="standard"
                                onPress={() => void staff.refetch()}
                            >
                                <ButtonLabel className="text-red-700">
                                    Could not load staff. Retry.
                                </ButtonLabel>
                            </LabeledButton>
                        )}
                        {(staff.data ?? [])
                            .filter(
                                (user) =>
                                    user.isActive &&
                                    user.id !== ticket.reporterId &&
                                    user.roles.some((role) =>
                                        ['ADMIN', 'STAFF'].includes(
                                            role
                                                .toUpperCase()
                                                .replace(/^ROLE_/, '')
                                        )
                                    )
                            )
                            .map((user) => (
                                <Choice
                                    key={user.id}
                                    label={user.fullName + ' · ' + user.email}
                                    selected={assigneeIds.includes(user.id)}
                                    disabled={busy}
                                    onPress={() =>
                                        setAssigneeIds((current) =>
                                            current.includes(user.id)
                                                ? current.filter(
                                                      (id) => id !== user.id
                                                  )
                                                : [...current, user.id]
                                        )
                                    }
                                />
                            ))}
                    </>
                ))}
            {!['CLAIM', 'CONFIRM'].includes(action) &&
                !(presentation === 'manager' && action === 'ASSIGN') &&
                (presentation === 'manager' ? (
                    <View className="gap-dormly-4">
                        <FormField
                            label={
                                action === 'RESOLVE'
                                    ? 'Resolution note (required)'
                                    : action === 'START'
                                      ? 'Reason (optional)'
                                      : 'Reason (required)'
                            }
                            helperText={
                                action === 'START'
                                    ? 'If provided, use 10–4000 characters.'
                                    : 'Use 10–4000 characters.'
                            }
                            value={reason}
                            onChangeText={setReason}
                            editable={!busy}
                            multiline
                            maxLength={4000}
                            focusAppearance="border"
                            placeholder={
                                action === 'REJECT'
                                    ? 'Enter a reason for rejection...'
                                    : action === 'UPDATE_PRIORITY'
                                      ? 'Enter a reason for this change...'
                                      : 'Enter a note...'
                            }
                            style={{
                                ...DormlyTypography.supporting,
                                minHeight: 80,
                            }}
                        />
                        <Text
                            style={[
                                DormlyTypography.caption,
                                {
                                    color: colors.text.muted,
                                    textAlign: 'right',
                                },
                            ]}
                        >
                            {reason.length} / 4000
                        </Text>
                    </View>
                ) : (
                    <Input
                        label={
                            action === 'RESOLVE'
                                ? 'Resolution note (10–4000 characters)'
                                : 'Reason (10–4000 characters)'
                        }
                        value={reason}
                        onChangeText={setReason}
                        editable={!busy}
                        multiline
                        maxLength={4000}
                    />
                ))}
            {['RESOLVE', 'REQUEST_REWORK', 'REQUEST_REOPEN'].includes(
                action
            ) && (
                <AttachmentPicker
                    attachments={files}
                    onChange={setFiles}
                    disabled={busy}
                    presentation={studentRework ? 'issue' : undefined}
                    accentColor={colors.action.primary}
                    accentBg={studentRework ? colors.status.info : colors.action.secondary}
                />
            )}
        </>
    );
}

function Choice({
    label,
    selected,
    disabled,
    onPress,
}: {
    label: string;
    selected: boolean;
    disabled: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            disabled={disabled}
            onPress={onPress}
            className={`rounded-xl border p-3 ${selected ? 'border-blue-600 bg-blue-50' : 'border-slate-200'}`}
        >
            <Text className="text-slate-800">
                {selected ? '✓ ' : ''}
                {label}
            </Text>
        </TouchableOpacity>
    );
}

function Input({
    label,
    presentation = 'legacy',
    ...props
}: React.ComponentProps<typeof TextInput> & {
    label: string;
    presentation?: 'legacy' | 'manager';
}) {
    if (presentation === 'manager')
        return (
            <FormField
                label={label}
                {...props}
                focusAppearance="border"
                style={{ ...DormlyTypography.supporting, minHeight: 48 }}
            />
        );
    return (
        <View className="gap-2">
            <Text className="text-slate-700 font-semibold">{label}</Text>
            <TextInput
                accessibilityLabel={label}
                {...props}
                className="border border-slate-200 px-3 text-slate-800 dormly-input-text dormly-input-frame"
                textAlignVertical="top"
            />
        </View>
    );
}
