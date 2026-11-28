import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  fetchDashboardStats,
  fetchAdminAnalytics,
} from '../src/domains/identity/admin/adminAnalytics.repository.js';

describe('Wave 2: Identity & Finance Refactors', () => {
  it('adminAnalytics.repository exports fetchDashboardStats and fetchAdminAnalytics', () => {
    assert.equal(typeof fetchDashboardStats, 'function');
    assert.equal(typeof fetchAdminAnalytics, 'function');
  });

  it('LedgerAnchorClient and tokenBlacklist.service have no bare silent catch {} blocks', () => {
    const ledgerSrc = fs.readFileSync(
      new URL('../src/domains/finance/ledger/LedgerAnchorClient.js', import.meta.url),
      'utf8'
    );
    const blacklistSrc = fs.readFileSync(
      new URL('../src/domains/identity/tokens/tokenBlacklist.service.js', import.meta.url),
      'utf8'
    );

    assert.equal(/catch\s*\{\s*\}/.test(ledgerSrc), false);
    assert.equal(/catch\s*\{\s*\}/.test(blacklistSrc), false);
  });
});

