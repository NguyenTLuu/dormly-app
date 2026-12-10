export type InboxPriority = 'Normal' | 'Important' | 'Emergency';

export function parseNotificationPriority(
    value: unknown
): InboxPriority | undefined {
    if (typeof value !== 'string') return undefined;
    switch (value.trim().toUpperCase()) {
        case 'NORMAL':
            return 'Normal';
        case 'IMPORTANT':
            return 'Important';
        case 'EMERGENCY':
            return 'Emergency';
        default:
            return undefined;
    }
}

export function notificationPalette(priority?: InboxPriority) {
    switch (priority) {
        case 'Normal':
            return {
                background: '#EFF6FF',
                border: '#BFDBFE',
                badge: '#DBEAFE',
                color: '#1D4ED8',
                icon: 'notifications-outline' as const,
            };
        case 'Important':
            return {
                background: '#FFFBEB',
                border: '#FDE68A',
                badge: '#FEF3C7',
                color: '#92400E',
                icon: 'alert-circle-outline' as const,
            };
        case 'Emergency':
            return {
                background: '#FEF2F2',
                border: '#FECACA',
                badge: '#FEE2E2',
                color: '#B91C1C',
                icon: 'warning-outline' as const,
            };
        default:
            return {
                background: '#FFFFFF',
                border: '#E2E8F0',
                badge: '#F1F5F9',
                color: '#475569',
                icon: 'notifications-outline' as const,
            };
    }
}

export interface AppInboxItem {
    id: string;
    title: string;
    message: string;
    createdAt: string;
    priority?: InboxPriority;
    incident?: {
        id?: string;
        code?: string;
        status?: string;
        kind?: string;
        readAt: string | null;
    };
}

export function parseInboxEvent(value: unknown): AppInboxItem | null {
    if (!value || typeof value !== 'object') return null;
    const row = value as Record<string, unknown>;
    const time = row.createdAt ?? row.timestamp;
    const metadata =
        row.metadata && typeof row.metadata === 'object'
            ? (row.metadata as Record<string, unknown>)
            : undefined;
    const priority =
        parseNotificationPriority(row.priority) ??
        parseNotificationPriority(metadata?.priority);
    if (
        typeof row.eventId !== 'string' ||
        !row.eventId ||
        row.channel !== 'WEBSOCKET' ||
        typeof row.message !== 'string' ||
        typeof time !== 'string' ||
        !Number.isFinite(Date.parse(time))
    )
        return null;
    return {
        id: row.eventId,
        title:
            typeof row.subject === 'string' && row.subject
                ? row.subject
                : 'Notification',
        message: row.message,
        createdAt: time,
        ...(priority ? { priority } : {}),
    };
}

export function mergeInboxItems(...groups: AppInboxItem[][]): AppInboxItem[] {
    const unique = new Map<string, AppInboxItem>();
    groups.forEach((group) =>
        group.forEach((item) => {
            const priority = item.priority ?? unique.get(item.id)?.priority;
            unique.set(item.id, { ...item, ...(priority ? { priority } : {}) });
        })
    );
    return [...unique.values()].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
}

export function personalInboxItems(
    rows: unknown[],
    email: string
): AppInboxItem[] {
    return rows
        .filter(
            (row) =>
                row &&
                typeof row === 'object' &&
                typeof (row as Record<string, unknown>).recipient ===
                    'string' &&
                String(
                    (row as Record<string, unknown>).recipient
                ).toLowerCase() === email.toLowerCase()
        )
        .map(parseInboxEvent)
        .filter((item): item is AppInboxItem => item !== null);
}

export function parsePersonalInboxItem(value: unknown): AppInboxItem | null {
    if (!value || typeof value !== 'object') return null;
    const row = value as Record<string, unknown>;
    if (
        typeof row.id !== 'string' ||
        !row.id ||
        typeof row.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(row.createdAt))
    )
        return null;
    const optionalString = (field: unknown) =>
        typeof field === 'string' && field.trim() ? field : undefined;
    return {
        id: row.id,
        title: optionalString(row.title) ?? 'Notification',
        message: optionalString(row.message) ?? '',
        createdAt: row.createdAt,
        ...(row.type === 'INCIDENT'
            ? {
                  incident: {
                      id: optionalString(row.incidentId),
                      code: optionalString(row.incidentCode),
                      status: optionalString(row.status),
                      kind: optionalString(row.kind),
                      readAt: optionalString(row.readAt) ?? null,
                  },
              }
            : {}),
    };
}

export function summarizeInboxRead(
    items: AppInboxItem[],
    localReadIds: string[],
    localReady: boolean,
    serverIncidentUnread?: number
) {
    const localReads = new Set(localReadIds);
    const readIds: string[] = [];
    let loadedIncidentUnread = 0;
    let loadedGeneralUnread = 0;
    for (const item of items) {
        if (item.incident) {
            if (item.incident.readAt) readIds.push(item.id);
            else loadedIncidentUnread++;
        } else if (localReads.has(item.id)) {
            readIds.push(item.id);
        } else if (localReady) {
            loadedGeneralUnread++;
        }
    }
    return {
        readIds,
        loadedUnread: loadedGeneralUnread + loadedIncidentUnread,
        unread:
            loadedGeneralUnread +
            (serverIncidentUnread ?? loadedIncidentUnread),
    };
}
