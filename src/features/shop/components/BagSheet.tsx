import { useEffect, useRef, useState, type FocusEvent, type TouchEvent } from 'react';
import { Calendar, ChevronDown, Loader2, MapPin, Minus, Plus, ShoppingBag, Trash2, Truck } from '@/shared/ui/icons';
import { format } from 'date-fns';
import { formatCurrency, getImageUrl } from '@/shared/utils/formatting';
import { Input } from '@/shared/ui/input';
import LocationPicker from '@/shared/components/LocationPicker';
import { BuyerInfoModal } from '@/shared/components/BuyerInfoModal';
import { ServiceBookingModal } from './ServiceBookingModal';
import { PaymentStatusModal } from '@/features/payments/components/PaymentStatusModal';
import { createOptionalBuyerLocation } from '@/infrastructure/location/location';
import { usePhoneCheck } from './usePhoneCheck';
import type { Theme } from '@/features/shop/utils/productCardUtils';
import { useBag } from '../bag/BagContext';
import { useBagCheckout } from '../bag/useBagCheckout';
import { useModalBackDismiss } from '@/shared/hooks/useModalBackDismiss';

const SWIPE_DOWN_DISMISS_PX = 60;

/**
 * The seller-shop bag: a collapsed count bar that expands into the full inline
 * checkout. Only the compact drag header and Pay footer are pinned; items,
 * summary, door delivery, and M-Pesa input share one overscroll-contained
 * scroller so mobile keyboards never trap or obscure form inputs.
 */
export function BagSheet() {
  const bag = useBag();
  useModalBackDismiss(bag.isOpen, bag.close);
  const checkout = useBagCheckout(bag);
  const startY = useRef<number | null>(null);
  const [showPhoneFallback, setShowPhoneFallback] = useState(false);

  const shopName = bag.items[0]?.product.seller?.shopName || 'Shop';
  const theme = (bag.items[0]?.product.seller?.theme as Theme) || 'default';
  const canDoorDeliver = checkout.anyPhysical && !checkout.hasService;

  const phoneCheck = usePhoneCheck({
    isOpen: bag.isOpen,
    onPhoneSubmit: checkout.handlePhoneSubmit,
    isPhysicalProduct: canDoorDeliver,
    isCustomProduct: false,
    purchaseDetails: {
      shopName,
      productName: bag.count > 1 ? `${bag.count} products` : (bag.items[0]?.product.name || 'Your bag'),
      productPrice: bag.subtotal,
    },
    initialPhone: checkout.registeredPaystackPhone,
  });

  const handlePaymentInitiate = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneCheck.doorDeliveryEnabled && !phoneCheck.validateDoorDelivery()) {
      return;
    }

    if (checkout.hasRegisteredPaymentNumber && !showPhoneFallback) {
      void checkout.initiateDirectPayment(undefined, phoneCheck.buildDeliveryPayload()).catch((err) => {
        console.error('[BagSheet] Payment initialization failed:', err);
      });
    } else {
      phoneCheck.handleSubmit(e);
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    startY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (startY.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? startY.current;
    if (endY - startY.current > SWIPE_DOWN_DISMISS_PX) bag.close();
    startY.current = null;
  };

  const handleScrollerFocus = (e: FocusEvent<HTMLDivElement>) => {
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    ) {
      target.scrollIntoView?.({ block: 'nearest' });
    }
  };

  const bagHasItems = bag.count > 0;

  // Lock background html/body scroll via overflow without position:fixed on body
  // so iOS WebKit never freezes visualViewport.offsetTop after keyboard dismiss.
  useEffect(() => {
    if (!bagHasItems || !bag.isOpen) return;

    const savedScrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    let settleTimer: number | undefined;
    const syncViewportOffset = () => {
      // A 1px scroll nudge forces iOS WebKit to re-sync visualViewport.offsetTop
      // immediately even when window.scrollY already equals savedScrollY.
      window.scrollTo(0, savedScrollY + 1);
      window.scrollTo(0, savedScrollY);
    };

    const triggerViewportReset = () => {
      syncViewportOffset();
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(syncViewportOffset, 150);
    };

    const handleFocusOut = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        triggerViewportReset();
      }
    };

    const vv = window.visualViewport;
    let lastVvHeight = vv?.height ?? window.innerHeight;
    const handleViewportResize = () => {
      if (!vv) return;
      if (vv.height > lastVvHeight) {
        triggerViewportReset();
      }
      lastVvHeight = vv.height;
    };

    document.addEventListener('focusout', handleFocusOut);
    vv?.addEventListener('resize', handleViewportResize);

    return () => {
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      document.removeEventListener('focusout', handleFocusOut);
      vv?.removeEventListener('resize', handleViewportResize);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [bagHasItems, bag.isOpen]);

  return (
    <>
      {/* Collapsed footer. */}
      {bagHasItems && !bag.isOpen && (
        <button
          type="button"
          onClick={bag.open}
          aria-label={`View bag, ${bag.count} ${bag.count === 1 ? 'product' : 'products'}`}
          className="fixed inset-x-0 bottom-0 z-40 flex flex-col items-center"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <span className="relative z-10 -mb-4 flex h-9 min-w-9 items-center justify-center rounded-full bg-yellow-400 px-3 text-sm font-semibold text-black shadow-lg">
            {bag.count}
          </span>
          <span
            className="flex w-full items-center justify-center gap-2 rounded-t-3xl border-t px-6 pb-3 pt-5 text-sm font-semibold uppercase tracking-wide shadow-[0_-10px_30px_rgba(0,0,0,0.15)]"
            style={{
              backgroundColor: 'var(--byblos-surface, #ffffff)',
              color: 'var(--byblos-text, #0f0f0e)',
              borderColor: 'var(--byblos-border, rgba(0,0,0,0.1))',
            }}
          >
            <ShoppingBag className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
            Tap to view bag
          </span>
        </button>
      )}

      {/* Expanded inline checkout. */}
      {bagHasItems && bag.isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end overscroll-none">
          <button
            type="button"
            aria-label="Close bag"
            onClick={bag.close}
            className="absolute inset-0 touch-none bg-black/50 backdrop-blur-xs"
          />
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            onSubmit={handlePaymentInitiate}
            className="relative flex max-h-[92dvh] flex-col rounded-t-3xl border-t shadow-2xl"
            style={{
              backgroundColor: 'var(--byblos-surface, #ffffff)',
              color: 'var(--byblos-text, #0f0f0e)',
              borderColor: 'var(--byblos-border, rgba(0,0,0,0.12))',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
          >
            {/* Compact pinned drag header. */}
            <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="shrink-0 cursor-grab px-5 pb-2 pt-2.5">
              <span className="mx-auto block h-1.5 w-10 rounded-full bg-black/20 dark:bg-white/25" />
              <div className="mt-2 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                  <ShoppingBag className="h-4 w-4 text-yellow-500 dark:text-yellow-400" /> Your bag
                </h3>
                <button
                  type="button"
                  onClick={bag.close}
                  aria-label="Collapse bag"
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <ChevronDown className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Single scrollable checkout body: items, summary, delivery, and payment input. */}
            <div
              onFocus={handleScrollerFocus}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-3"
            >
              <ul className="space-y-2">
                {bag.items.map((line) => (
                  <li
                    key={String(line.product.id)}
                    className="flex items-center gap-3 rounded-2xl border p-2"
                    style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.1))' }}
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-black/5 dark:bg-white/10">
                      {(() => {
                        const bagImg = line.product.image_url || (line.product as unknown as { imageUrl?: string }).imageUrl;
                        return bagImg ? (
                          <img src={getImageUrl(bagImg)} alt={line.product.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center opacity-40">
                            <ShoppingBag className="h-4 w-4" />
                          </div>
                        );
                      })()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{line.product.name}</p>
                      <p className="text-xs font-semibold opacity-70">{formatCurrency(Number(line.product.price) || 0)}</p>
                    </div>
                    {!checkout.hasService && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease"
                          onClick={() => bag.setQuantity(line.product.id, line.quantity - 1)}
                          className="relative flex h-7 w-7 items-center justify-center rounded-full border before:absolute before:-inset-1.5 before:content-['']"
                          style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.15))' }}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase"
                          onClick={() => bag.setQuantity(line.product.id, line.quantity + 1)}
                          className="relative flex h-7 w-7 items-center justify-center rounded-full border before:absolute before:-inset-1.5 before:content-['']"
                          style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.15))' }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${line.product.name}`}
                      onClick={() => bag.removeProduct(line.product.id)}
                      className="relative rounded-full p-2 text-red-400 before:absolute before:-inset-1 before:content-[''] hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <dl className="space-y-1 border-y py-3 text-sm" style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.1))' }}>
                <div className="flex justify-between opacity-80">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold tabular-nums">{formatCurrency(bag.subtotal)}</dd>
                </div>
                <div className="flex justify-between opacity-80">
                  <dt>Byblos service charge (2%)</dt>
                  <dd className="font-semibold tabular-nums">{formatCurrency(bag.serviceCharge)}</dd>
                </div>
                {phoneCheck.doorDeliveryEnabled && (
                  <div className="flex justify-between opacity-80">
                    <dt>Delivery fee</dt>
                    <dd className="font-semibold tabular-nums">
                      {phoneCheck.isQuoteLoading ? '…' : formatCurrency(phoneCheck.displayedDeliveryFee)}
                    </dd>
                  </div>
                )}
                {phoneCheck.displayedCollectionFee > 0 && (
                  <>
                    <div className="flex justify-between opacity-80">
                      <dt>Collection fee</dt>
                      <dd className="font-semibold tabular-nums">{formatCurrency(phoneCheck.displayedCollectionFee)}</dd>
                    </div>
                    <div className="pb-0.5 text-[11px] leading-snug opacity-60">
                      Held safely for pickup at Mzigo Ego Hub (Dynamic Mall, Tom Mboya Street, Shop SL 32, Nairobi CBD). Waived with door delivery.
                    </div>
                  </>
                )}
                <div className="flex justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatCurrency(phoneCheck.displayedTotal)}</dd>
                </div>
              </dl>

              {/* Service booking (single service in bag). */}
              {checkout.hasService && (
                <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.12))' }}>
                  <div className="mb-2 flex items-center gap-2 text-sm font-bold">
                    <Calendar className="h-4 w-4 text-yellow-500 dark:text-yellow-400" /> Service booking
                  </div>
                  {checkout.booking ? (
                    <div className="text-xs opacity-80">
                      <p className="font-semibold">
                        {format(checkout.booking.date, 'EEE, d MMM yyyy')} at {checkout.booking.time}
                      </p>
                      <p className="mt-0.5 truncate">{checkout.booking.location}</p>
                    </div>
                  ) : (
                    <p className="text-xs opacity-70">Pick a date, time and location to book this service.</p>
                  )}
                  <button
                    type="button"
                    onClick={() => checkout.setIsBookingModalOpen(true)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/50 px-3 py-1.5 text-xs font-bold text-yellow-600 dark:text-yellow-400"
                  >
                    {checkout.booking ? 'Change booking' : 'Set date, time & location'}
                  </button>
                </div>
              )}

              {/* Door delivery (physical bag) with inline location picker. */}
              {canDoorDeliver && (
                <div className="space-y-3">
                  <label
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
                    style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.12))' }}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Truck className="h-4 w-4 text-yellow-500 dark:text-yellow-400" /> Door delivery
                    </span>
                    <input
                      type="checkbox"
                      checked={phoneCheck.doorDeliveryEnabled}
                      onChange={(e) => phoneCheck.setDoorDeliveryEnabled(e.target.checked)}
                      className="h-4 w-4 accent-yellow-400"
                    />
                  </label>
                  {phoneCheck.doorDeliveryEnabled && (
                    <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.12))' }}>
                      <LocationPicker
                        label="Delivery Location"
                        detailedLabel="Full Delivery Address"
                        placeholder="Search delivery location..."
                        autoPopulate={false}
                        mapClassName="h-44"
                        onLocationChange={(address, coordinates) =>
                          phoneCheck.setDeliveryLocation(createOptionalBuyerLocation(address, coordinates))
                        }
                      />
                      {phoneCheck.quoteError && <p className="mt-2 text-xs font-bold text-red-500">{phoneCheck.quoteError}</p>}
                    </div>
                  )}
                </div>
              )}

              {/* Mobile payment number. */}
              {checkout.hasRegisteredPaymentNumber && !showPhoneFallback ? (
                <div
                  className="space-y-1.5 rounded-2xl border bg-black/5 p-3.5 dark:bg-white/5"
                  style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.12))' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold opacity-70">M-Pesa payment number</span>
                    <button
                      type="button"
                      onClick={() => setShowPhoneFallback(true)}
                      className="text-xs font-bold text-yellow-600 underline-offset-2 hover:underline dark:text-yellow-400"
                    >
                      Change
                    </button>
                  </div>
                  <p className="font-mono text-base font-semibold tracking-wide text-[var(--byblos-text)]">
                    {checkout.registeredPaystackPhone}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="bag-phone" className="text-xs font-bold opacity-70">
                      M-Pesa number
                    </label>
                    {checkout.hasRegisteredPaymentNumber && (
                      <button
                        type="button"
                        onClick={() => setShowPhoneFallback(false)}
                        className="text-xs font-bold text-yellow-600 underline-offset-2 hover:underline dark:text-yellow-400"
                      >
                        Use registered number
                      </button>
                    )}
                  </div>
                  <Input
                    id="bag-phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="e.g. 0712345678"
                    value={phoneCheck.phone}
                    onChange={(e) => phoneCheck.setPhone(e.target.value)}
                    className="h-11 rounded-xl border-[var(--byblos-border,rgba(0,0,0,0.1))] bg-[var(--byblos-surface-soft,rgba(0,0,0,0.03))] text-[var(--byblos-text)]"
                  />
                  {phoneCheck.error && <p className="text-xs font-medium text-red-500">{phoneCheck.error}</p>}
                </div>
              )}

              <p className="flex items-start gap-2 text-[11px] opacity-70">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-500 dark:text-yellow-400" />
                Your money is held in escrow and only released to the seller after you confirm the order.
              </p>
            </div>

            {/* Pinned Pay footer. */}
            <div className="shrink-0 border-t px-5 pb-4 pt-3" style={{ borderColor: 'var(--byblos-border, rgba(0,0,0,0.1))' }}>
              <button
                type="submit"
                disabled={checkout.isProcessingPurchase}
                className="btn-standard flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black shadow-lg transition-transform hover:bg-white/90 active:scale-[0.99] disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-white/90 [data-theme=light]_&:bg-black [data-theme=light]_&:text-white [data-theme=light]_&:hover:bg-black/90"
              >
                {checkout.isProcessingPurchase ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  `Pay ${formatCurrency(phoneCheck.displayedTotal)}`
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Service booking uses the existing flow. */}
      {checkout.hasService && bag.items[0] && (
        <ServiceBookingModal
          product={bag.items[0].product}
          isOpen={checkout.isBookingModalOpen}
          onClose={() => checkout.setIsBookingModalOpen(false)}
          onConfirm={checkout.handleBookingConfirm}
          initialBuyerLocation={null}
        />
      )}

      <BuyerInfoModal
        isOpen={checkout.isBuyerModalOpen}
        onClose={() => checkout.setIsBuyerModalOpen(false)}
        onSubmit={async (buyerInfo) => {
          await checkout.handleBuyerInfoSubmit({
            ...buyerInfo,
            fullName: buyerInfo.fullName || `${buyerInfo.firstName} ${buyerInfo.lastName}`.trim(),
          });
        }}
        isLoading={checkout.isProcessingPurchase}
        theme={theme}
        phoneNumber={checkout.currentPhone}
        initialData={checkout.initialBuyerData}
      />

      <PaymentStatusModal
        {...checkout.paymentModalData}
        onClose={checkout.closePaymentModal}
        onSuccess={checkout.handlePaymentSuccess}
        onCancelRetry={checkout.handleCancelRetry}
      />
    </>
  );
}

export default BagSheet;
