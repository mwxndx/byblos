import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  createPaystackHttpClient,
  getPaystackAuthHeader,
  toPaystackSubunit,
  fromPaystackSubunit,
} from '../src/infrastructure/providers/paystackHttpBase.js';
import * as paginationUtils from '../src/shared/utils/pagination.utils.js';

describe('Wave 1: Infrastructure & Shared Utilities', () => {
  it('paystackHttpBase converts amounts to/from subunits and validates positive amounts', () => {
    assert.equal(toPaystackSubunit(150.25), 15025);
    assert.equal(fromPaystackSubunit(15025), 150.25);
    assert.throws(() => toPaystackSubunit(0), /Invalid Paystack/i);
    assert.throws(() => toPaystackSubunit(-5), /Invalid Paystack/i);
    assert.throws(() => toPaystackSubunit('abc'), /Invalid Paystack/i);
  });

  it('paystackHttpBase builds Bearer auth header and fails closed when key is missing', () => {
    assert.equal(getPaystackAuthHeader('sk_test_123'), 'Bearer sk_test_123');
    assert.throws(() => getPaystackAuthHeader(''), /secret key not configured/i);
  });

  it('paystackHttpBase creates an axios client with HTTPS baseURL and User-Agent', () => {
    const client = createPaystackHttpClient('https://api.paystack.co');
    assert.equal(client.defaults.baseURL, 'https://api.paystack.co');
    assert.equal(client.defaults.timeout, 30000);
    assert.equal(client.defaults.headers['User-Agent'], 'Byblos/1.1 (Axios)');
  });

  it('pagination.utils exposes clampLimit/clampOffset alongside parsePaginationParams', () => {
    assert.equal(typeof paginationUtils.clampLimit, 'function');
    assert.equal(typeof paginationUtils.clampOffset, 'function');
    assert.deepEqual(paginationUtils.parsePaginationParams({ page: '2', limit: '500' }), {
      page: 2,
      limit: 100,
      offset: 100,
    });
  });
});

