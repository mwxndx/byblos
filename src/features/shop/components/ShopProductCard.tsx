import { useState, useMemo, type MouseEvent } from 'react';
import { ChevronLeft, ChevronRight, Heart, Image as ImageIcon, Info, Package, X } from '@/shared/ui/icons';
import { Card } from '@/shared/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import type { Product } from '@/shared/types';
import { cn, formatCurrency, getImageUrl } from '@/shared/utils/formatting';
import { getProductCardThemeVars, getProductFlags, type ProductWithApiFields, type Theme } from '@/features/shop/utils/productCardUtils';
import { useWishlist } from '@/features/shop/wishlist/useWishlist';
import { useIsProductWishlisted } from '@/features/shop/wishlist/wishlistStore';

interface ShopProductCardProps {
  product: Product;
  /** Tap the card body — add to bag (shop) or go to the shop with it pre-added (wishlist). */
  onTap: () => void;
  /** Shop context: the product is already in the bag → show the remove (x) control. */
  inBag?: boolean;
  onRemoveFromBag?: () => void;
  /** Wishlist context: a filled heart that removes the item from the wishlist. */
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  isReadOnly?: boolean;
}

/**
 * Minimal product card (spec §17): image, product name, price, description, and images button.
 * The card surface follows the app's clean dark/light theme, and the name, price, and the
 * image/description icons use the app's theme-aware label colour (text-label: near-black in light,
 * near-white in dark), staying crisp and readable across all views.
 */
export function ShopProductCard({
  product,
  onTap,
  inBag = false,
  onRemoveFromBag,
  isWishlisted,
  onToggleWishlist,
  isReadOnly = false,
}: Readonly<ShopProductCardProps>) {
  const [showImages, setShowImages] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const { addToWishlist, removeFromWishlist } = useWishlist();
  const isAutoWishlisted = useIsProductWishlisted(product.id);
  const wishlisted = isWishlisted !== undefined ? isWishlisted : isAutoWishlisted;

  const handleToggleWishlistClick = (e: MouseEvent) => {
    stop(e);
    if (onToggleWishlist) {
      onToggleWishlist();
    } else if (wishlisted) {
      removeFromWishlist(String(product.id));
    } else {
      addToWishlist(product);
    }
  };

  const { isSold } = getProductFlags(product as unknown as ProductWithApiFields);
  const rawImage = product.image_url || (product as unknown as { imageUrl?: string }).imageUrl || '';
  const image = rawImage ? getImageUrl(rawImage) : null;
  const theme = (product.seller?.theme as Theme) || 'default';
  const themeVars = getProductCardThemeVars(theme);

  // Extract all images array memoized to avoid recalculating on each render tick
  const productImages = useMemo(() => {
    const list: string[] = [];
    if (rawImage) {
      list.push(getImageUrl(rawImage));
    }
    const rawImages = (product as unknown as { images?: unknown }).images;
    if (Array.isArray(rawImages)) {
      rawImages.forEach((img) => {
        if (typeof img === 'string' && img.trim()) {
          const fullUrl = getImageUrl(img);
          if (!list.includes(fullUrl)) list.push(fullUrl);
        }
      });
    } else if (typeof rawImages === 'string' && rawImages.trim()) {
      try {
        const parsed = JSON.parse(rawImages);
        if (Array.isArray(parsed)) {
          parsed.forEach((img) => {
            if (typeof img === 'string' && img.trim()) {
              const fullUrl = getImageUrl(img);
              if (!list.includes(fullUrl)) list.push(fullUrl);
            }
          });
        }
      } catch {
        // ignore
      }
    }
    return list;
  }, [rawImage, product]);

  const stop = (e: MouseEvent) => e.stopPropagation();

  return (
    <>
      <Card
        role="button"
        tabIndex={isSold ? -1 : 0}
        aria-label={isSold ? `${product.name} — sold` : isReadOnly ? product.name : `Add ${product.name} to bag`}
        aria-disabled={isSold}
        onClick={isSold ? undefined : onTap}
        onKeyDown={(e) => {
          if (isSold) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); }
        }}
        style={{
          ...themeVars,
          backgroundColor: 'var(--product-card-bg, var(--byblos-bg, #ffffff))',
          color: 'var(--product-card-text, var(--byblos-text, #0f0f0e))',
          borderColor: 'var(--product-card-border, transparent)',
        }}
        className={cn(
          'product-card-item group relative flex h-full flex-col overflow-hidden rounded-xl border border-transparent transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-300 sm:rounded-2xl',
          'shadow-[0_4px_16px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45),0_1px_2px_rgba(255,255,255,0.05)]',
          isSold
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_16px_36px_-6px_rgba(0,0,0,0.14),0_6px_16px_-4px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_20px_42px_-8px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.12)] active:translate-y-0 active:scale-[0.99]',
          inBag && 'ring-2 ring-[var(--product-card-accent,#f5c518)]',
        )}
      >
        {/* Image — full width, flush to the top. */}
        <div className="relative aspect-square w-full overflow-hidden bg-black/5 dark:bg-black/20 select-none flex items-center justify-center">
          {image ? (
            <img
              src={image}
              alt={product.name}
              className="pointer-events-none relative z-0 h-full w-full object-contain"
              loading="lazy"
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center opacity-40"><Package className="h-8 w-8" /></div>
          )}

          {/* Sleek horizontal watermark banner running across the center */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center py-1 bg-black/21 backdrop-blur-[1px]">
            <p className="w-full text-center text-[10px] sm:text-xs font-normal uppercase tracking-wider text-white/48 drop-shadow-md truncate px-2 select-none">
              @{product.seller?.shopName || product.seller?.fullName || 'Shop'} • Byblos
            </p>
          </div>

          {isSold && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55">
              <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-900">Sold</span>
            </div>
          )}

          {/* Heart button — top right on all products (hidden in creator read-only preview) */}
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleToggleWishlistClick}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={cn(
                'absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-[transform,background-color,color,box-shadow] duration-200 hover:scale-110 active:scale-95 before:absolute before:-inset-1.5 before:content-[\'\']',
                wishlisted
                  ? 'bg-white/95 text-red-500 shadow-md dark:bg-zinc-900/90'
                  : 'bg-white/90 text-slate-400 hover:text-slate-600 dark:bg-black/60 dark:text-zinc-400 dark:hover:text-zinc-200 border border-black/5 dark:border-white/10'
              )}
            >
              <Heart
                className={cn(
                  'h-4 w-4 transition-colors duration-200',
                  wishlisted
                    ? 'fill-red-500 text-red-500'
                    : 'fill-slate-400/20 text-slate-400 dark:text-zinc-400'
                )}
              />
            </button>
          )}

          {inBag && onRemoveFromBag && (
            <button
              type="button"
              onClick={(e) => { stop(e); onRemoveFromBag(); }}
              aria-label={`Remove ${product.name} from bag`}
              className="absolute left-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-sm backdrop-blur-sm transition hover:scale-110"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Name, price, description & images buttons — theme-aware label colour (black/white by light/dark). */}
        <div className="flex flex-1 flex-col justify-between gap-2 p-3 sm:p-3.5 min-h-[96px] sm:min-h-[108px]">
          {/* Product name on left, image icon to the right */}
          <div className="flex items-center justify-between gap-2">
            <h3
              className="min-w-0 flex-1 truncate text-xs font-normal tracking-tight text-label sm:text-sm"
              title={product.name}
            >
              {product.name}
            </h3>

            <button
              type="button"
              onClick={(e) => { stop(e); setActiveImageIndex(0); setShowImages(true); }}
              aria-label={`View ${product.name} images`}
              className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 active:scale-95 transition-[transform,background-color] text-label shrink-0 before:absolute before:-inset-1.5 before:content-['']"
            >
              <ImageIcon className="h-4.5 w-4.5 sm:h-5 sm:w-5 shrink-0" />
            </button>
          </div>

          {/* Price on left, description icon with popover on right */}
          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <p className="text-sm font-normal tabular-nums text-label sm:text-base">
              {formatCurrency(product.price)}
            </p>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={stop}
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  aria-label={`View ${product.name} description`}
                  title="View description"
                  className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 active:scale-95 transition-[transform,background-color] text-label shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent,#f5c518)] before:absolute before:-inset-1.5 before:content-['']"
                >
                  <Info className="h-4.5 w-4.5 sm:h-5 sm:w-5 shrink-0" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                role="dialog"
                aria-label={`${product.name} description`}
                align="end"
                disableAnimation
                className="w-72 sm:w-80 p-3.5 text-xs leading-relaxed text-slate-700 dark:text-white/90 shadow-xl rounded-xl z-50 bg-white dark:bg-surface-1 border border-slate-200 dark:border-white/10"
                onClick={stop}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <p className="whitespace-pre-line text-slate-900 dark:text-white font-normal">
                  {product.description?.trim() || 'No description provided for this product.'}
                </p>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </Card>

      {/* Compact borderless image viewer — preserves real proportions without covering the full screen */}
      <div
        onClick={stop}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Dialog open={showImages} onOpenChange={setShowImages}>
          <DialogContent
            disableAnimation
            hideCloseButton
            overlayClassName="bg-black/25 backdrop-blur-none cursor-pointer"
            onOverlayClick={(e) => {
              stop(e);
              setShowImages(false);
            }}
            aria-label={`${product.name} images`}
            className="w-[92vw] max-w-[92vw] sm:max-w-xl max-h-[85vh] max-h-[85dvh] p-0 gap-0 border-0 bg-transparent shadow-none overflow-hidden select-none"
          >
            <DialogTitle className="sr-only">{product.name} images</DialogTitle>
            <DialogDescription className="sr-only">
              Preview images for {product.name}
            </DialogDescription>

            <div className="relative w-full flex items-center justify-center overflow-hidden rounded-xl">
              {/* Close button inside the image */}
              <button
                type="button"
                onClick={(e) => { stop(e); setShowImages(false); }}
                aria-label="Close"
                className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 before:absolute before:-inset-1.5 before:content-['']"
              >
                <X className="h-4 w-4" />
              </button>

              {productImages.length > 0 ? (
                <img
                  src={productImages[activeImageIndex]}
                  alt={`${product.name} - image ${activeImageIndex + 1}`}
                  className="w-full h-auto max-h-[80vh] max-h-[80dvh] object-contain select-none rounded-xl shadow-2xl"
                  decoding="async"
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center rounded-xl bg-surface-1 text-label-3">
                  <Package className="h-12 w-12" />
                </div>
              )}

              {/* Navigation buttons if multiple images */}
              {productImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      stop(e);
                      setActiveImageIndex((prev) => (prev === 0 ? productImages.length - 1 : prev - 1));
                    }}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-md transition-[transform,background-color] hover:scale-105 hover:bg-black/80 active:scale-95"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      stop(e);
                      setActiveImageIndex((prev) => (prev === productImages.length - 1 ? 0 : prev + 1));
                    }}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-md transition-[transform,background-color] hover:scale-105 hover:bg-black/80 active:scale-95"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Subtle bottom indicator dots */}
                  <div className="absolute bottom-2 inset-x-0 z-20 flex items-center justify-center gap-1.5 pointer-events-auto">
                    {productImages.map((imgUrl, idx) => (
                      <button
                        key={`dot-${product.id}-${imgUrl || idx}`}
                        type="button"
                        aria-label={`Go to image ${idx + 1}`}
                        onClick={(e) => {
                          stop(e);
                          setActiveImageIndex(idx);
                        }}
                        className={cn(
                          "h-2 rounded-full transition-[width,background-color] duration-200",
                          activeImageIndex === idx
                            ? "w-5 bg-white shadow"
                            : "w-2 bg-white/45 hover:bg-white/75"
                        )}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}

export default ShopProductCard;
