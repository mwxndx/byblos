import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('iOS Mobile Input Auto-Zoom Prevention', () => {
  it('forces font-size: 16px on mobile form controls (<768px) in src/app.css', () => {
    const appCssPath = path.join(process.cwd(), 'src/app.css');
    const css = fs.readFileSync(appCssPath, 'utf8');

    expect(css).toMatch(
      /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*?input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\),\s*textarea,\s*select\s*\{[\s\S]*?font-size:\s*16px\s*!important;[\s\S]*?\}\s*\}/
    );
  });
});
