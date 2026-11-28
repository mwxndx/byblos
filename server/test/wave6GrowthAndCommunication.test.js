import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

describe('Wave 6: Growth & Communication Explicit Column Projections', () => {
  it('creator.service.js contains no SELECT * or RETURNING *', () => {
    const src = fs.readFileSync(
      new URL('../src/domains/growth/creators/creator.service.js', import.meta.url),
      'utf8'
    );
    assert.equal(/SELECT\s+\*/i.test(src), false, 'Found SELECT * in creator.service.js');
    assert.equal(/RETURNING\s+\*/i.test(src), false, 'Found RETURNING * in creator.service.js');
  });
});

