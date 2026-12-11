import { reportDate, vietnamDateTime } from '@/features/reports/report-dates.utils';
import type {
    MetricsFilter,
    MetricsResponse,
    TicketMetric,
} from '@/features/tickets/ticket-insights.types';
export function metricsFilter(
    from: string,
    to: string,
    category: string,
    priority: string
): MetricsFilter {
    const date = (value: string, end = false) =>
        value.includes('T') ? vietnamDateTime(value) : reportDate(value, end);
    const result: MetricsFilter = {
        ...(from.trim() ? { from: date(from.trim()) } : {}),
        ...(to.trim() ? { to: date(to.trim(), true) } : {}),
        ...(category !== 'ALL' ? { category } : {}),
        ...(priority !== 'ALL' ? { priority } : {}),
    };
    if (
        result.from &&
        result.to &&
        Date.parse(result.from) >= Date.parse(result.to)
    )
        throw new Error('End time must be after start time.');
    return result;
}
export function metricSummary(data: MetricsResponse, metric: TicketMetric) {
    const duration =
        metric === 'FIRST_RESPONSE'
            ? data.firstResponse
            : metric === 'FIRST_RESOLUTION'
              ? data.firstResolution
              : metric === 'LATEST_RESOLUTION'
                ? data.latestResolution
                : null;
    if (duration)
        return {
            value:
                duration.medianMinutes == null
                    ? 'No samples'
                    : `${duration.medianMinutes.toFixed(1)} min`,
            detail: `${duration.sampleCount} samples · median`,
        };
    const sla =
        metric === 'RESPONSE_SLA'
            ? data.responseSla
            : metric === 'RESOLUTION_SLA'
              ? data.resolutionSla
              : null;
    const rate =
        sla?.breachRate ??
        (metric === 'TICKET_SLA'
            ? data.ticketSla.breachRate
            : metric === 'REWORK'
              ? data.rework.reworkRate
              : metric === 'CLOSED_REOPEN'
                ? data.closedReopen.reopenRate
                : null);
    if (sla)
        return {
            value:
                rate == null
                    ? 'No eligible records'
                    : `${(rate * 100).toFixed(1)}%`,
            detail: `${sla.breachedCount}/${sla.eligibleCount} breached · ${sla.excludedCount} excluded`,
        };
    if (metric === 'TICKET_SLA')
        return {
            value:
                rate == null
                    ? 'No eligible tickets'
                    : `${(rate * 100).toFixed(1)}%`,
            detail: `${data.ticketSla.breachedTicketCount}/${data.ticketSla.eligibleTicketCount} tickets breached`,
        };
    if (metric === 'REWORK')
        return {
            value:
                rate == null
                    ? 'No eligible tickets'
                    : `${(rate * 100).toFixed(1)}%`,
            detail: `${data.rework.reworkTicketCount}/${data.rework.eligibleTicketCount} tickets required rework`,
        };
    if (metric === 'CLOSED_REOPEN')
        return {
            value:
                rate == null
                    ? 'No eligible tickets'
                    : `${(rate * 100).toFixed(1)}%`,
            detail: `${data.closedReopen.requestedTicketCount}/${data.closedReopen.eligibleTicketCount} tickets requested · ${data.closedReopen.approvedTicketCount}/${data.closedReopen.eligibleTicketCount} approved (${data.closedReopen.approvedReopenRate == null ? 'No eligible tickets' : (100 * data.closedReopen.approvedReopenRate).toFixed(1) + '%'})`,
        };
    if (metric === 'CLOSURE')
        return {
            value: String(data.closure.totalClosures),
            detail: `${data.closure.studentConfirmedCount} confirmed · ${data.closure.autoClosedCount} auto · ${data.closure.adminClosedCount} admin · ${data.closure.unknownCount ?? '—'} unknown`,
        };
    return {
        value: String(data.backlog.openCount + data.backlog.inProgressCount),
        detail: `${data.backlog.unassignedCount} unassigned · ${data.backlog.resolvedAwaitingConfirmationCount} awaiting confirmation · ${data.backlog.closedAwaitingReviewCount} awaiting review`,
    };
}
