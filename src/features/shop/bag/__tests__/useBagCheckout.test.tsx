import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBagCheckout } from '../useBagCheckout';
import type { BagContextValue } from '../BagContext';

const mockCheckBuyerMutateAsync = vi.fn();
const mockInitiateProductMutateAsync = vi.fn();
const mockToast = vi.fn();

vi.mock('@/features/auth/contexts', () => ({
  useGlobalAuth: () => ({ isAuthenticated: false, user: null }),
}));

vi.mock('@/shared/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock('@/features/buyer/hooks/mutations/useBuyerAuthMutations', () => ({
  useCheckBuyerByPhoneMutation: () => ({
    mutateAsync: mockCheckBuyerMutateAsync,
    isPending: false,
  }),
}));

vi.mock('@/features/buyer/hooks/useBuyerPayments', () => ({
  useInitiateProductMutation: () => ({
    mutateAsync: mockInitiateProductMutateAsync,
    isPending: false,
  }),
}));

function makeBag(): BagContextValue {
  return {
    items: [
      {
        product: {
          id: 54,
          name: 'Test Tee',
          price: 1500,
          sellerId: 10,
          seller: { id: 10, shopName: 'Eris', slug: 'eris' },
        } as unknown as BagContextValue['items'][number]['product'],
        quantity: 1,
      },
    ],
    sellerKey: 'eris',
    isOpen: true,
    count: 1,
    subtotal: 1500,
    open: vi.fn(),
    close: vi.fn(),
    toggle: vi.fn(),
    addItem: vi.fn(),
    setQuantity: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  };
}

describe('useBagCheckout guest phone check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens BuyerInfoModal instead of initiating payment with empty email when check-phone returns hasEmail=true without email PII', async () => {
    mockCheckBuyerMutateAsync.mockResolvedValue({
      exists: true,
      buyer: { hasEmail: true },
    });

    const { result } = renderHook(() => useBagCheckout(makeBag()));

    await act(async () => {
      await result.current.handlePhoneSubmit('0712345678');
    });

    expect(mockInitiateProductMutateAsync).not.toHaveBeenCalled();
    expect(result.current.isBuyerModalOpen).toBe(true);
  });
});
