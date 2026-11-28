import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import * as publicOrderStatusRepository from '../src/domains/orders/repositories/publicOrderStatus.repository.js';

describe('Wave 7 (8d): Application Controllers & Routes Cleanups', () => {
  it('public.controller.js contains no direct pool.query or database.js import', () => {
    const src = fs.readFileSync(
      new URL('../src/application/controllers/public.controller.js', import.meta.url),
      'utf8'
    );
    assert.equal(src.includes('infrastructure/database/database.js'), false);
    assert.equal(/\bpool\.query\b/.test(src), false);
  });

  it('publicOrderStatus.repository exports extracted public-order helpers', () => {
    assert.equal(typeof publicOrderStatusRepository.findAndAttachVerifiedBuyerForAutoLogin, 'function');
    assert.equal(typeof publicOrderStatusRepository.findDigitalOrderItems, 'function');
    assert.equal(typeof publicOrderStatusRepository.markPendingPaymentCancelledByBuyer, 'function');
  });

  it('refreshToken.routes.js and seo.routes.js have no bare catch {} blocks', () => {
    const refreshSrc = fs.readFileSync(
      new URL('../src/application/routes/refreshToken.routes.js', import.meta.url),
      'utf8'
    );
    const seoSrc = fs.readFileSync(
      new URL('../src/application/routes/seo.routes.js', import.meta.url),
      'utf8'
    );
    assert.equal(/catch\s*\{\s*(?:\/\/[^\n]*\s*)*\}/.test(refreshSrc), false);
    assert.equal(/catch\s*\{\s*return\s+res\.status\(500\)/m.test(seoSrc), false);
  });
});

