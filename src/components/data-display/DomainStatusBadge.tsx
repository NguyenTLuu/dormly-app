import SemanticBadge, { type BadgeTone } from '@/components/ui/SemanticBadge';

type Display = { label: string; tone: BadgeTone };
// Exact canonical values only. Normalization, query state and workflow stay in each feature.
const mappings = {
    ticket: {
        OPEN: { label: 'Open', tone: 'info' },
        IN_PROGRESS: { label: 'In Progress', tone: 'info' },
        RESOLVED: { label: 'Awaiting confirmation', tone: 'warning' },
        CLOSED: { label: 'Closed', tone: 'success' },
        REJECTED: { label: 'Rejected', tone: 'danger' },
    },
    ticketPriority: {
        LOW: { label: 'Low', tone: 'neutral' },
        MEDIUM: { label: 'Medium', tone: 'warning' },
        HIGH: { label: 'High', tone: 'warning' },
        URGENT: { label: 'Urgent', tone: 'danger' },
    },
    document: {
        MISSING: { label: 'Missing', tone: 'neutral' },
        PENDING: { label: 'Pending', tone: 'warning' },
        APPROVED: { label: 'Approved', tone: 'success' },
        REJECTED: { label: 'Rejected', tone: 'danger' },
    },
    invoice: {
        UNPAID: { label: 'Unpaid', tone: 'warning' },
        OVERDUE: { label: 'Overdue', tone: 'danger' },
        PAID: { label: 'Paid', tone: 'success' },
    },
    transfer: {
        PENDING: { label: 'Pending', tone: 'warning' },
        APPROVED: { label: 'Approved', tone: 'success' },
        REJECTED: { label: 'Rejected', tone: 'danger' },
    },
    notificationPriority: {
        Normal: { label: 'Normal', tone: 'info' },
        Important: { label: 'Important', tone: 'warning' },
        Emergency: { label: 'Emergency', tone: 'danger' },
    },
} satisfies Record<string, Record<string, Display>>;

export type BadgeDomain = keyof typeof mappings;
export function domainBadgeDisplay(
    domain: BadgeDomain,
    value?: string | null
): Display {
    const map: Record<string, Display> = mappings[domain];
    return value != null && Object.prototype.hasOwnProperty.call(map, value)
        ? map[value]
        : {
              label:
                  value === undefined || value === null || value === ''
                      ? 'Not recorded'
                      : value,
              tone: 'neutral',
          };
}
export default function DomainStatusBadge({
    domain,
    value,
}: {
    domain: BadgeDomain;
    value?: string | null;
}) {
    return <SemanticBadge {...domainBadgeDisplay(domain, value)} />;
}
