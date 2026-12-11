import type { MetricsResponse, TicketMetric } from '@/features/tickets/ticket-insights.types';

export interface MetricPlot {
    fraction: number | null;
    color: string;
    note: string;
    segments?: { label: string; count: number; color: string }[];
}

/** Plot actual aggregates only; a missing sample must never become a zero bar. */
export function metricPlot(
    data: MetricsResponse,
    metric: TicketMetric
): MetricPlot {
    const rate =
        metric === 'TICKET_SLA'
            ? data.ticketSla.breachRate
            : metric === 'RESPONSE_SLA'
              ? data.responseSla.breachRate
              : metric === 'RESOLUTION_SLA'
                ? data.resolutionSla.breachRate
                : metric === 'REWORK'
                  ? data.rework.reworkRate
                  : metric === 'CLOSED_REOPEN'
                    ? data.closedReopen.reopenRate
                    : undefined;
    if (rate !== undefined)
        return {
            fraction: rate == null ? null : Math.min(1, Math.max(0, rate)),
            color: rate == null ? '#94A3B8' : rate > 0 ? '#B45309' : '#047857',
            note:
                rate == null
                    ? 'No samples'
                    : metric === 'TICKET_SLA'
                      ? data.ticketSla.breachedTicketCount +
                        '/' +
                        data.ticketSla.eligibleTicketCount +
                        ' tickets'
                      : metric === 'RESPONSE_SLA'
                        ? data.responseSla.breachedCount +
                          '/' +
                          data.responseSla.eligibleCount +
                          ' responses'
                        : metric === 'RESOLUTION_SLA'
                          ? data.resolutionSla.breachedCount +
                            '/' +
                            data.resolutionSla.eligibleCount +
                            ' cycles'
                          : metric === 'REWORK'
                            ? data.rework.reworkTicketCount +
                              '/' +
                              data.rework.eligibleTicketCount +
                              ' tickets'
                            : data.closedReopen.requestedTicketCount +
                              '/' +
                              data.closedReopen.eligibleTicketCount +
                              ' tickets',
        };
    const durations = {
        FIRST_RESPONSE: data.firstResponse,
        FIRST_RESOLUTION: data.firstResolution,
        LATEST_RESOLUTION: data.latestResolution,
    };
    if (metric in durations) {
        const value = durations[metric as keyof typeof durations];
        const max = Math.max(
            0,
            ...Object.values(durations).map((item) => item.medianMinutes ?? 0)
        );
        return {
            fraction:
                value.medianMinutes == null
                    ? null
                    : max > 0
                      ? Math.min(1, Math.max(0, value.medianMinutes / max))
                      : 0,
            color: '#2563EB',
            note:
                value.medianMinutes == null
                    ? 'No samples'
                    : `${value.sampleCount} samples`,
        };
    }
    const segments =
        metric === 'CLOSURE'
            ? [
                  {
                      label: 'Confirmed',
                      count: data.closure.studentConfirmedCount,
                      color: '#047857',
                  },
                  {
                      label: 'Automatic',
                      count: data.closure.autoClosedCount,
                      color: '#B45309',
                  },
                  ...(data.closure.unknownCount == null
                      ? []
                      : [
                            {
                                label: 'Unknown',
                                count: data.closure.unknownCount,
                                color: '#64748B',
                            },
                        ]),
                  {
                      label: 'Admin',
                      count: data.closure.adminClosedCount,
                      color: '#2563EB',
                  },
              ]
            : [
                  {
                      label: 'Open',
                      count: data.backlog.openCount,
                      color: '#2563EB',
                  },
                  {
                      label: 'In progress',
                      count: data.backlog.inProgressCount,
                      color: '#B45309',
                  },
              ];
    return {
        fraction: null,
        color: '#2563EB',
        note: 'Recorded tickets',
        segments,
    };
}
