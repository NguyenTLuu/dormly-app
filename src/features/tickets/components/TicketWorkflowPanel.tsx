import { ticketKeys } from '@/features/tickets/tickets.keys';
import { queryScope } from '@/providers/queryScope';
import ActionButton, { LabeledButton } from '@/components/ui/ActionButton';
import { getAdminUsers } from '@/features/users/admin-user.api';
import {
    executeTicketCommand,
    getTicketReopens,
} from '@/features/tickets/ticket-workflow.api';
import { useAuth } from '@/providers/AuthProvider';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import type {
    TicketAction,
    TicketWorkflowState,
} from '@/features/tickets/ticket-workflow.types';
import { workflowCommand } from '@/features/tickets/ticket-command.utils';
import {
    allowsTicket,
    prepareTicketCommand,
    type TicketCommand,
} from '@/features/tickets/ticket-workflow.utils';
import { ticketTime } from '@/features/tickets/student-tickets.utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';
import { Ionicons } from '@expo/vector-icons';
import TicketActionModal from './TicketActionModal';
import StudentTicketActionOverview from './StudentTicketActionOverview';
import { TicketWorkflowFields } from './TicketWorkflowFields';
import {
    DormlyShadow,
    DormlyColors as colors,
    DormlyTypography,
    type ButtonColorFamily,
} from '@/theme/theme';

function ticketConfirmationFamily(
    action: TicketAction | null,
    decision: 'APPROVE' | 'REJECT'
): ButtonColorFamily {
    switch (action) {
        case 'RESOLVE':
        case 'CONFIRM':
            return 'green';
        case 'REJECT':
        case 'ADMIN_CLOSE':
            return 'red';
        case 'REQUEST_REWORK':
        case 'REQUEST_REOPEN':
            return 'amber';
        case 'REVIEW_REOPEN':
            return decision === 'APPROVE' ? 'green' : 'red';
        default:
            return 'blue';
    }
}

const labels: Partial<Record<TicketAction, string>> = {
    CLAIM: 'Claim ticket',
    START: 'Start work',
    RESOLVE: 'Submit resolution',
    REJECT: 'Reject ticket',
    CONFIRM: 'Confirm completed work',
    REQUEST_REWORK: 'Request rework',
    ADMIN_CLOSE: 'Close after review',
    REQUEST_REOPEN: 'Request reopening',
    REVIEW_REOPEN: 'Review reopening',
    ASSIGN: 'Assign staff',
    UPDATE_PRIORITY: 'Change priority',
    UPDATE_DEADLINES: 'Adjust SLA deadlines',
};
const actionIcons: Partial<
    Record<TicketAction, keyof typeof Ionicons.glyphMap>
> = {
    CLAIM: 'hand-left-outline',
    START: 'play-outline',
    RESOLVE: 'checkmark-done-outline',
    REJECT: 'close-outline',
    ASSIGN: 'person-add-outline',
    UPDATE_PRIORITY: 'flag-outline',
    UPDATE_DEADLINES: 'calendar-outline',
    ADMIN_CLOSE: 'lock-closed-outline',
    REVIEW_REOPEN: 'refresh-outline',
    CONFIRM: 'checkmark-outline',
    REQUEST_REWORK: 'build-outline',
    REQUEST_REOPEN: 'refresh-outline',
};

type WorkflowTicket = TicketWorkflowState & {
    id: string;
    status: string;
    priority?: string;
    reporterId?: string | null;
    assignees?: { id: string; fullName?: string }[];
};
export default function TicketWorkflowPanel({
    ticket,
    reporter = false,
    onChanged,
    presentation = 'legacy',
}: {
    ticket: WorkflowTicket;
    reporter?: boolean;
    presentation?: 'legacy' | 'manager' | 'student';
    onChanged: () => unknown | Promise<unknown>;
}) {
    const student = presentation === 'student';
    const redesigned = student || presentation === 'manager';
    const { hasRole, session } = useAuth();
    const scope = queryScope(session);
    const admin = hasRole('ADMIN');
    const [action, setAction] = useState<TicketAction | null>(null);
    const [reason, setReason] = useState('');
    const [priority, setPriority] = useState(ticket.priority ?? 'MEDIUM');
    const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
    const [responseDueAt, setResponseDueAt] = useState('');
    const [resolutionDueAt, setResolutionDueAt] = useState('');
    const [requestId, setRequestId] = useState('');
    const [decision, setDecision] = useState<'APPROVE' | 'REJECT'>('REJECT');
    const [uncertain, setUncertain] = useState(false);
    const [files, setFiles] = useState<TicketAttachment[]>([]);
    const [formError, setFormError] = useState('');
    const previous = useRef<TicketCommand | null>(null);
    const [previousColor, setPreviousColor] =
        useState<ButtonColorFamily>('blue');
    const confirmationFamily = student && action === 'REQUEST_REWORK'
        ? 'blue'
        : ticketConfirmationFamily(action, decision);
    const sending = useRef(false);
    const actorActions: TicketAction[] = reporter
        ? ['CONFIRM', 'REQUEST_REWORK', 'REQUEST_REOPEN']
        : [
              'CLAIM',
              'START',
              'RESOLVE',
              'REJECT',
              'ADMIN_CLOSE',
              'REVIEW_REOPEN',
              'ASSIGN',
              'UPDATE_PRIORITY',
              'UPDATE_DEADLINES',
          ];
    const adminActions: TicketAction[] = [
        'ADMIN_CLOSE',
        'REVIEW_REOPEN',
        'ASSIGN',
        'UPDATE_PRIORITY',
        'UPDATE_DEADLINES',
    ];
    // Legacy records have no Phase 3 processing cycle; only assignment is safe for cutover preflight.
    const permitted = (value: TicketAction) =>
        allowsTicket(ticket, value) &&
        (Boolean(ticket.phase3EnabledAt) || value === 'ASSIGN') &&
        (reporter || !adminActions.includes(value) || admin);
    const actions = actorActions.filter(permitted);
    const needStaff =
        !reporter &&
        admin &&
        (action === 'ASSIGN' ||
            (action === 'REVIEW_REOPEN' && decision === 'APPROVE'));
    const staff = useQuery({
        queryKey: ticketKeys.staffOptions(scope),
        queryFn: getAdminUsers,
        enabled: needStaff,
    });
    const reopens = useQuery({
        queryKey: ticketKeys.reopensVersion(
            session?.userId,
            reporter,
            ticket.id,
            ticket.version
        ),
        queryFn: () => getTicketReopens(ticket.id, reporter),
        enabled: action === 'REVIEW_REOPEN' && permitted('REVIEW_REOPEN'),
    });
    const refreshAfterCommand = async () => {
        try {
            await onChanged();
        } catch {
            toast.error(
                'Could not refresh the ticket. Reload to see the latest data.'
            );
        }
    };
    const mutation = useMutation({
        mutationFn: executeTicketCommand,
        retry: false,
        onSuccess: async (saved) => {
            previous.current = null;
            setUncertain(false);
            await refreshAfterCommand();
            setAction(null);
            setReason('');
            setFiles([]);
            setFormError('');
            toast.success(
                saved.replayed ? 'Previous update confirmed' : 'Ticket updated'
            );
        },
        onError: async (error) => {
            const status = isAxiosError(error)
                ? error.response?.status
                : undefined;
            if (status === 409 || status === 403 || status === 404) {
                previous.current = null;
                setUncertain(false);
                toast.error(
                    isAxiosError(error) &&
                        error.response?.data?.errorCode === 'TKT-020'
                        ? 'This older ticket is still waiting for workflow conversion.'
                        : status === 409
                          ? 'Ticket changed. Loading the latest version; review before submitting again.'
                          : 'This action is no longer available. Refreshing ticket.'
                );
                await refreshAfterCommand();
            } else {
                if (
                    isAxiosError(error) &&
                    (!error.response || (status ?? 0) >= 500)
                )
                    setUncertain(true);
                const message = isAxiosError(error)
                    ? error.response?.data?.message ||
                      'Could not update ticket. Retry the same action if the connection failed.'
                    : error instanceof Error
                      ? error.message
                      : 'Could not update ticket';
                setFormError(message);
                toast.error(message);
            }
        },
        onSettled: () => {
            sending.current = false;
        },
    });
    const busy = mutation.isPending || uncertain;
    const submit = () => {
        if (!action || busy || sending.current || !permitted(action)) return;
        setFormError('');
        try {
            if (needStaff && (staff.isPending || staff.isError))
                throw new Error('Load the staff list before submitting.');
            const available = new Set(
                (staff.data ?? [])
                    .filter(
                        (user) =>
                            user.isActive &&
                            user.id !== ticket.reporterId &&
                            user.roles.some((role) =>
                                ['ADMIN', 'STAFF'].includes(
                                    role.toUpperCase().replace(/^ROLE_/, '')
                                )
                            )
                    )
                    .map((user) => user.id)
            );
            if (needStaff && assigneeIds.some((id) => !available.has(id)))
                throw new Error('Select active staff from the current list.');
            if (
                action === 'REVIEW_REOPEN' &&
                !reopens.data?.some(
                    (request) =>
                        request.id === requestId && request.status === 'PENDING'
                )
            )
                throw new Error(
                    'Choose a pending reopen request from the latest list.'
                );
            const draft = workflowCommand(ticket, reporter, {
                action,
                reason,
                priority,
                assigneeIds,
                responseDueAt,
                resolutionDueAt,
                requestId,
                decision,
                files,
            });
            const command = prepareTicketCommand(draft, previous.current);
            previous.current = command;
            setPreviousColor(confirmationFamily);
            sending.current = true;
            mutation.mutate(command);
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Check the form.';
            setFormError(message);
            toast.error(message);
        }
    };
    const retryPrevious = () => {
        if (previous.current && !sending.current) {
            sending.current = true;
            mutation.mutate(previous.current);
        }
    };
    const recovery = uncertain && (
        <View className="bg-amber-50 p-3 rounded-xl gap-2">
            <Text className="text-amber-900">
                The connection ended before the result arrived. Retry the same
                submission to check its result without sending a second update.
            </Text>
            {presentation !== 'manager' || !action ? (
                <LabeledButton
                    colorStyle="primary"
                    colorFamily={previousColor}
                    size="standard"
                    disabled={mutation.isPending}
                    onPress={retryPrevious}
                >
                    {({ label: renderLabel }) => (
                        <>
                            {renderLabel({
                                children: mutation.isPending
                                    ? 'Checking�'
                                    : 'Retry previous submission',
                            })}
                        </>
                    )}
                </LabeledButton>
            ) : null}
        </View>
    );
    const selectAction = (value: TicketAction) => {
        setAction(value);
        setFormError('');
        setReason('');
        setFiles([]);
        setPriority(ticket.priority ?? 'MEDIUM');
        setAssigneeIds(ticket.assignees?.map((user) => user.id) ?? []);
        setRequestId('');
        previous.current = null;
    };
    const formFields = action ? (
        <TicketWorkflowFields
            action={action}
            presentation={presentation}
            priority={priority}
            setPriority={setPriority}
            busy={busy}
            responseDueAt={responseDueAt}
            resolutionDueAt={resolutionDueAt}
            setResponseDueAt={setResponseDueAt}
            setResolutionDueAt={setResolutionDueAt}
            ticket={ticket}
            reopens={reopens}
            requestId={requestId}
            setRequestId={setRequestId}
            decision={decision}
            setDecision={setDecision}
            needStaff={needStaff}
            staff={staff}
            assigneeIds={assigneeIds}
            setAssigneeIds={setAssigneeIds}
            reason={reason}
            setReason={setReason}
            files={files}
            setFiles={setFiles}
        />
    ) : null;
    return (
        <View
            className={
                redesigned
                    ? 'bg-white rounded-2xl p-3 gap-3 mb-4'
                    : 'bg-white rounded-2xl border border-slate-200 p-4 gap-3 mb-4'
            }
            style={
                redesigned
                    ? {
                          borderWidth: 1,
                          borderColor: colors.status.info,
                          boxShadow: DormlyShadow.listItem.boxShadow,
                      }
                    : undefined
            }
        >
            {student ? (
                <StudentTicketActionOverview
                    ticket={ticket}
                    hasActions={actions.length > 0}
                />
            ) : (
                <>
                    {presentation === 'manager' ? (
                        <View className="flex-row items-start gap-dormly-8">
                            <View className="h-8 w-8 rounded-xl items-center justify-center bg-blue-100">
                                <Ionicons
                                    name="settings-outline"
                                    size={20}
                                    color={colors.action.primary}
                                    accessible={false}
                                />
                            </View>
                            <View className="min-w-0 flex-1 gap-dormly-4">
                                <Text
                                    style={[
                                        DormlyTypography.body,
                                        {
                                            color: colors.text.primary,
                                            fontWeight: '700',
                                        },
                                    ]}
                                >
                                    Ticket actions
                                </Text>
                                {ticket.cycleNo != null ? (
                                    <Text
                                        style={[
                                            DormlyTypography.caption,
                                            { color: colors.text.secondary },
                                        ]}
                                    >
                                        Processing cycle: {ticket.cycleNo}
                                    </Text>
                                ) : null}
                            </View>
                        </View>
                    ) : (
                        <Text className="text-slate-800 text-lg font-bold">
                            Ticket actions
                        </Text>
                    )}
                    {!ticket.phase3EnabledAt && (
                        <Text className="text-amber-800">
                            {reporter
                                ? 'Resolution tracking for this older ticket is not available yet. Contact the dormitory office if you need help confirming or reopening it.'
                                : 'This ticket needs Phase 3 data activation before workflow actions are available. Admin can still correct assignments for migration preflight.'}
                        </Text>
                    )}

                    {reporter && ticket.status === 'RESOLVED' && (
                        <Text className="text-slate-700">
                            Work is resolved and awaiting your confirmation.
                            Confirm after checking, or request rework.
                        </Text>
                    )}
                    {ticket.confirmationDueAt &&
                        ticket.status === 'RESOLVED' && (
                            <Text className="text-amber-800">
                                Automatic close deadline:{' '}
                                {ticketTime(ticket.confirmationDueAt)}
                            </Text>
                        )}
                    {ticket.confirmationRemindedAt &&
                        ticket.status === 'RESOLVED' && (
                            <Text className="text-amber-800">
                                Please review the completed work before the
                                confirmation deadline.
                            </Text>
                        )}
                    {ticket.responseDueAt && (
                        <Text className="text-slate-600">
                            First response due:{' '}
                            {ticketTime(ticket.responseDueAt)}
                        </Text>
                    )}
                    {ticket.resolutionDueAt && (
                        <Text className="text-slate-600">
                            Resolution due: {ticketTime(ticket.resolutionDueAt)}
                        </Text>
                    )}
                    {!redesigned && ticket.cycleNo != null && (
                        <Text className="text-slate-600">
                            Processing cycle: {ticket.cycleNo}
                        </Text>
                    )}
                    {ticket.closeReason && (
                        <Text className="text-slate-600">
                            Closed: {ticket.closeReason.replaceAll('_', ' ')}
                        </Text>
                    )}
                    {ticket.reopenEligibleUntil && (
                        <Text className="text-slate-600">
                            Reopening eligibility ends:{' '}
                            {ticketTime(ticket.reopenEligibleUntil)}
                        </Text>
                    )}
                    {ticket.pendingReopenRequest && (
                        <Text className="text-amber-800">
                            Reopening requested — awaiting management review.
                        </Text>
                    )}
                    {ticket.needsReassignment && (
                        <Text className="text-amber-800">
                            An active staff assignment is required.
                        </Text>
                    )}
                </>
            )}
            {presentation !== 'manager' || !action ? recovery : null}
            {student && actions.length > 0 ? (
                <View className="flex-row flex-wrap gap-dormly-8">
                    {actions.map((value) => (
                        <ActionButton
                            key={value}
                            label={labels[value] || value}
                            size="standard"
                            colorStyle={
                                value === 'REQUEST_REWORK'
                                    ? 'outline'
                                    : 'primary'
                            }
                            colorFamily="blue"
                            style={{
                                flexGrow: 1,
                                flexBasis:
                                    value === 'CONFIRM'
                                        ? 176
                                        : value === 'REQUEST_REWORK'
                                          ? 128
                                          : '100%',
                                maxWidth: '100%',
                            }}
                            accessibilityState={{ selected: action === value }}
                            disabled={busy}
                            onPress={() => selectAction(value)}
                            icon={value === 'CONFIRM' || value === 'REQUEST_REWORK' ? undefined : (color) => (
                                <Ionicons
                                    name={
                                        actionIcons[value] ?? 'settings-outline'
                                    }
                                    size={18}
                                    color={color}
                                />
                            )}
                        />
                    ))}
                </View>
            ) : !student ? (
                <View className="flex-row flex-wrap gap-2">
                    {actions.map((value) => (
                        <TouchableOpacity
                            key={value}
                            disabled={busy}
                            accessibilityRole="button"
                            onPress={() => selectAction(value)}
                            accessibilityState={
                                presentation === 'manager'
                                    ? {
                                          disabled: busy,
                                          selected: action === value,
                                      }
                                    : undefined
                            }
                            activeOpacity={
                                presentation === 'manager' ? 0.7 : undefined
                            }
                            style={
                                presentation === 'manager'
                                    ? {
                                          flexBasis:
                                              value === 'UPDATE_DEADLINES'
                                                  ? '100%'
                                                  : '46%',
                                          flexGrow: 1,
                                          minWidth: 140,
                                          minHeight: 48,
                                          paddingHorizontal: 12,
                                          paddingVertical: 6,
                                          borderRadius: 12,
                                          borderWidth: 1,
                                          borderColor:
                                              value === 'REJECT'
                                                  ? '#FCA5A5'
                                                  : value === 'START' ||
                                                      action === value
                                                    ? '#93C5FD'
                                                    : colors.border.control,
                                          flexDirection: 'row',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          gap: 8,
                                          backgroundColor:
                                              value === 'REJECT'
                                                  ? action === value
                                                      ? '#FECACA'
                                                      : colors.status.danger
                                                  : action === value
                                                    ? '#BFDBFE'
                                                    : value === 'START'
                                                      ? colors.selection
                                                            .background
                                                      : colors.surface.default,
                                          opacity: busy ? 0.6 : 1,
                                      }
                                    : undefined
                            }
                            className={
                                presentation === 'manager'
                                    ? undefined
                                    : `rounded-xl p-3 ${action === value ? 'bg-blue-600' : 'bg-blue-50'}`
                            }
                        >
                            {presentation === 'manager' ? (
                                <Ionicons
                                    name={
                                        actionIcons[value] ?? 'settings-outline'
                                    }
                                    size={18}
                                    color={
                                        value === 'REJECT'
                                            ? colors.status.onDanger
                                            : colors.selection.foreground
                                    }
                                    accessible={false}
                                />
                            ) : null}
                            <Text
                                style={
                                    presentation === 'manager'
                                        ? [
                                              DormlyTypography.caption,
                                              {
                                                  color:
                                                      value === 'REJECT'
                                                          ? colors.status
                                                                .onDanger
                                                          : colors.selection
                                                                .foreground,
                                                  fontWeight: '600',
                                                  textAlign: 'center',
                                                  flexShrink: 1,
                                              },
                                          ]
                                        : undefined
                                }
                                className={
                                    presentation === 'manager'
                                        ? undefined
                                        : action === value
                                          ? 'text-white font-bold'
                                          : 'text-blue-700 font-bold'
                                }
                            >
                                {labels[value]}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            ) : null}
            {!student && actions.length === 0 && (
                <Text className="text-slate-500">
                    No workflow actions are currently available to your account.
                </Text>
            )}
            {presentation !== 'manager' && action && permitted(action) && (
                <View
                    className={
                        student
                            ? 'gap-dormly-12 rounded-dormly-control border border-dormly-border-decorative bg-dormly-background-canvas p-dormly-12'
                            : 'gap-3 border-t border-slate-100 pt-3'
                    }
                >
                    <Text className="text-slate-800 font-bold">
                        {labels[action]}
                    </Text>
                    {formFields}
                    <LabeledButton
                        colorStyle="primary"
                        colorFamily={confirmationFamily}
                        size="form"
                        accessibilityRole="button"
                        disabled={busy}
                        onPress={submit}
                        className="items-center"
                    >
                        {({ label: renderLabel }) => (
                            <>
                                {renderLabel({
                                    children: busy
                                        ? 'Submitting…'
                                        : 'Submit ' +
                                          labels[action]?.toLowerCase(),
                                })}
                            </>
                        )}
                    </LabeledButton>
                    <LabeledButton
                        colorStyle="outline"
                        colorFamily="slate"
                        size="form"
                        disabled={busy}
                        onPress={() => {
                            setAction(null);
                            previous.current = null;
                        }}
                        className="items-center"
                    >
                        {({ label: renderLabel }) => (
                            <>{renderLabel({ children: <>Cancel</> })}</>
                        )}
                    </LabeledButton>
                </View>
            )}
            {presentation === 'manager' &&
            action &&
            (permitted(action) || uncertain) ? (
                <TicketActionModal
                    action={action}
                    confirmationFamily={confirmationFamily}
                    retryColorFamily={previousColor}
                    title={labels[action] || 'Ticket action'}
                    icon={actionIcons[action] || 'settings-outline'}
                    busy={busy}
                    pending={mutation.isPending}
                    recovery={recovery}
                    onRetry={retryPrevious}
                    onClose={() => {
                        if (!mutation.isPending) {
                            setAction(null);
                            if (!uncertain) previous.current = null;
                        }
                    }}
                    onSubmit={submit}
                    selectedCount={assigneeIds.length}
                    error={formError}
                >
                    {formFields}
                </TicketActionModal>
            ) : null}
        </View>
    );
}
