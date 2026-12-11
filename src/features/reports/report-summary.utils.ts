import type { ManagerTicket } from '@/features/tickets/manager-ticket.api';
import type { OperationalInsights } from '@/features/reports/operational-insights.types';
import { vietnamTimeInput } from '@/features/reports/report-dates.utils';

/** Clamp only chart geometry; never replace the displayed source value. */
export function chartRatio(value: number, total: number) {
    if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0)
        return 0;
    return Math.min(1, Math.max(0, value / total));
}

export function reportTicketStatuses(tickets: ManagerTicket[]) {
    const known = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'];
    const extras = [...new Set(tickets.map((ticket) => ticket.status))]
        .filter((status) => !known.includes(status))
        .sort();
    return [...known, ...extras].map((status) => ({
        status,
        count: tickets.filter((ticket) => ticket.status === status).length,
    }));
}

function countOrUnavailable(value: number): number | null {
    return Number.isFinite(value) && value >= 0 ? value : null;
}

export function reportMonthlySeries(data: OperationalInsights) {
    // An optional endpoint can fail independently. Empty operations data must
    // not hide an available overview series; missing months are never invented.
    const source = data.operations?.resolutionTrends?.length
        ? data.operations.resolutionTrends
        : (data.overview?.ticketVolume ?? []);
    return source.map((item) => ({
        month: item.month,
        created: countOrUnavailable(item.created),
        resolved: countOrUnavailable(item.resolved),
    }));
}

const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function ticketResolutionRate(created: number | null, resolved: number | null) {
    return created !== null && created > 0 && resolved !== null
        ? (resolved / created) * 100
        : null;
}

export function reportMonthlyActivity(
    source: ReturnType<typeof reportMonthlySeries>,
    months: 3 | 6 | 12,
    currentMonth = vietnamTimeInput(new Date().toISOString()).slice(0, 7)
) {
    const [year, month] = currentMonth.split('-').map(Number);
    const byMonth = new Map(source.map((item) => [item.month, item]));
    const series = Array.from({ length: months }, (_, index) => {
        const date = new Date(Date.UTC(year, month - months + index, 1));
        const itemYear = date.getUTCFullYear();
        const name = monthNames[date.getUTCMonth()];
        const key = date.toISOString().slice(0, 7);
        // The API's Jan–Dec labels refer to the current year only.
        const item =
            byMonth.get(key) ??
            (itemYear === year ? byMonth.get(name) : undefined);
        const created = item?.created ?? null;
        const resolved = item?.resolved ?? null;
        return {
            month: `${name} ${itemYear}`,
            created,
            resolved,
            rate: ticketResolutionRate(created, resolved),
        };
    });
    const total = (key: 'created' | 'resolved') => {
        const reported = series.flatMap((item) => item[key] ?? []);
        return {
            value: reported.length
                ? reported.reduce((sum, count) => sum + count, 0)
                : null,
            reportedMonths: reported.length,
        };
    };
    const created = total('created');
    const resolved = total('resolved');
    const complete =
        created.reportedMonths === months && resolved.reportedMonths === months;
    return {
        series,
        created,
        resolved,
        rate: complete ? ticketResolutionRate(created.value, resolved.value) : null,
    };
}

export function reportLabel(value: string) {
    return value
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
