import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { PAYMENT_COLUMNS } from '../src/domains/payments/payments/payment.model.js';

const PAYMENT_FILES = [
  '../src/domains/payments/payments/payment.model.js',
  '../src/domains/payments/payments/PaymentFulfillmentFacade.js',
  '../src/domains/payments/withdrawals/withdrawal.service.js',
];

describe('Wave 5: Payments & Withdrawals Cleanups', () => {
  it('payment.model.js exports PAYMENT_COLUMNS', () => {
    assert.equal(typeof PAYMENT_COLUMNS, 'string');
    assert.ok(PAYMENT_COLUMNS.includes('invoice_id'));
    assert.ok(PAYMENT_COLUMNS.includes('provider_reference'));
  });

  for (const relPath of PAYMENT_FILES) {
    it(`${relPath} contains no SELECT * or RETURNING *`, () => {
      const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
      assert.equal(/SELECT\s+\*/i.test(src), false, `Found SELECT * in ${relPath}`);
      assert.equal(/RETURNING\s+\*/i.test(src), false, `Found RETURNING * in ${relPath}`);
    });
  }

  it('PaymentFulfillmentFacade.js logs rollback failures instead of bare catch {}', () => {
    const src = fs.readFileSync(
      new URL('../src/domains/payments/payments/PaymentFulfillmentFacade.js', import.meta.url),
      'utf8'
    );
    assert.equal(/catch\s*\{\s*\}/.test(src), false);
  });
});

