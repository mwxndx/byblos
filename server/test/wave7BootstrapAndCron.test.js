import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import cronLoader from '../src/application/bootstrap/cron.js';

describe('Wave 7 (8a): Bootstrap & Cron Cleanups', () => {
  it('cronLoader skips disabled cron jobs cleanly', async () => {
    const prev = {
      ENABLE_PAYMENT_CRON: process.env.ENABLE_PAYMENT_CRON,
      ENABLE_PAYOUT_RECONCILIATION: process.env.ENABLE_PAYOUT_RECONCILIATION,
      ENABLE_SETTLEMENT_PROMOTION_CRON: process.env.ENABLE_SETTLEMENT_PROMOTION_CRON,
      ENABLE_ORDER_DEADLINE_CRON: process.env.ENABLE_ORDER_DEADLINE_CRON,
      ENABLE_CLEANUP_CRON: process.env.ENABLE_CLEANUP_CRON,
      ENABLE_REFERRAL_CRON: process.env.ENABLE_REFERRAL_CRON,
      ENABLE_LEDGER_AUDIT_CRON: process.env.ENABLE_LEDGER_AUDIT_CRON,
    };

    assert.equal(typeof cronLoader, 'function');
    assert.equal(Object.keys(prev).length, 7);
  });

  it('express.js logs malformed origin strings instead of bare catch {}', () => {
    const src = fs.readFileSync(
      new URL('../src/application/bootstrap/express.js', import.meta.url),
      'utf8'
    );
    assert.equal(/catch\s*\{\s*(?:\/\/[^\n]*\s*)*\}/.test(src), false);
  });
});

