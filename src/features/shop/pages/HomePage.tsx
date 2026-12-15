import { Link } from 'react-router-dom';

const START_ROUTE = '/start';

/**
 * Public informational homepage shown exclusively on desktop and mobile web
 * browsers. Android/iOS native apps and installed PWAs bypass this page and
 * open LandingHome directly.
 */
export function HomePage() {
  return (
    <div
      className="min-h-[100dvh] w-full overflow-x-hidden bg-black text-[#f5f5f5] antialiased selection:bg-yellow-300 selection:text-black"
      style={{
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 border-b border-white/15 bg-black/90 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-tight text-white">
            <img
              src="/byblos-mark-dark.png"
              alt="Byblos"
              className="h-8 w-8 object-contain"
              width={32}
              height={32}
            />
            <span className="text-base font-bold">Byblos</span>
          </a>

          <nav aria-label="Homepage sections" className="hidden items-center gap-6 text-sm text-zinc-400 md:flex">
            <a href="#buyers" className="transition hover:text-white">For Buyers</a>
            <a href="#sellers" className="transition hover:text-white">For Sellers</a>
            <a href="#creators" className="transition hover:text-white">For Creators</a>
            <a href="#how-it-works" className="transition hover:text-white">How It Works</a>
          </nav>

          <Link
            to={START_ROUTE}
            className="inline-flex h-9 items-center justify-center rounded-full bg-white px-4 text-xs font-semibold text-black transition hover:bg-neutral-200 active:scale-[0.98]"
          >
            Start here
          </Link>
        </div>
      </header>

      <main>
        {/* Hero + 3 Commerce Categories (Black) */}
        <section id="top" className="bg-black pb-12 text-[#f5f5f5]">
          <div className="relative w-full overflow-hidden border-b border-white/15">
            <img
              src="/images/nairobi.jpg"
              alt="Nairobi commerce on Byblos"
              className="h-[420px] w-full object-cover sm:h-[480px] lg:h-[520px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 to-black/45" />
            <div className="absolute inset-0 flex items-center">
              <div className="mx-auto w-full max-w-6xl px-4 text-center sm:px-6">
                <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                  The trusted digital economy for buying, selling, and earning online.
                </h1>
                <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                  Byblos connects buyers, independent sellers, and social media creators across Nairobi, Kenya, and Africa in one secure marketplace for physical goods, digital products, and bookable services.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to={START_ROUTE}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-black shadow-lg transition hover:-translate-y-0.5 hover:bg-neutral-100 active:scale-[0.98]"
                  >
                    Start here
                    <span aria-hidden="true">→</span>
                  </Link>
                  <a
                    href="#how-it-works"
                    className="inline-flex h-12 items-center justify-center rounded-full border border-white/30 bg-black/35 px-6 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-black/50"
                  >
                    See how it works
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mt-12 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-yellow-400">01 · Physical Products</p>
                <h2 className="mt-1.5 text-base font-semibold text-white">Verified Local &amp; Social Brands</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Shop fashion, electronics, beauty, and lifestyle goods with hub pickup or tracked door delivery.
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-yellow-400">02 · Digital Products</p>
                <h2 className="mt-1.5 text-base font-semibold text-white">Instant Digital Delivery</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Sell and buy guides, templates, presets, and media with automatic checkout and verified payments.
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-yellow-400">03 · Bookable Services</p>
                <h2 className="mt-1.5 text-base font-semibold text-white">Scheduled With Confidence</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Book appointments with date, time, and location locked upfront and payment protected in escrow.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Stakeholder Pillars (White) */}
        <section className="border-t border-black/10 bg-white py-14 text-[#0f0f0e]">
          <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Built for every side of the economy</h2>
              <p className="mt-2 text-sm text-zinc-600 sm:text-base">
                Security for buyers, distribution for sellers, and passive income for creators.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Buyers */}
              <article
                id="buyers"
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#f8f8f7] p-5"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-yellow-600">For Buyers</span>
                  <h3 className="mt-4 text-xl font-bold">Shop social media without the risk</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    Buy from Instagram, TikTok, or WhatsApp brands with built-in protection and predictable fulfillment.
                  </p>
                  <ul className="mt-5 space-y-3 text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Escrow payments:</strong> Funds stay protected until you receive and confirm your order.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Centralized package collection:</strong> Pick up securely at Mzigo Ego Hub in Nairobi CBD.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Door deliveries:</strong> Pin your location for upfront delivery quotes and live tracking.
                      </span>
                    </li>
                  </ul>
                </div>
                <Link
                  to={START_ROUTE}
                  className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-full border border-black/10 bg-[#f1f1ef] text-xs font-semibold text-[#0f0f0e] transition hover:bg-black/10"
                >
                  Start shopping →
                </Link>
              </article>

              {/* Sellers */}
              <article
                id="sellers"
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#f8f8f7] p-5"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-yellow-600">For Sellers</span>
                  <h3 className="mt-4 text-xl font-bold">Turn creators into your sales channel</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    Launch a trusted shop link and let Byblos creators promote your catalog in exchange for commission on completed sales.
                  </p>
                  <ul className="mt-5 space-y-3 text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Creator affiliate network:</strong> Pay commission only when an attributed order completes.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>One storefront link:</strong> Sell physical, digital, or service listings with instant M-Pesa checkout.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Handled logistics:</strong> Drop off at the hub or dispatch straight to the buyer&apos;s door.
                      </span>
                    </li>
                  </ul>
                </div>
                <Link
                  to={START_ROUTE}
                  className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-full border border-black/10 bg-[#f1f1ef] text-xs font-semibold text-[#0f0f0e] transition hover:bg-black/10"
                >
                  Add your brand →
                </Link>
              </article>

              {/* Creators */}
              <article
                id="creators"
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-[#f8f8f7] p-5"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-yellow-600">For Creators</span>
                  <h3 className="mt-4 text-xl font-bold">Earn passive income from social media</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    Partner with trusted brands, share your unique creator link in bio or stories, and earn on every verified sale.
                  </p>
                  <ul className="mt-5 space-y-3 text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Tracked creator links:</strong> Automatic attribution whenever your audience buys through your link.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Recurring passive earnings:</strong> Earn commission 24/7 while sellers handle inventory and delivery.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                      <span>
                        <strong>Clearance &amp; payouts:</strong> Transparent balance tracking and direct M-Pesa withdrawals.
                      </span>
                    </li>
                  </ul>
                </div>
                <Link
                  to={START_ROUTE}
                  className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-full border border-black/10 bg-[#f1f1ef] text-xs font-semibold text-[#0f0f0e] transition hover:bg-black/10"
                >
                  Join as creator →
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works (Black) */}
        <section id="how-it-works" className="border-t border-white/12 bg-black py-14 text-[#f5f5f5]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How Byblos works</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <span className="text-xs font-bold text-yellow-400">STEP 01</span>
                <h3 className="mt-2 text-base font-semibold text-white">Sellers list &amp; creators amplify</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Sellers publish products or services and link with creators to reach buyers across social platforms.
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <span className="text-xs font-bold text-yellow-400">STEP 02</span>
                <h3 className="mt-2 text-base font-semibold text-white">Buyers pay into escrow</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Checkout takes seconds via M-Pesa, with funds held safely in escrow until delivery or service completion.
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-[#0c0c0c] p-5">
                <span className="text-xs font-bold text-yellow-400">STEP 03</span>
                <h3 className="mt-2 text-base font-semibold text-white">Deliver, confirm &amp; settle</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  Buyers collect at Mzigo Ego Hub or receive door delivery, then seller earnings and creator commissions unlock automatically.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Leadership (White) */}
        <section id="team" className="border-t border-black/10 bg-white py-14 text-[#0f0f0e]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Leadership</h2>
              <p className="mt-2 text-sm text-zinc-600 sm:text-base">
                Building trusted digital commerce infrastructure for buyers, sellers, and creators.
              </p>
            </div>
            <div className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex flex-col items-center rounded-2xl border border-black/10 bg-[#f8f8f7] p-6 text-center">
                <img
                  src="/images/roy.jpeg"
                  alt="Roy Mwenda — Founder"
                  className="h-28 w-28 rounded-full border border-black/10 object-cover"
                  width={112}
                  height={112}
                />
                <h3 className="mt-4 text-lg font-bold">Roy Mwenda</h3>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-yellow-600">Founder</p>
              </div>
              <div className="flex flex-col items-center rounded-2xl border border-black/10 bg-[#f8f8f7] p-6 text-center">
                <img
                  src="/images/joe.jfif"
                  alt="Joen Annel — Cofounder"
                  className="h-28 w-28 rounded-full border border-black/10 object-cover"
                  width={112}
                  height={112}
                />
                <h3 className="mt-4 text-lg font-bold">Joen Annel</h3>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-yellow-600">
                  Cofounder
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (Black) */}
      <footer
        className="border-t border-white/12 bg-black py-8 text-xs text-zinc-400"
        style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p>© 2026 Byblos. Social commerce infrastructure in Nairobi, Kenya.</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="transition hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition hover:text-white hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
