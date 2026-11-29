import { Link, useLocation, useParams } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Loader2, Store, Package, ExternalLink, Sparkles, AlertCircle } from '@/shared/ui/icons';
import { cn, getImageUrl } from '@/shared/utils/formatting';
import { AppHeader } from '@/shared/ui/AppHeader';
import { BagProvider, useBag } from '@/features/shop/bag/BagContext';
import { BagSheet } from '@/features/shop/components/BagSheet';
import { ShopBagProductCard } from '@/features/shop/components/ShopBagProductCard';
import type { Product, Seller } from '@/shared/types';
import { getShopMainBottomPaddingClass, isAesthetic } from '../utils/shopPage.shared';
import { SEOHead, buildStoreSchema, buildBreadcrumbSchema } from '@/shared/seo';
import { ShopHero } from '../components/ShopHero';
import { useShopPage } from './useShopPage';
import { isNativeApp } from '@/infrastructure/navigation/mobileApp';
import { getShopUrl } from '@/shared/utils/shopLinks';
import type { ReactNode } from 'react';

const ShopMainContainer = ({
  isCreatorPreview,
  children,
}: {
  isCreatorPreview: boolean;
  children: ReactNode;
}) => {
  const { items } = useBag();
  return (
    <main
      className={cn(
        'max-w-[1920px] mx-auto px-3 sm:px-6 pt-2 sm:pt-4 lg:px-8',
        getShopMainBottomPaddingClass(isCreatorPreview, items.length)
      )}
    >
      {children}
    </main>
  );
};

const ShopPage = () => {
  const { shopName: routeShopName } = useParams<{ shopName: string }>();
  const {
    sellerInfo,
    creatorModeNotice,

    hasDigitalProducts,
    filteredProducts,
    searchQuery,
    setSearchQuery,

    setAvatarLoadFailed,
    sellerInitials,
    showSellerAvatar,
    isLoading,
    error,
  } = useShopPage();

  // A wishlist tap navigates here with the product to pre-add to the bag.
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isCreatorPreview = searchParams.get('view') === 'creator-preview';
  const previewRateParam = searchParams.get('rate');
  const previewRate = previewRateParam ? Number.parseFloat(previewRateParam) : null;
  const effectiveCommissionRate = sellerInfo?.creatorCommissionRate ?? (previewRate !== null && !Number.isNaN(previewRate) ? previewRate : 0.01);
  const formattedCommissionPercent = (effectiveCommissionRate * 100).toFixed(1).replace(/\.0$/, '');
  const bagAdd = (location.state as { bagAdd?: Product } | null)?.bagAdd ?? null;

  if (isLoading) {
    return (
      <div
        className="shop-page-root min-h-screen flex items-center justify-center bg-[var(--byblos-bg,#000000)] text-[var(--byblos-text,#ffffff)] transition-colors duration-200"
      >
        <div className="text-center space-y-6 p-8">
          <div className="w-24 h-24 mx-auto bg-yellow-100 dark:bg-yellow-950/40 rounded-3xl flex items-center justify-center border border-yellow-200 dark:border-yellow-900/40 shadow-sm">
            <Loader2 className="h-12 w-12 text-yellow-600 animate-spin" />
          </div>
          <div>
            <h3 className="text-2xl font-semibold text-[var(--byblos-text)] mb-3">Loading Shop</h3>
            <p className="text-[var(--byblos-muted)] text-lg font-medium">Please wait while we fetch the shop details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="shop-page-root min-h-screen flex items-center justify-center p-4 bg-[var(--byblos-bg,#000000)] text-[var(--byblos-text,#ffffff)] transition-colors duration-200"
      >
        <div className="text-center space-y-6 p-8">
          <div className="w-24 h-24 mx-auto bg-red-100 dark:bg-red-950/40 rounded-3xl flex items-center justify-center border border-red-200 dark:border-red-900/40 shadow-sm">
            <Store className="h-12 w-12 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-[var(--byblos-text)] mb-3">Error Loading Shop</h2>
            <p className="text-[var(--byblos-muted)] text-lg font-medium mb-6">{error}</p>
            <Button
              asChild
              className="btn-standard bg-white text-black hover:bg-white/90 dark:bg-white dark:text-black dark:hover:bg-white/90 [data-theme=light]_&:bg-black [data-theme=light]_&:text-white [data-theme=light]_&:hover:bg-black/90 shadow-lg px-8 py-3 rounded-xl font-bold transition-colors duration-200"
            >
              <Link to="/">Return to Home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const shopUrl = getShopUrl(routeShopName, 'https://www.byblosafrica.site');
  const shopName = sellerInfo?.shopName || sellerInfo?.fullName || 'Shop';
  const shopBio = sellerInfo?.bio || `Shop ${shopName} on Byblos. Browse quality items and order securely.`;
  const shopImage = sellerInfo?.avatarUrl ? getImageUrl(sellerInfo.avatarUrl) : undefined;
  const storeSchema = buildStoreSchema({
    name: shopName,
    description: shopBio,
    image: shopImage,
    url: shopUrl,
    addressLocality: sellerInfo?.city || 'Nairobi',
    addressRegion: 'Nairobi',
    telephone: sellerInfo?.phone || undefined,
  });
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: shopName, url: shopUrl },
  ]);

  return (
    <BagProvider seedProduct={bagAdd} shopSlug={routeShopName || sellerInfo?.slug || sellerInfo?.shopName}>
    <div
      className="shop-page-root min-h-screen transition-colors duration-200 bg-[var(--byblos-bg,#000000)] text-[var(--byblos-text,#ffffff)]"
    >
      <SEOHead
        title={shopName}
        description={shopBio}
        image={shopImage}
        url={shopUrl}
        canonical={shopUrl}
        schema={[storeSchema, breadcrumbSchema]}
      />
      <div className="sticky top-0 z-50 bg-[var(--bg,#000000)]">
        <AppHeader
          className="[&>div]:py-1 sm:[&>div]:py-1.5 [&_.grid]:min-h-10 sm:[&_.grid]:min-h-11 shadow-none border-b border-[var(--bg,#000000)]"
          left={<div className="w-0" />}
          center={
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              Byblos
            </span>
          }
          right={<div className="w-0" />}
        />
      </div>
      {creatorModeNotice && (
        <div className="relative z-40 border-b border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 px-4 py-2.5 backdrop-blur-md shadow-sm">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{creatorModeNotice}</span>
            </div>
          </div>
        </div>
      )}
      {isCreatorPreview && (
        <div className="relative z-40 border-b border-yellow-400/30 bg-black/90 px-4 py-2.5 backdrop-blur-md shadow-lg">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-yellow-400 font-bold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                Creator Preview Mode · {sellerInfo?.shopName || 'This shop'} offers{' '}
                <strong className="text-white underline decoration-yellow-400">
                  {formattedCommissionPercent}% commission
                </strong>{' '}
                per sale. (Purchases & wishlist are disabled).
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-8 border-white/20 bg-white/10 text-white hover:bg-white/20 text-xs font-bold"
              >
                <Link to="/creator/dashboard">
                  &larr; Back to Creator Dashboard
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
      <ShopHero
        sellerInfo={sellerInfo}
        showSellerAvatar={showSellerAvatar}
        setAvatarLoadFailed={setAvatarLoadFailed}
        sellerInitials={sellerInitials}
      />
      {/* Products */}
      <ShopMainContainer isCreatorPreview={isCreatorPreview}>
        <div className="mb-8">
          <div className="relative max-w-md mx-auto">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-5 w-5 text-[var(--byblos-muted)]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              aria-label="Search products"
              className={cn(
                "block w-full pl-10 pr-3 py-3 border border-[var(--byblos-border,rgba(0,0,0,0.1))] rounded-2xl transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-300",
                "bg-[var(--byblos-surface,#ffffff)] text-[var(--byblos-text,#0f0f0e)] placeholder:text-[var(--byblos-muted)]",
                "focus:outline-none focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400 shadow-sm"
              )}
              placeholder="Search products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-[var(--byblos-muted)]">
            {isCreatorPreview
              ? 'Creator Preview · Tap any product to inspect items you can promote'
              : 'Tap a product to add it to your bag'}
          </p>

          {isNativeApp() && hasDigitalProducts && (
            <div className="mt-3.5 max-w-md mx-auto">
              <a
                href={getShopUrl(sellerInfo?.slug || sellerInfo?.shopName || routeShopName || '')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 w-full p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-950 dark:text-amber-200 hover:bg-amber-500/25 transition-[transform,background-color,border-color,color,box-shadow,opacity] shadow-sm group text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="h-5 w-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-xs font-bold leading-tight">Digital products available on Web</p>
                    <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80 font-medium">Tap to view & buy downloads on website</p>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-amber-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            </div>
          )}
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredProducts.map((product) => {
              // Ensure the product has the seller info from the shop
              const rawImg = product.image_url || (product as unknown as { imageUrl?: string }).imageUrl || '';
              const productWithSeller: Product & { seller?: Seller; isSold?: boolean; } = {
                ...product,
                image_url: rawImg,
                aesthetic: isAesthetic(product.aesthetic) ? product.aesthetic : 'all',
                seller: sellerInfo ? {
                  id: sellerInfo.id,
                  fullName: sellerInfo.fullName || '',
                  email: sellerInfo.email || '',
                  phone: sellerInfo.phone || '',
                  whatsappNumber: sellerInfo.whatsappNumber || sellerInfo.phone || '',
                  shopName: sellerInfo.shopName || '',
                  bannerUrl: '',
                  location: sellerInfo.location || '',
                  // New physical shop fields
                  hasPhysicalShop: !!sellerInfo.physicalAddress,
                  physicalAddress: sellerInfo.physicalAddress,
                  latitude: sellerInfo.latitude,
                  longitude: sellerInfo.longitude,
                  theme: sellerInfo.theme,
                  // Add any other required fields from Seller interface with defaults
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                } : undefined
              };

              return (
                <div key={product.id}>
                  <ShopBagProductCard product={productWithSeller} isReadOnly={isCreatorPreview} />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="shop-products-card text-center py-16 rounded-3xl p-8 transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-300 border border-transparent">
            <Package className="h-16 w-16 mx-auto text-[var(--byblos-muted)] mb-4" />
            <h3 className="text-xl font-bold text-[var(--byblos-text)] mb-2">
              No products found
            </h3>
            <p className="text-[var(--byblos-muted)] text-sm mb-6">
              {searchQuery
                ? 'No products match your search. Try different keywords.'
                : 'This shop currently has no products available.'}
            </p>
            {searchQuery && (
              <Button
                variant="outline"
                className="border-[var(--byblos-border)] text-[var(--byblos-text)] hover:bg-[var(--byblos-surface-soft)] transition-colors"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </Button>
            )}
          </div>
        )}

      </ShopMainContainer>
    </div>
    {!isCreatorPreview && <BagSheet />}
    </BagProvider>
  );
};

export default ShopPage;


