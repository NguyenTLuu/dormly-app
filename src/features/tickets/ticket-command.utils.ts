import type {
    TicketAction,
    TicketWorkflowState,
} from '@/features/tickets/ticket-workflow.types';
import type { TicketAttachment } from '@/features/tickets/ticket.types';
import {
    allowsTicket,
    deadlineInput,
    ticketReason,
    ticketVersion,
    type TicketCommandDraft,
} from '@/features/tickets/ticket-workflow.utils';
export interface WorkflowDraft {
    action: TicketAction;
    reason: string;
    priority: string;
    assigneeIds: string[];
    responseDueAt: string;
    resolutionDueAt: string;
    requestId?: string;
    decision: 'APPROVE' | 'REJECT';
    files: TicketAttachment[];
}
export function workflowCommand(
    ticket: TicketWorkflowState & { id: string },
    reporter: boolean,
    draft: WorkflowDraft
): TicketCommandDraft {
    const { action } = draft;
    if (!allowsTicket(ticket, action))
        throw new Error(
            'This action is no longer available. Refresh the ticket.'
        );
    const body: Record<string, unknown> = {
        expectedVersion: ticketVersion(ticket),
    };
    const base = `${reporter ? '/api/users/me/tickets' : '/api/tickets'}/${encodeURIComponent(ticket.id)}`;
    if (
        reporter &&
        !['CONFIRM', 'REQUEST_REWORK', 'REQUEST_REOPEN'].includes(action)
    )
        throw new Error('Action unavailable.');
    if (
        !reporter &&
        ['CONFIRM', 'REQUEST_REWORK', 'REQUEST_REOPEN'].includes(action)
    )
        throw new Error('Use your personal ticket view for this action.');
    if (action !== 'CLAIM' && action !== 'CONFIRM') {
        // The backend accepts an omitted note for START / ASSIGN, validating one if supplied.
        if (!['START', 'ASSIGN'].includes(action) || draft.reason.trim())
            body.reason = ticketReason(draft.reason);
    }
    switch (action) {
        case 'CLAIM':
            return { path: `${base}/claim`, method: 'post', body };
        case 'CONFIRM':
            return { path: `${base}/confirm`, method: 'post', body };
        case 'START':
            return {
                path: `${base}/status`,
                method: 'patch',
                body: { ...body, status: 'IN_PROGRESS' },
            };
        case 'REJECT':
            return {
                path: `${base}/status`,
                method: 'patch',
                body: { ...body, status: 'REJECTED' },
            };
        case 'ADMIN_CLOSE':
            return {
                path: `${base}/status`,
                method: 'patch',
                body: { ...body, status: 'CLOSED' },
            };
        case 'RESOLVE':
            return {
                path: `${base}/resolve`,
                method: 'post',
                body: {
                    expectedVersion: body.expectedVersion,
                    resolutionNote: body.reason,
                },
                multipart: true,
                files: draft.files,
            };
        case 'REQUEST_REWORK':
        case 'REQUEST_REOPEN':
            return {
                path: `${base}/${action === 'REQUEST_REWORK' ? 'request-rework' : 'reopen-requests'}`,
                method: 'post',
                body,
                multipart: true,
                files: draft.files,
            };
        case 'UPDATE_PRIORITY':
            if (!['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(draft.priority))
                throw new Error('Select a priority.');
            return {
                path: `${base}/priority`,
                method: 'patch',
                body: { ...body, priority: draft.priority },
            };
        case 'ASSIGN':
            return {
                path: `${base}/assignees`,
                method: 'put',
                body: { ...body, userIds: [...draft.assigneeIds] },
            };
        case 'UPDATE_DEADLINES':
            if (!draft.responseDueAt.trim() && !draft.resolutionDueAt.trim())
                throw new Error(
                    'Enter at least one deadline. Blank deadlines stay unchanged.'
                );
            return {
                path: `${base}/sla-deadlines`,
                method: 'patch',
                body: {
                    ...body,
                    ...(draft.responseDueAt.trim()
                        ? {
                              responseDueAt: deadlineInput(
                                  draft.responseDueAt.trim()
                              ),
                          }
                        : {}),
                    ...(draft.resolutionDueAt.trim()
                        ? {
                              resolutionDueAt: deadlineInput(
                                  draft.resolutionDueAt.trim()
                              ),
                          }
                        : {}),
                },
            };
        case 'REVIEW_REOPEN':
            if (!draft.requestId)
                throw new Error('Choose a pending reopen request.');
            if (!['APPROVE', 'REJECT'].includes(draft.decision))
                throw new Error('Choose a decision.');
            if (draft.decision === 'APPROVE' && draft.assigneeIds.length === 0)
                throw new Error(
                    'Assign at least one active staff member to approve reopening.'
                );
            return {
                path: `${base}/reopen-requests/${encodeURIComponent(draft.requestId)}/review`,
                method: 'post',
                body: {
                    ...body,
                    decision: draft.decision,
                    ...(draft.decision === 'APPROVE'
                        ? { assigneeIds: [...draft.assigneeIds] }
                        : {}),
                },
            };
        default:
            throw new Error('Action unavailable.');
    }
}
