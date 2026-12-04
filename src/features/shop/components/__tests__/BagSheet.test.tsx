import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BagSheet } from '../BagSheet';

const mockBagState = {
  items: [
    {
      product: {
        id: 54,
        name: 'Test Product',
        price: 50,
        sellerId: 10,
        seller: { id: 10, shopName: 'Eris', slug: 'eris', theme: 'dark' },
      },
      quantity: 1,
    },
  ],
  count: 1,
  subtotal: 50,
  serviceCharge: 1,
  isOpen: true,
  open: vi.fn(),
  close: vi.fn(),
  setQuantity: vi.fn(),
  removeProduct: vi.fn(),
  clear: vi.fn(),
};

vi.mock('../../bag/BagContext', () => ({
  useBag: () => mockBagState,
}));

vi.mock('../../bag/useBagCheckout', () => ({
  useBagCheckout: () => ({
    anyPhysical: true,
    hasService: false,
    booking: null,
    isBookingModalOpen: false,
    setIsBookingModalOpen: vi.fn(),
    handleBookingConfirm: vi.fn(),
    handlePhoneSubmit: vi.fn(),
    handleBuyerInfoSubmit: vi.fn(),
    isBuyerModalOpen: false,
    setIsBuyerModalOpen: vi.fn(),
    isProcessingPurchase: false,
    currentPhone: '',
    initialBuyerData: undefined,
    paymentModalData: { isOpen: false, orderNumber: null, invoiceId: null, isGuest: false },
    closePaymentModal: vi.fn(),
    handlePaymentSuccess: vi.fn(),
    handleCancelRetry: vi.fn(),
    initiateDirectPayment: vi.fn(),
    hasRegisteredPaymentNumber: false,
    registeredPaystackPhone: '',
  }),
}));

vi.mock('./usePhoneCheck', () => ({
  usePhoneCheck: () => ({
    phone: '',
    setPhone: vi.fn(),
    error: null,
    doorDeliveryEnabled: false,
    setDoorDeliveryEnabled: vi.fn(),
    setDeliveryLocation: vi.fn(),
    quoteError: null,
    isQuoteLoading: false,
    displayedDeliveryFee: 0,
    displayedCollectionFee: 100,
    displayedTotal: 151,
    validateDoorDelivery: () => true,
    buildDeliveryPayload: () => ({ doorDelivery: false }),
    handleSubmit: vi.fn(),
  }),
}));

vi.mock('@/shared/hooks/useModalBackDismiss', () => ({
  useModalBackDismiss: vi.fn(),
}));

vi.mock('@/features/auth/contexts', () => ({
  useGlobalAuth: () => ({ isAuthenticated: false, user: null, role: null }),
}));

vi.mock('@/features/auth/hooks/useGlobalAuth', () => ({
  useGlobalAuth: () => ({ isAuthenticated: false, user: null, role: null }),
}));

describe('BagSheet iOS scroll lock & overscroll containment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  it('locks html/body scroll while open and restores on unmount, with overscroll-contain on inner scrollers', () => {
    mockBagState.isOpen = true;
    const queryClient = new QueryClient();
    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <BagSheet />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.width).toBe('100%');

    const dialog = screen.getByRole('dialog', { name: 'Your bag' });
    expect(dialog.tagName).toBe('FORM');
    expect(dialog.parentElement?.className).toContain('fixed inset-0');
    expect(dialog.parentElement?.className).toContain('overscroll-none');
    expect(dialog.parentElement?.getAttribute('role')).toBeNull();

    const backdrop = screen.getByRole('button', { name: 'Close bag' });
    expect(backdrop.className).toContain('touch-none');
    expect(backdrop.className).toContain('bg-black/50');

    const scrollableRegions = dialog.querySelectorAll('.overflow-y-auto');
    expect(scrollableRegions.length).toBeGreaterThanOrEqual(2);
    scrollableRegions.forEach((el) => {
      expect(el.className).toContain('overscroll-contain');
    });

    unmount();

    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.position).toBe('');
    expect(document.body.style.top).toBe('');
    expect(document.body.style.width).toBe('');
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('excludes .btn-standard, .btn-white, and .btn-primary from [role="dialog"] theme background/text overrides in app.css', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const appCss = fs.readFileSync(path.join(process.cwd(), 'src/app.css'), 'utf8');

    expect(appCss).toMatch(
      /\[data-theme="light"\]\s+\[role="dialog"\]\s+:is\([\s\S]*?\[class\*="bg-black"\][\s\S]*?\):not\(\.btn-standard\):not\(\.btn-white\):not\(\.btn-primary\)/
    );
    expect(appCss).toMatch(
      /\[data-theme="light"\]\s+\[role="dialog"\]\s+\[class\*="text-white"\][^{]*:not\(\.btn-standard\):not\(\.btn-white\):not\(\.btn-primary\)/
    );
    expect(appCss).toMatch(
      /\[data-theme="dark"\]\s+\[role="dialog"\]\s+:is\([\s\S]*?\[class\*="bg-white\/"\][\s\S]*?\):not\(\.btn-standard\):not\(\.btn-white\):not\(\.btn-primary\)/
    );
  });

  it('resets viewport scroll to (0, 0) on input focusout / keyboard dismiss while BagSheet is open', async () => {
    vi.useFakeTimers();
    try {
      mockBagState.isOpen = true;
      const queryClient = new QueryClient();
      const { unmount } = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <BagSheet />
          </MemoryRouter>
        </QueryClientProvider>
      );

      const scrollSpy = vi.mocked(window.scrollTo);
      scrollSpy.mockClear();

      const phoneInput = screen.getByLabelText('M-Pesa number');
      phoneInput.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

      await vi.advanceTimersByTimeAsync(150);
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);

      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('syncs BagSheet overlay height/top and dialog maxHeight to window.visualViewport on keyboard open and dismiss', () => {
    const listeners: Record<string, Array<() => void>> = {};
    const mockVv = {
      height: 760,
      offsetTop: 0,
      addEventListener: (type: string, cb: () => void) => {
        (listeners[type] ??= []).push(cb);
      },
      removeEventListener: (type: string, cb: () => void) => {
        listeners[type] = (listeners[type] ?? []).filter((fn) => fn !== cb);
      },
    };
    const originalVv = window.visualViewport;
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: mockVv });

    try {
      mockBagState.isOpen = true;
      const queryClient = new QueryClient();
      const { unmount } = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <BagSheet />
          </MemoryRouter>
        </QueryClientProvider>
      );

      const dialog = screen.getByRole('dialog', { name: 'Your bag' });
      const overlay = dialog.parentElement!;

      expect(overlay.style.height).toBe('760px');
      expect(overlay.style.top).toBe('0px');
      expect(dialog.style.maxHeight).toBe(`${Math.round(760 * 0.92)}px`);

      act(() => {
        mockVv.height = 420;
        mockVv.offsetTop = 80;
        listeners.resize?.forEach((cb) => cb());
      });

      expect(overlay.style.height).toBe('420px');
      expect(overlay.style.top).toBe('80px');
      expect(dialog.style.maxHeight).toBe(`${Math.round(420 * 0.92)}px`);

      act(() => {
        mockVv.height = 760;
        mockVv.offsetTop = 0;
        listeners.scroll?.forEach((cb) => cb());
      });

      expect(overlay.style.height).toBe('760px');
      expect(overlay.style.top).toBe('0px');
      expect(dialog.style.maxHeight).toBe(`${Math.round(760 * 0.92)}px`);

      unmount();
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: originalVv });
    }
  });
});
