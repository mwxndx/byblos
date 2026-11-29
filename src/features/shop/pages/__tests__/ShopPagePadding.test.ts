import { describe, it, expect } from 'vitest';
import { getShopMainBottomPaddingClass } from '../../utils/shopPage.shared';

describe('getShopMainBottomPaddingClass', () => {
  it('uses compact padding in creator preview mode', () => {
    expect(getShopMainBottomPaddingClass(true, 0)).toBe('pb-6 sm:pb-8');
    expect(getShopMainBottomPaddingClass(true, 3)).toBe('pb-6 sm:pb-8');
  });

  it('uses compact safe-area padding when the bag is empty (no floating BagSheet)', () => {
    expect(getShopMainBottomPaddingClass(false, 0)).toBe(
      'pb-[calc(1.5rem+var(--sab,env(safe-area-inset-bottom,0px)))]'
    );
  });

  it('reserves 6rem + safe-area clearance when the bag has items', () => {
    expect(getShopMainBottomPaddingClass(false, 1)).toBe(
      'pb-[calc(6rem+var(--sab,env(safe-area-inset-bottom,0px)))]'
    );
  });
});
