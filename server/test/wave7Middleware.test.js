import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

describe('Wave 7 (8c): Application Middleware Cleanups', () => {
  it('upload.js has no dead __dirname/__filename variables and no bare catch {}', () => {
    const src = fs.readFileSync(
      new URL('../src/application/middleware/upload.js', import.meta.url),
      'utf8'
    );
    assert.equal(src.includes('__dirname'), false);
    assert.equal(src.includes('__filename'), false);
    assert.equal(/catch\s*\{\s*(?:\/\/[^\n]*\s*)*\}/.test(src), false);
  });

  it('paystackWebhookSecurity.js and socialCrawlerSeo.js log fallback errors instead of bare catch {}', () => {
    const webhookSrc = fs.readFileSync(
      new URL('../src/application/middleware/paystackWebhookSecurity.js', import.meta.url),
      'utf8'
    );
    const seoSrc = fs.readFileSync(
      new URL('../src/application/middleware/socialCrawlerSeo.js', import.meta.url),
      'utf8'
    );
    assert.equal(/catch\s*\{\s*(?:\/\/[^\n]*\s*)*redisClient\s*=\s*null;/m.test(webhookSrc), false);
    assert.equal(/catch\s*\{\s*return\s+next\(\);/m.test(seoSrc), false);
  });
});

