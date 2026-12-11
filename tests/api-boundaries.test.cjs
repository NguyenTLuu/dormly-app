const assert = require('node:assert/strict');
const { test } = require('node:test');
const { AxiosError } = require('axios');
const { apiResult } = require('../src/services/api/apiResult.ts');
const { apiErrorBody } = require('../src/services/api/apiError.ts');

test('API envelope exposes the original result including falsy values and page metadata', () => {
    const page = { content: [], number: 2, last: true };
    for (const result of [page, null, 0, false, '']) {
        assert.strictEqual(apiResult({ code: 200, message: 'OK', result }), result);
    }
});

test('API error extraction preserves the server body for feature-specific fallback handling', () => {
    const body = { message: '', errorCode: 'CONFLICT', result: { id: 'current' } };
    const response = { status: 409, data: body };
    assert.strictEqual(apiErrorBody(new AxiosError('', undefined, undefined, undefined, response)), body);
    assert.equal(apiErrorBody(new AxiosError('Network error')), undefined);
    assert.equal(apiErrorBody({ response }), undefined);
});
