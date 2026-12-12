// Retain old bookmarks without ever resolving a sample record or changing data.
export function legacyTicketDestination(type: unknown, id: unknown) {
    const validId =
        typeof id === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            id
        );
    if (validId && (type === 'transfer' || type === 'transfers')) {
        return {
            pathname: '/operations/details/transfer/[id]' as const,
            params: { id },
        };
    }
    if (
        validId &&
        [
            'issue',
            'issues',
            'complaint',
            'complaints',
            'ticket',
            'tickets',
        ].includes(String(type))
    ) {
        return {
            pathname: '/operations/ticket/[id]' as const,
            params: { id },
        };
    }
    return { pathname: '/operations/requests' as const };
}
