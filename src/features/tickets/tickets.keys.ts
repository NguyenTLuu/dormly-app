import type { QueryScope } from '@/providers/queryScope';
import type { MetricsFilter, TicketMetric } from './ticket-insights.types';

export const ticketKeys = {
    managerLists: ['manager-tickets'] as const,
    managerList: (scope: QueryScope) =>
        [...ticketKeys.managerLists, scope] as const,
    adminLists: ['admin-tickets'] as const,
    adminList: (scope: QueryScope) =>
        [...ticketKeys.adminLists, scope] as const,
    adminDetails: ['admin-ticket'] as const,
    adminDetailResource: (id: string) =>
        [...ticketKeys.adminDetails, id] as const,
    adminDetail: (id: string, scope: QueryScope) =>
        [...ticketKeys.adminDetails, id, scope] as const,
    studentLists: ['student-tickets'] as const,
    studentList: (userId: string | undefined) =>
        [...ticketKeys.studentLists, userId] as const,
    studentDetails: ['student-ticket'] as const,
    studentDetail: (userId: string | undefined, id: string) =>
        [...ticketKeys.studentDetails, userId, id] as const,
    historyRoot: ['ticket-history'] as const,
    history: (userId: string | undefined, reporter: boolean, id: string) =>
        [...ticketKeys.historyRoot, userId, reporter, id] as const,
    reopensRoot: ['ticket-reopens'] as const,
    reopens: (userId: string | undefined, reporter: boolean, id: string) =>
        [...ticketKeys.reopensRoot, userId, reporter, id] as const,
    reopensVersion: (userId: string | undefined, reporter: boolean, id: string, version: number | undefined) =>
        [...ticketKeys.reopensRoot, userId, reporter, id, version] as const,
    staffOptions: (scope: QueryScope) =>
        ['ticket-staff-options', scope.userId, scope.roles] as const,
    metricsRoot: ['ticket-metrics'] as const,
    metrics: (scope: QueryScope, filter: MetricsFilter) =>
        [...ticketKeys.metricsRoot, scope.userId, filter, scope.roles] as const,
    metricRecordsRoot: ['ticket-metric-records'] as const,
    metricRecords: (scope: QueryScope, filter: MetricsFilter, metric: TicketMetric, asOf: string | undefined) =>
        [...ticketKeys.metricRecordsRoot, scope.userId, filter, metric, asOf, scope.roles] as const,
};
