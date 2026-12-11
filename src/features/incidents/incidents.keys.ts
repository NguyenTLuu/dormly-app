import type { QueryScope } from '@/providers/queryScope';
import type { IncidentDelivery, IncidentFilters, IncidentMetric, IncidentMetricsFilter } from './incident.types';

export const incidentKeys = {
    all: ['incidents'] as const,
    operatorList: (scope: QueryScope, filters: IncidentFilters) =>
        [...incidentKeys.all, scope.userId, 'operator-list', filters, scope.roles] as const,
    studentList: (userId: string | undefined, state: string) =>
        [...incidentKeys.all, userId, 'student-list', state] as const,
    detail: (scope: QueryScope, id: string) =>
        [...incidentKeys.all, scope.userId, 'detail', id, scope.roles] as const,
    related: (userId: string | undefined, id: string) =>
        [...incidentKeys.all, userId, id] as const,
    updates: (scope: QueryScope, id: string) =>
        [...incidentKeys.all, scope.userId, id, 'updates', scope.roles] as const,
    links: (scope: QueryScope, id: string) =>
        [...incidentKeys.all, scope.userId, id, 'links', scope.roles] as const,
    deliveries: (scope: QueryScope, id: string, deliveryFilters: { channel?: IncidentDelivery['channel']; status?: IncidentDelivery['status']; updateId?: string }) =>
        [...incidentKeys.all, scope.userId, id, 'deliveries', deliveryFilters, scope.roles] as const,
    metrics: (scope: QueryScope, filter: IncidentMetricsFilter) =>
        [...incidentKeys.all, scope.userId, 'metrics', filter, scope.roles] as const,
    metricRecords: (scope: QueryScope, filter: IncidentMetricsFilter, asOf: string | undefined, metric: IncidentMetric) =>
        [...incidentKeys.all, scope.userId, 'metric-records', filter, asOf, metric, scope.roles] as const,
    contactIncidents: (scope: QueryScope, contact: string) =>
        [...incidentKeys.all, scope.userId, 'metrics-contact-incidents', contact, scope.roles] as const,
    ticketCandidates: (scope: QueryScope) =>
        ['incident-ticket-candidates', scope.userId, scope.roles] as const,
    areas: (scope: QueryScope) =>
        ['incident-areas', scope.userId, scope.roles] as const,
    owners: (scope: QueryScope) =>
        ['incident-owners', scope.userId, scope.roles] as const,
    studentActive: ['incidents-active'] as const,
    studentDetailRoot: ['incident'] as const,
    studentDetail: (id: string) =>
        [...incidentKeys.studentDetailRoot, id] as const,
};
