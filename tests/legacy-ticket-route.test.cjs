const { test } = require('node:test');
const assert = require('node:assert/strict');
const { legacyTicketDestination } = require('../src/utils/legacy-ticket-route.ts');
const id = '1f0409c0-2ed1-4ccf-bcda-b469cf0af982';

test('old issue and complaint bookmarks open the shared API ticket screen with the same server ID', () => {
    for (const type of ['issue', 'issues', 'complaint', 'complaints', 'ticket', 'tickets']) {
        assert.deepEqual(legacyTicketDestination(type, id), { pathname: '/operations/ticket/[id]', params: { id } });
    }
});
test('old transfer bookmarks open the live transfer review screen rather than a ticket', () => {
    for (const type of ['transfer', 'transfers']) {
        assert.deepEqual(legacyTicketDestination(type, id), { pathname: '/operations/details/transfer/[id]', params: { id } });
    }
});
test('sample, missing, malformed and ambiguous IDs return to Requests without attempting API detail', () => {
    for (const value of ['ISS-1042', 'CMP-2204', 'TRF-1001', '', undefined, [id], '../other', id + '?id=other']) {
        assert.deepEqual(legacyTicketDestination('issue', value), { pathname: '/operations/requests' });
    }
    assert.deepEqual(legacyTicketDestination('unknown', id), { pathname: '/operations/requests' });
});
