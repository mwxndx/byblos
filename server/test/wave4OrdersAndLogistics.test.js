import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { PRODUCT_ORDER_COLUMNS } from '../src/domains/orders/order/order.model.js';

const ORDER_FILES = [
  '../src/domains/orders/order/orderCancellation.service.js',
  '../src/domains/orders/order/orderFulfillmentTransition.service.js',
  '../src/domains/orders/order/orderReversalHelper.js',
];

describe('Wave 4: Orders & Logistics Cleanups', () => {
  it('order.model.js exports PRODUCT_ORDER_COLUMNS', () => {
    assert.equal(typeof PRODUCT_ORDER_COLUMNS, 'string');
    assert.ok(PRODUCT_ORDER_COLUMNS.includes('order_number'));
    assert.ok(PRODUCT_ORDER_COLUMNS.includes('seller_payout_amount'));
  });

  for (const relPath of ORDER_FILES) {
    it(`${relPath} contains no SELECT * or RETURNING *`, () => {
      const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
      assert.equal(/SELECT\s+\*/i.test(src), false, `Found SELECT * in ${relPath}`);
      assert.equal(/RETURNING\s+\*/i.test(src), false, `Found RETURNING * in ${relPath}`);
    });
  }

  it('orderPredicates.js logs sequence creation fallback instead of bare catch {}', () => {
    const src = fs.readFileSync(
      new URL('../src/domains/orders/order/orderPredicates.js', import.meta.url),
      'utf8'
    );
    assert.equal(/catch\s*\{\s*(?:\/\/[^\n]*\s*)*\}/.test(src), false);
  });
});

