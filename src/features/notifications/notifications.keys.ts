import type { QueryScope } from '@/providers/queryScope';
import type { NotificationLogFilters } from './notification.api';

export const notificationKeys = {
    operatorLogs: ['notification-logs'] as const,
    operatorLogList: (filters: NotificationLogFilters, scope: QueryScope) =>
        [...notificationKeys.operatorLogs, filters, scope] as const,
    operatorLogDetails: ['notification-log'] as const,
    operatorLog: (id: string, scope: QueryScope) =>
        [...notificationKeys.operatorLogDetails, id, scope] as const,
    recipientResidentsRoot: ['notification-residents'] as const,
    recipientResidents: (scope: QueryScope) =>
        [...notificationKeys.recipientResidentsRoot, scope] as const,
    personalHistoryRoot: ['personal-notifications'] as const,
    personalHistory: (userId: string | undefined, audience: string) =>
        [...notificationKeys.personalHistoryRoot, userId, audience] as const,
    incidentUnreadRoot: ['personal-incident-unread'] as const,
    incidentUnread: (userId: string | undefined) =>
        [...notificationKeys.incidentUnreadRoot, userId] as const,
};
