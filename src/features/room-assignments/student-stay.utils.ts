export function contractLink(value?: string | null): string | null {
    if (!value?.trim()) return null;
    try {
        const url = new URL(value.trim());
        return ['https:', 'http:'].includes(url.protocol) &&
            url.hostname &&
            !url.username &&
            !url.password
            ? url.toString()
            : null;
    } catch {
        return null;
    }
}

const stayDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});
const stayTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});

export function formatStayDateTime(value: string) {
    const date = new Date(value);
    return Number.isFinite(date.getTime())
        ? `${stayTime.format(date)} ${stayDate.format(date)}`
        : 'Not recorded';
}

export function stayStatus(
    stay: { startDate: string; endDate?: string | null },
    now = Date.now()
) {
    const start = Date.parse(stay.startDate),
        end = stay.endDate ? Date.parse(stay.endDate) : Infinity;
    if (
        !Number.isFinite(start) ||
        (stay.endDate && !Number.isFinite(end)) ||
        end < start
    )
        return 'Dates unavailable';
    if (end === start) return 'Cancelled';
    if (start > now) return 'Scheduled';
    return end <= now ? 'Ended' : 'Current';
}

export function stayLocation(
    roomId: string,
    nodes: { id: string; parentId?: string | null; name: string }[]
) {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const room = byId.get(roomId);
    const names: string[] = [];
    const visited = new Set([roomId]);
    let parent = room?.parentId;
    while (parent && !visited.has(parent)) {
        visited.add(parent);
        const node = byId.get(parent);
        if (!node) break;
        names.unshift(node.name);
        parent = node.parentId;
    }
    return {
        room: room?.name || 'Room details unavailable',
        location: names.join(' / '),
    };
}
