import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import IndexPage, { StartPage } from '../MarketplaceIndex';
import { GlobalAuthContext } from '@/features/auth/contexts/authContextObjects';
import type { GlobalAuthContextType } from '@/features/auth/types/authTypes';

const createMockAuthContext = (overrides: Partial<GlobalAuthContextType> = {}): GlobalAuthContextType => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  role: null,
  login: async () => {},
  loginWithToken: async () => {},
  loginAdmin: async () => {},
  register: async () => {},
  logout: () => {},
  switchAccount: async () => {},
  refreshRole: async () => {},
  forgotPassword: async () => false,
  resetPassword: async () => {},
  getProfile: async () => {},
  updateProfile: async () => {},
  ...overrides,
});

describe('MarketplaceIndex (Webapp Homepage vs Native/PWA Landing Launcher)', () => {
  afterEach(() => {
    delete (window.navigator as unknown as { standalone?: unknown }).standalone;
    delete (window as unknown as { Capacitor?: unknown }).Capacitor;
  });

  const renderIndex = () =>
    render(
      <HelmetProvider>
        <MemoryRouter>
          <IndexPage />
        </MemoryRouter>
      </HelmetProvider>
    );

  const renderStart = () =>
    render(
      <HelmetProvider>
        <MemoryRouter>
          <StartPage />
        </MemoryRouter>
      </HelmetProvider>
    );

  it('renders the informational homepage with Start here linking to /start in desktop/mobile webapp mode', () => {
    renderIndex();

    expect(
      screen.getByRole('heading', {
        name: /the trusted digital economy for buying, selling, and earning online\./i,
      })
    ).toBeInTheDocument();

    const startHereLinks = screen.getAllByRole('link', { name: /start here/i });
    expect(startHereLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of startHereLinks) {
      expect(link).toHaveAttribute('href', '/start');
    }

    expect(screen.getByAltText(/nairobi commerce on byblos/i)).toHaveAttribute('src', '/images/nairobi.jpg');
    expect(screen.getByText(/built for every side of the economy/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^for buyers$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/^for sellers$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/^for creators$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: /how byblos works/i })).toBeInTheDocument();

    expect(screen.getByAltText(/roy mwenda — founder/i)).toHaveAttribute('src', '/images/roy.jpeg');
    expect(screen.getByAltText(/joen annel — cofounder/i)).toHaveAttribute('src', '/images/joe.jfif');
    expect(screen.getByText(/roy mwenda/i)).toBeInTheDocument();
    expect(screen.getByText(/joen annel/i)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /terms of service/i })).toHaveAttribute('href', '/terms');
    expect(screen.queryByRole('link', { name: /delete account/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/ready to buy, sell, or earn on byblos\?/i)).not.toBeInTheDocument();
  });

  it('skips the homepage and renders LandingHome directly on iOS standalone PWA without Start here button', () => {
    Object.defineProperty(window.navigator, 'standalone', {
      value: true,
      configurable: true,
    });

    render(
      <HelmetProvider>
        <MemoryRouter>
          <GlobalAuthContext.Provider value={createMockAuthContext({ isLoading: false, isAuthenticated: false })}>
            <IndexPage />
          </GlobalAuthContext.Provider>
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.queryByRole('link', { name: /start here/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /go to homepage/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view brands/i })).toHaveAttribute('href', '/buyer/dashboard');
    expect(screen.getByRole('link', { name: /add brand/i })).toHaveAttribute('href', '/seller/register');
    expect(screen.getByRole('link', { name: /^creator$/i })).toHaveAttribute('href', '/creator/login');
  });

  it('skips the homepage and renders LandingHome directly in Capacitor native app without Start here button', () => {
    Object.defineProperty(window, 'Capacitor', {
      value: { isNativePlatform: () => true },
      configurable: true,
    });

    render(
      <HelmetProvider>
        <MemoryRouter>
          <GlobalAuthContext.Provider value={createMockAuthContext({ isLoading: false, isAuthenticated: false })}>
            <IndexPage />
          </GlobalAuthContext.Provider>
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.queryByRole('link', { name: /start here/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /go to homepage/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view brands/i })).toHaveAttribute('href', '/buyer/dashboard');
  });

  it('renders LandingHome at /start with logos, illustration, and View Brands / Add Brand / Creator buttons', () => {
    const { container } = renderStart();

    const homepageLink = screen.getByRole('link', { name: /go to homepage/i });
    expect(homepageLink).toHaveAttribute('href', '/');

    const logos = screen.getAllByAltText('Byblos logo');
    expect(logos.length).toBeGreaterThanOrEqual(1);
    for (const logo of logos) {
      expect(logo).toHaveClass('h-[187px]', 'w-[187px]');
    }

    const illustration = screen.getByAltText(/byblos marketplace illustration/i);
    expect(illustration).toHaveAttribute('src', '/illustration.svg');
    expect(illustration).toHaveClass('w-[490px]', 'h-[406px]');

    const buttonGroup = container.querySelector('.gap-6');
    const links = buttonGroup ? Array.from(buttonGroup.querySelectorAll('a')) : [];
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute('href', '/buyer/dashboard');
    expect(links[1]).toHaveAttribute('href', '/seller/register');
    expect(links[2]).toHaveAttribute('href', '/creator/login');

    const root = container.firstElementChild as HTMLElement;
    expect(root.style.paddingTop).toContain('safe-area-inset-top');
    expect(root.style.paddingBottom).toContain('safe-area-inset-bottom');
  });

  it('renders seamless boot splash and hides action buttons on standalone PWA while auth session revalidation is loading', () => {
    Object.defineProperty(window.navigator, 'standalone', {
      value: true,
      configurable: true,
    });

    render(
      <HelmetProvider>
        <MemoryRouter>
          <GlobalAuthContext.Provider value={createMockAuthContext({ isLoading: true, isAuthenticated: false })}>
            <IndexPage />
          </GlobalAuthContext.Provider>
        </MemoryRouter>
      </HelmetProvider>
    );

    const bootSplash = screen.getByTestId('seamless-boot-splash');
    expect(bootSplash).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /view brands/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /start here/i })).not.toBeInTheDocument();
  });
});
