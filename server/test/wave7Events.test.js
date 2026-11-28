import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

describe('Wave 7 (8b): Application Events Cleanups', () => {
  it('outboxRepository.js uses explicit OUTBOX_COLUMNS instead of RETURNING * or RETURNING eo.*', () => {
    const src = fs.readFileSync(
      new URL('../src/application/events/outboxRepository.js', import.meta.url),
      'utf8'
    );
    assert.equal(/RETURNING\s+(?:eo\.)?\*/i.test(src), false);
    assert.ok(src.includes('OUTBOX_COLUMNS'));
  });

  it('recipientDelivery.js and eventDispatcher.js log errors instead of silent catch {}', () => {
    const recipientSrc = fs.readFileSync(
      new URL('../src/application/events/recipientDelivery.js', import.meta.url),
      'utf8'
    );
    const dispatcherSrc = fs.readFileSync(
      new URL('../src/application/events/eventDispatcher.js', import.meta.url),
      'utf8'
    );
    assert.equal(/\.catch\(\s*\(\)\s*=>\s*\{\s*\}\s*\)/.test(recipientSrc), false);
    assert.equal(/catch\s*\{\s*return\s+/m.test(dispatcherSrc), false);
  });
});

