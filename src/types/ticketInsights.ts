export const metricNames = {
    FIRST_RESPONSE: 'First response',
    FIRST_RESOLUTION: 'First resolution',
    LATEST_RESOLUTION: 'Latest resolution',
    RESPONSE_SLA: 'Response SLA',
    RESOLUTION_SLA: 'Resolution SLA',
    TICKET_SLA: 'Ticket SLA',
    REWORK: 'Rework',
    CLOSED_REOPEN: 'Reopening',
    CLOSURE: 'Closures',
    BACKLOG: 'Backlog',
} as const;
export type TicketMetric = keyof typeof metricNames;
export interface MetricsFilter {
    from?: string;
    to?: string;
    category?: string;
    priority?: string;
}
export interface MetricsResponse {
    asOf: string;
    timezone: string;
    firstResponse: DurationMetric;
    firstResolution: DurationMetric;
    latestResolution: DurationMetric;
    responseSla: SlaMetric;
    resolutionSla: SlaMetric;
    ticketSla: {
        breachRate: number | null;
        eligibleTicketCount: number;
        breachedTicketCount: number;
    };
    rework: {
        reworkRate: number | null;
        eligibleTicketCount: number;
        reworkTicketCount: number;
    };
    closedReopen: {
        reopenRate: number | null;
        eligibleClosureCount: number;
        reopenRequestCount: number;
        pendingCount: number;
        approvedCount: number;
        rejectedCount: number;
    };
    closure: {
        totalClosures: number;
        studentConfirmedCount: number;
        autoClosedCount: number;
        adminClosedCount: number;
    };
    backlog: {
        openCount: number;
        inProgressCount: number;
        unassignedCount: number;
        resolvedAwaitingConfirmationCount: number;
        closedAwaitingReviewCount: number;
    };
}
interface DurationMetric {
    medianMinutes: number | null;
    sampleCount: number;
}
interface SlaMetric {
    breachRate: number | null;
    eligibleCount: number;
    breachedCount: number;
    excludedCount: number;
}
export interface MetricRecord {
    ticketId: string;
    ticketCode: string;
    cycleId?: string | null;
    closureId?: string | null;
    createdAt?: string | null;
    openedAt?: string | null;
    respondedAt?: string | null;
    resolvedAt?: string | null;
    closedAt?: string | null;
    baselineDueAt?: string | null;
    calculatedValue: number | null;
    included: boolean;
    exclusionReason?: string | null;
    breached: boolean;
}
