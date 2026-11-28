import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const COMMERCE_FILES = [
  '../src/domains/commerce/buyers/buyer.model.js',
  '../src/domains/commerce/buyers/buyer.service.js',
  '../src/domains/commerce/products/product.model.js',
  '../src/domains/commerce/products/product.service.js',
  '../src/domains/commerce/repositories/wishlist.repository.js',
];

describe('Wave 3: Commerce Explicit Column Projections', () => {
  for (const relPath of COMMERCE_FILES) {
    it(`${relPath} contains no SELECT * or RETURNING *`, () => {
      const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
      assert.equal(/SELECT\s+\*/i.test(src), false, `Found SELECT * in ${relPath}`);
      assert.equal(/RETURNING\s+\*/i.test(src), false, `Found RETURNING * in ${relPath}`);
    });
  }
});

