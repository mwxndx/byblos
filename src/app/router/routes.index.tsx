import { Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { sellerRoutes } from './seller.routes';
import { buyerRoutes } from './buyer.routes';
import { adminRoutes } from './admin.routes';
import { creatorRoutes } from './creator.routes';
import { marketingRoutes } from './marketing.routes';
import { mzigoRoutes } from './mzigo.routes';
import { safeLazy } from '@/shared/utils/safeLazy';
import { RouteFallback } from '@/app/router/RouteFallback';

// Lazy-loaded pages
const IndexPage = safeLazy(() => import('@/features/shop/pages/MarketplaceIndex'));
const StartPage = safeLazy(() => import('@/features/shop/pages/MarketplaceIndex').then((m) => ({ default: m.StartPage })));
const ShopPage = safeLazy(() => import('@/features/shop/pages/ShopPage'));

// Lazy-loaded public & auth pages
const VerifyEmail = safeLazy(() => import('@/features/auth/pages/VerifyEmail'));
const TrackingPage = safeLazy(() => import('@/features/shop/pages/TrackingPage'));
const LegalPage = safeLazy(() => import('@/shared/components/LegalPage'));
const DeleteAccountPage = safeLazy(() => import('@/shared/components/DeleteAccountPage'));

// Master routes aggregator
export const routes = [
  {
    path: '/',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <IndexPage />
      </Suspense>
    ),
  },
  {
    path: '/start',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <StartPage />
      </Suspense>
    ),
  },
  // Public shop page — no auth required
  {
    path: '/shop/:shopName',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <ShopPage />
      </Suspense>
    ),
  },
  {
    path: '/track/:token',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <TrackingPage />
      </Suspense>
    ),
  },
  {
    path: '/verify-email',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <VerifyEmail />
      </Suspense>
    ),
  },

  // Role-specific route modules
  ...sellerRoutes,
  ...buyerRoutes,
  ...adminRoutes,
  ...creatorRoutes,
  ...marketingRoutes,
  ...mzigoRoutes,

  // Public legal & account management pages (stable URLs for app store listings)
  {
    path: '/delete-account',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <DeleteAccountPage />
      </Suspense>
    ),
  },
  {
    path: '/legal',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <LegalPage />
      </Suspense>
    ),
  },
  {
    path: '/privacy',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <LegalPage />
      </Suspense>
    ),
  },
  {
    path: '/privacy-policy',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <LegalPage />
      </Suspense>
    ),
  },
  {
    path: '/terms',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <LegalPage />
      </Suspense>
    ),
  },
  // Canonical top-level authentication redirects (must match before seller shortlink wildcard)
  {
    path: '/login',
    element: <Navigate to="/buyer/login" replace />,
  },
  {
    path: '/register',
    element: <Navigate to="/buyer/register" replace />,
  },
  // Standard public seller short link wildcards (must be matched after specific subpaths)
  {
    path: '/:shopName/:creatorUsername',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <ShopPage />
      </Suspense>
    ),
  },
  {
    path: '/:shopName',
    element: (
      <Suspense fallback={<RouteFallback />}>
        <ShopPage />
      </Suspense>
    ),
  },
];
