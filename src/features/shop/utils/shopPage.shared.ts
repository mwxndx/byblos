import type { Product, Seller, Aesthetic } from '@/shared/types';

// Type guard to check if a string is a valid Aesthetic
export function isAesthetic(value: string): value is Aesthetic {
  return [
    'all',
    'clothes-style',
    'sneakers-shoes',
    'beauty-fragrance',
    'art-decor-crafts',
    'electronics-accessories',
    'home-living',
    'health-wellness'
  ].includes(value);
}

export { getInitials as getSellerInitials } from '@/shared/utils/formatting';

// Base product type that matches the Product interface but makes some fields optional
export interface BaseProduct extends Omit<Product, 'seller' | 'aesthetic' | 'isSold' | 'status'> {
  seller?: Seller;
  isSold: boolean;
  status: 'available' | 'sold';
  aesthetic: Aesthetic | string;
}

// Shop-specific product type that extends the base product
export interface ShopProduct extends Omit<BaseProduct, 'seller'> {
  seller?: ShopSeller;
}

// Shop-specific seller type that extends the base Seller type
export interface ShopSeller extends Omit<Seller, 'bannerUrl'> {
  slug?: string;
  city?: string;
  instagramLink?: string;
  tiktokLink?: string;
  facebookLink?: string;
  bio?: string;
  avatarUrl?: string;
  avatar_url?: string;
  bannerUrl?: string | null;
  banner_url?: string | null;
  creatorCommissionRate?: number;
  isCreatorMarketplaceEnabled?: boolean;
}

export function getShopMainBottomPaddingClass(
  isCreatorPreview: boolean,
  bagItemCount: number
): string {
  if (isCreatorPreview) {
    return 'pb-6 sm:pb-8';
  }
  return bagItemCount > 0
    ? 'pb-[calc(6rem+var(--sab,env(safe-area-inset-bottom,0px)))]'
    : 'pb-[calc(1.5rem+var(--sab,env(safe-area-inset-bottom,0px)))]';
}

