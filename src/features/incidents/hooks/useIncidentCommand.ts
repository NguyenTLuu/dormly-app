import { isStudentServiceKey } from '@/features/account/account.keys';
import { notificationKeys } from '@/features/notifications/notifications.keys';
import { ticketKeys } from '@/features/tickets/tickets.keys';
import { incidentKeys } from '@/features/incidents/incidents.keys';
import { queryScope } from '@/providers/queryScope';
import { sendIncidentCommand } from '@/features/incidents/incident.api';
import { useAuth } from '@/providers/AuthProvider';
import type { IncidentCommand } from '@/features/incidents/incident.types';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner-native';

export function useIncidentCommand(
    onSaved: (result: Awaited<ReturnType<typeof sendIncidentCommand>>) => void
) {
    const client = useQueryClient();
    const { session } = useAuth();
    const scope = queryScope(session);
    const active = useRef(false);
    const accountId = session?.userId;
    const mountedAccount = useRef<string | undefined>(undefined);
    useEffect(() => {
        mountedAccount.current = accountId;
        return () => {
            mountedAccount.current = undefined;
        };
    }, [accountId]);
    type Attempt = { command: IncidentCommand; key: string };
    const [pending, setPending] = useState(false);
    const [uncertain, setUncertain] = useState<Attempt | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const refresh = () =>
        client.invalidateQueries({
            predicate: ({ queryKey }) =>
                [
                    incidentKeys.all,
                    notificationKeys.incidentUnreadRoot,
                    notificationKeys.personalHistoryRoot,
                    ticketKeys.adminDetails,
                    ticketKeys.studentDetails,
                    ticketKeys.metricsRoot,
                    ticketKeys.metricRecordsRoot,
                ].some(([root]) => queryKey[0] === root) ||
                (isStudentServiceKey(queryKey) &&
                    String(queryKey[2]).startsWith(incidentKeys.studentDetailRoot[0])),
        });
    const run = async (attempt: Attempt) => {
        if (active.current || !session?.userId) return;
        active.current = true;
        setPending(true);
        setFailure(null);
        try {
            const result = await sendIncidentCommand(
                attempt.command,
                attempt.key
            );
            if (mountedAccount.current !== accountId) return;
            setUncertain(null);
            if (!Array.isArray(result)) {
                client.setQueryData(
                    incidentKeys.detail(scope, result.id),
                    result
                );
            }
            void refresh();
            toast.success('Incident change saved');
            onSaved(result);
        } catch (error) {
            if (mountedAccount.current !== accountId) return;
            const response = isAxiosError<{
                errorCode?: string;
                message?: string;
            }>(error)
                ? error.response
                : undefined;
            if (!response || response.status >= 500) {
                setUncertain(attempt);
                setFailure(
                    'The server did not confirm the outcome. Retry this exact action to check it safely.'
                );
            } else {
                setUncertain(null);
                const code = response.data?.errorCode;
                setFailure(
                    code === 'ICD-004'
                        ? 'The incident changed. Review the refreshed incident before submitting again.'
                        : response.status === 403
                          ? 'You do not have access to perform this action.'
                          : response.data?.message ||
                            'Could not save this incident change.'
                );
                if (response.status === 409 || response.status === 404)
                    await refresh();
            }
        } finally {
            active.current = false;
            if (mountedAccount.current === accountId) setPending(false);
        }
    };
    return {
        pending,
        uncertain: Boolean(uncertain),
        failure,
        submit: (command: IncidentCommand) => {
            if (uncertain) return;
            const key =
                globalThis.crypto?.randomUUID?.() ??
                `incident-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
            void run({ command, key });
        },
        retry: () => {
            if (uncertain) void run(uncertain);
        },
    };
}
