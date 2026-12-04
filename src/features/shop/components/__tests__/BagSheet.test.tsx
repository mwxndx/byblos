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

describe('BagSheet iOS scroll lock & clean sheet layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.position = '';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  it('locks html/body overflow without position:fixed on body, keeps overlay full-viewport, and uses one inner scroller', () => {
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
    expect(document.body.style.position).toBe('');

    const dialog = screen.getByRole('dialog', { name: 'Your bag' });
    expect(dialog.tagName).toBe('FORM');
    const overlay = dialog.parentElement!;
    expect(overlay.className).toContain('fixed inset-0');
    expect(overlay.className).toContain('overscroll-none');
    expect(overlay.getAttribute('role')).toBeNull();
    expect(overlay.style.height).toBe('');
    expect(overlay.style.top).toBe('');

    const backdrop = screen.getByRole('button', { name: 'Close bag' });
    expect(backdrop.className).toContain('touch-none');
    expect(backdrop.className).toContain('bg-black/50');

    const scrollableRegions = dialog.querySelectorAll('.overflow-y-auto');
    expect(scrollableRegions).toHaveLength(1);
    expect(scrollableRegions[0].className).toContain('overscroll-contain');
    expect(scrollableRegions[0].contains(screen.getByLabelText('M-Pesa number'))).toBe(true);
    expect(scrollableRegions[0].contains(screen.getByText('Test Product'))).toBe(true);

    unmount();

    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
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

  it('scrolls focused form inputs into view inside the sheet scroller', () => {
    mockBagState.isOpen = true;
    const queryClient = new QueryClient();
    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <BagSheet />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const phoneInput = screen.getByLabelText('M-Pesa number');
    const scrollIntoViewMock = vi.fn();
    phoneInput.scrollIntoView = scrollIntoViewMock;

    act(() => {
      phoneInput.focus();
    });

    expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'nearest' });

    unmount();
  });

  it('nudges and restores window scroll on input focusout and visualViewport expand to clear iOS viewport offset', async () => {
    vi.useFakeTimers();
    const listeners: Record<string, Array<() => void>> = {};
    const mockVv = {
      height: 420,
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

      const scrollSpy = vi.mocked(window.scrollTo);
      scrollSpy.mockClear();

      const phoneInput = screen.getByLabelText('M-Pesa number');
      phoneInput.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

      expect(scrollSpy).toHaveBeenCalledWith(0, 1);
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);

      scrollSpy.mockClear();
      mockVv.height = 760;
      listeners.resize?.forEach((cb) => cb());

      expect(scrollSpy).toHaveBeenCalledWith(0, 1);
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);

      scrollSpy.mockClear();
      await vi.advanceTimersByTimeAsync(150);
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);

      unmount();
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: originalVv });
      vi.useRealTimers();
    }
  });
});
