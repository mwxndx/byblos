import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import seoRoutes from '../src/application/routes/seo.routes.js';
import { pool } from '../src/infrastructure/database/database.js';
import cacheService from '../src/shared/utils/cache.service.js';

function requestApp(app, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      const req = http.request(
        { hostname: '127.0.0.1', port, path, method: 'GET', headers },
        (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => { body += chunk; });
          res.on('end', () => {
            server.close(() => resolve({ status: res.statusCode, headers: res.headers, body }));
          });
        }
      );
      req.on('error', (err) => server.close(() => reject(err)));
      req.end();
    });
  });
}

describe('seo.routes.js (dynamic sitemap & host-aware robots.txt)', () => {
  const originalQuery = pool.query;
  const originalCacheGet = cacheService.get;
  const originalCacheSet = cacheService.set;
  const originalFrontendUrl = process.env.FRONTEND_URL;

  afterEach(() => {
    pool.query = originalQuery;
    cacheService.get = originalCacheGet;
    cacheService.set = originalCacheSet;
    process.env.FRONTEND_URL = originalFrontendUrl;
  });

  test('uses seller.slug in /sitemap.xml when present and falls back to encoded shop_name', async () => {
    process.env.FRONTEND_URL = 'https://www.byblosafrica.site';
    cacheService.get = async () => null;
    cacheService.set = async () => {};
    pool.query = async () => ({
      rows: [
        { shop_name: 'Nairobi Threads', slug: 'nairobi-threads', updated_at: new Date('2026-12-01T00:00:00Z') },
        { shop_name: 'Eris Shop', slug: null, updated_at: new Date('2026-12-01T00:00:00Z') },
      ],
    });

    const app = express();
    app.use('/', seoRoutes);

    const res = await requestApp(app, '/sitemap.xml');
    assert.equal(res.status, 200);
    assert.match(res.body, /https:\/\/www\.byblosafrica\.site\/nairobi-threads</);
    assert.match(res.body, /https:\/\/www\.byblosafrica\.site\/Eris%20Shop</);
    assert.doesNotMatch(res.body, /Nairobi%20Threads/);
  });

  test('disallows indexing on api.* host in /robots.txt while allowing public site', async () => {
    process.env.FRONTEND_URL = 'https://www.byblosafrica.site';
    const app = express();
    app.use('/', seoRoutes);

    const apiRes = await requestApp(app, '/robots.txt', { Host: 'api.byblosafrica.site' });
    assert.equal(apiRes.status, 200);
    assert.match(apiRes.body, /Disallow: \//);
    assert.doesNotMatch(apiRes.body, /Allow: \//);

    const webRes = await requestApp(app, '/robots.txt', { Host: 'www.byblosafrica.site' });
    assert.equal(webRes.status, 200);
    assert.match(webRes.body, /Allow: \//);
    assert.match(webRes.body, /Sitemap: https:\/\/www\.byblosafrica\.site\/sitemap\.xml/);
  });
});
