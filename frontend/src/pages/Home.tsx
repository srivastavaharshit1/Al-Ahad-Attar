import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Gift, Headphones, Sparkles, Star, Pause, Play } from 'lucide-react';
import heroDesktopVideo from '../assets/alahad-hero-desktop.mp4';
import heroMobileVideo from '../assets/alahad-hero-mobile.mp4';
import heroDesktopPoster from '../assets/hero-poster-desktop.jpg';
import heroMobilePoster from '../assets/hero-poster-mobile.jpg';
import { homepageService } from '../services/homepageService';
import type { HomepageDataResponse } from '../types/homepage';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCarousel } from '../components/product/ProductCarousel';
import { GiftSetCard } from '../components/giftset/GiftSetCard';
import { giftSetService } from '../services/giftSetService';
import type { GiftSet } from '../types/giftSet';
import { getImageUrl } from '../utils/getImageUrl';
import { sanitizeText } from '../utils/textUtils';
import { SEO } from '../components/seo/SEO';
import { useInView } from '../hooks/useInView';

export const Home: React.FC = () => {
  const [data, setData] = useState<HomepageDataResponse | null>(null);
  const [giftSets, setGiftSets] = useState<GiftSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = scrollBarRef.current;
      if (!bar) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const loadHomepageData = async (currentRetryCount = 0) => {
    try {
      if (currentRetryCount === 0) {
        setLoading(data === null);
      }
      setError(null);
      const response = await homepageService.getHomepageData();
      setData(response);
      setLoading(false);
    } catch (err) {
      console.error("Failed to load homepage data", err);
      if (currentRetryCount < 3) {
        setTimeout(() => loadHomepageData(currentRetryCount + 1), 2000);
      } else {
        setError("Something went wrong while loading content. Please try again in a moment.");
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadHomepageData();

    const loadGiftSets = async () => {
      try {
        let sets = await giftSetService.getFeaturedGiftSets();
        if (!sets || sets.length === 0) {
          sets = await giftSetService.getAllGiftSets();
        }
        setGiftSets(sets || []);
      } catch (err) {
        console.error("Failed to load gift sets for homepage", err);
      }
    };
    loadGiftSets();
  }, []);

  const sortedSections = [...(data?.sections || [])].sort((a, b) => a.displayOrder - b.displayOrder);
  const getSection = (key: string) => {
    return sortedSections.find(s => s.sectionKey === key || s.sectionKey.startsWith(key.replace('_banners', '')));
  };
  const isSectionVisible = (key: string) => {
    return getSection(key)?.visible;
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Al Ahad Attars",
    "url": "https://alahadattars.com/",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://alahadattars.com/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Al Ahad Attars",
    "url": "https://alahadattars.com/",
    "logo": "https://alahadattars.com/favicon.svg",
    "description": "Premium Arabic perfumery offering authentic attars, rich ouds, and fine fragrances."
  };

  return (
    <div className="w-full flex flex-col font-light relative">
      {/* Live Golden Scroll Progress Hairline */}
      <div className="fixed top-0 left-0 right-0 h-[2.5px] z-[60] pointer-events-none" aria-hidden="true">
        <div
          ref={scrollBarRef}
          className="home-scroll-progress h-full origin-left bg-gradient-to-r from-[#b8860b] via-[#d4af37] to-[#f7ecc9] shadow-[0_0_10px_rgba(212,175,55,0.8)]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <SEO
        title="Al Ahad Attars"
        description="Discover Al Ahad Attars, your premier destination for luxury Arabic perfumery. Shop our exquisite collection of premium attars, rich ouds, and fine fragrances."
        canonicalUrl="/"
        schema={{
          "@context": "https://schema.org",
          "@graph": [websiteSchema, organizationSchema]
        }}
      />

      {error && (
        <div className="w-full bg-[#f5f2eb] border-b border-[#121c2a]/10 py-3 px-4 flex justify-center items-center gap-4 z-50">
          <span className="material-symbols-outlined text-[#121c2a] text-lg">info</span>
          <p className="font-body-sm text-[#121c2a]">{error}</p>
          <button
            onClick={() => loadHomepageData(0)}
            className="text-[10px] uppercase tracking-wider font-semibold text-[#d4af37] hover:text-[#121c2a] transition-colors ml-2"
          >
            Try Again
          </button>
        </div>
      )}

      {(!data || isSectionVisible('hero')) && (
        <HeroSection heroes={data?.heroes || EMPTY_HEROES} />
      )}

      <LuxuryMarqueeRibbon />

      {loading && !data ? (
        <HomeSkeleton />
      ) : !data ? (
        <div className="min-h-[40vh]" />
      ) : (
        <>

          {/* ── Curated Product Carousels: ATTARS ── */}
          {(() => {
            const attarsSection = data.productSections?.find(sec => sec.section === 'ATTARS' && sec.products && sec.products.length > 0);
            if (!attarsSection) return null;
            return (
              <RevealSection key="attars" className="bg-white">
                <ProductCarousel
                  eyebrow="THE ESSENCE"
                  heading="Explore Our Attars"
                  description="Pure, alcohol-free traditional attars crafted from the world's finest ingredients."
                  products={attarsSection.products}
                  viewAllUrl="/collections?category=ATTARS"
                  defaultType="attar"
                />
              </RevealSection>
            );
          })()}

          {isSectionVisible('categories') && data.categories?.length > 0 && (
            <RevealSection className="bg-[#faf9f8]">
              <CategoriesSection categories={data.categories} section={getSection('categories')} />
            </RevealSection>
          )}
          {/* ── Curated Product Carousels: PERFUMES ── */}
          {(() => {
            const perfumesSection = data.productSections?.find(sec => sec.section === 'PERFUMES_BAKHOOR' && sec.products && sec.products.length > 0);
            if (!perfumesSection) return null;
            return (
              <RevealSection key="perfumes" className="bg-white">
                <ProductCarousel
                  eyebrow="FINE FRAGRANCES"
                  heading="Perfumes & Car Perfumes"
                  description="Long-lasting modern perfumes and premium car fragrances for every journey."
                  products={perfumesSection.products}
                  viewAllUrl="/collections?category=PERFUMES"
                  defaultType="perfume"
                />
              </RevealSection>
            );
          })()}

          {(!getSection('brand_story') || getSection('brand_story')?.visible) && (
            <RevealSection className="bg-[#fbf9f5] border-t border-b border-[#e4dcc8]/40">
              <BrandStorySection section={getSection('brand_story')} />
            </RevealSection>
          )}

          {/* ── Curated Product Carousels: BAKHOOR ── */}
          {(() => {
            const bakhoorSection = data.productSections?.find(sec => sec.section === 'CAR_PERFUMES_INCENSE' && sec.products && sec.products.length > 0);
            if (!bakhoorSection) return null;
            return (
              <RevealSection key="car" className="bg-white border-b border-[#e4dcc8]/40">
                <ProductCarousel
                  eyebrow="TRADITIONAL AROMAS"
                  heading="Bakhoor & Incense Sticks"
                  description="Elevate your home with our premium bakhoor and pure incense sticks."
                  products={bakhoorSection.products}
                  viewAllUrl="/collections?category=BAKHOOR"
                  defaultType="bakhoor"
                />
              </RevealSection>
            );
          })()}

          {isSectionVisible('featured_products') && data.featuredProducts?.length > 0 && (
            <RevealSection className="bg-white border-b border-[#e4dcc8]/40">
              <FeaturedProductsSection products={data.featuredProducts} section={getSection('featured_products')} />
            </RevealSection>
          )}

          {giftSets.length > 0 && (
            <RevealSection className="bg-[#faf9f8] border-b border-[#e4dcc8]/40">
              <CuratedGiftSetsSection giftSets={giftSets} />
            </RevealSection>
          )}

          {isSectionVisible('promo_banners') && data.promoBanners?.length > 0 && (
            <RevealSection className="bg-[#fbf9f5] border-b border-[#e4dcc8]/40">
              <PromoBannerSection banners={data.promoBanners} />
            </RevealSection>
          )}

          {isSectionVisible('why_choose_us') && data.whyChooseUsItems?.length > 0 && (
            <RevealSection className="bg-white border-b border-[#e4dcc8]/40">
              <WhyChooseUsSection items={data.whyChooseUsItems} section={getSection('why_choose_us')} />
            </RevealSection>
          )}

          {isSectionVisible('testimonials') && data.testimonials?.length > 0 && (
            <RevealSection className="bg-[#fbf9f5]">
              <TestimonialsSection testimonials={data.testimonials} section={getSection('testimonials')} />
            </RevealSection>
          )}
        </>
      )}
    </div>
  );
};

// --- Skeletons ---
const HomeSkeleton = () => (
  <div className="w-full flex flex-col font-light animate-pulse">
    {/* Categories Skeleton */}
    <div className="bg-[#faf9f8]">
      <section className="py-32 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col items-center mb-20 w-full">
          <div className="h-3 w-32 bg-[#121c2a]/10 mb-4"></div>
          <div className="h-12 w-64 bg-[#121c2a]/10 mb-6"></div>
          <div className="h-5 w-96 bg-[#121c2a]/10 max-w-full"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] bg-[#121c2a]/5 rounded-sm"></div>
          ))}
        </div>
      </section>
    </div>

    {/* Brand Story Skeleton */}
    <div className="bg-white">
      <section className="py-32 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row gap-12 lg:gap-24 items-center">
          <div className="w-full md:w-1/2 aspect-[4/5] md:aspect-[3/4] bg-[#121c2a]/5 rounded-sm"></div>
          <div className="w-full md:w-1/2 flex flex-col justify-center">
            <div className="max-w-md w-full">
              <div className="h-3 w-32 bg-[#121c2a]/10 mb-6"></div>
              <div className="h-12 w-3/4 bg-[#121c2a]/10 mb-8"></div>
              <div className="h-4 w-full bg-[#121c2a]/10 mb-3"></div>
              <div className="h-4 w-full bg-[#121c2a]/10 mb-3"></div>
              <div className="h-4 w-5/6 bg-[#121c2a]/10 mb-12"></div>
              <div className="h-4 w-32 bg-[#121c2a]/10"></div>
            </div>
          </div>
        </div>
      </section>
    </div>

    {/* Featured Products Skeleton */}
    <div className="bg-[#f5f2eb]">
      <section className="py-32 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 border-b border-[#121c2a]/10 pb-6 gap-6">
          <div className="w-full max-w-xl">
            <div className="h-3 w-32 bg-[#121c2a]/10 mb-4"></div>
            <div className="h-12 w-64 bg-[#121c2a]/10 mb-4"></div>
            <div className="h-5 w-full bg-[#121c2a]/10"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col">
              <div className="aspect-[4/5] bg-[#121c2a]/5 rounded-sm mb-4"></div>
              <div className="h-5 w-3/4 bg-[#121c2a]/10 mb-2"></div>
              <div className="h-4 w-1/2 bg-[#121c2a]/10"></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);

// --- Sections ---

const MARQUEE_ITEMS = [
  'PURE HERBAL ATTARS',
  'TRADITIONAL DEG-BHAPKA DISTILLATION',
  'HANDCRAFTED BAKHOOR',
  '100% ALCOHOL-FREE ELIXIRS',
  'ROYAL CAMBODIAN OUD',
  'SIGNATURE GIFT PRESENTATION',
] as const;

const PROMO_MOTES = [
  { left: '8%',  size: '6px',  dur: '7.5s', delay: '0s',    drift: '22px' },
  { left: '19%', size: '9px',  dur: '9.2s', delay: '1.2s',  drift: '-18px' },
  { left: '31%', size: '5px',  dur: '6.8s', delay: '2.6s',  drift: '16px' },
  { left: '44%', size: '8px',  dur: '8.4s', delay: '0.6s',  drift: '-24px' },
  { left: '58%', size: '7px',  dur: '7.8s', delay: '3.4s',  drift: '20px' },
  { left: '70%', size: '10px', dur: '9.8s', delay: '1.8s',  drift: '-16px' },
  { left: '82%', size: '5px',  dur: '7.0s', delay: '4.1s',  drift: '24px' },
  { left: '92%', size: '8px',  dur: '8.8s', delay: '2.2s',  drift: '-20px' },
] as const;

const LuxuryMarqueeRibbon = () => (
  <div
    className="home-marquee-wrap bg-[#111C2E] border-y border-[#d4af37]/30 py-3"
    aria-label="Al Ahad Attars craftsmanship highlights"
  >
    <div className="home-marquee-track items-center">
      {[0, 1].map((dup) => (
        <div key={dup} className="flex items-center shrink-0" aria-hidden={dup === 1}>
          {MARQUEE_ITEMS.map((item) => (
            <div key={`${dup}-${item}`} className="flex items-center gap-6 sm:gap-8 px-4 sm:px-6">
              <span className="text-[10px] sm:text-[11px] font-label-md uppercase tracking-[0.26em] text-[#fbf8f4]/90 whitespace-nowrap">
                {item}
              </span>
              <Sparkles className="w-3 h-3 text-[#d4af37] home-spin-slow shrink-0" aria-hidden="true" />
            </div>
          ))}
        </div>
      ))}
    </div>
  </div>
);

const RevealSection: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  const { ref, inView } = useInView(0.03);
  return (
    <div ref={ref} className={`section-reveal ${inView ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

const MOBILE_MEDIA_QUERY = '(max-width: 760px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const EMPTY_HEROES: any[] = [];

const isLowBandwidthConnection = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    mozConnection?: { saveData?: boolean; effectiveType?: string };
    webkitConnection?: { saveData?: boolean; effectiveType?: string };
  };
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  if (!conn) return false;
  return (
    conn.saveData === true ||
    conn.effectiveType === '2g' ||
    conn.effectiveType === 'slow-2g'
  );
};

const resolveHeroMediaUrl = (url: string | undefined | null, fallback: string): string => {
  const trimmed = url?.trim();
  if (!trimmed) return fallback;
  if (trimmed === '/alahad-hero-desktop.mp4' || trimmed === '/alahad-hero-mobile.mp4') {
    return fallback;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return getImageUrl(trimmed);
};

const HeroSection = React.memo(({ heroes }: { heroes: any[] }) => {
  const heroData = heroes && heroes.length > 0 ? heroes[0] : undefined;

  // Admin data with fallback defaults
  const eyebrow    = heroData?.badge?.trim()       || 'LUXURY FRAGRANCE';
  const headline   = heroData?.title?.trim()       || 'The Art of Fine Perfumery';
  const supporting = heroData?.description?.trim() || heroData?.subtitle?.trim() || 'Handcrafted herbal attars, bakhoor and perfumes, distilled the traditional way. Your fragrance is your signature.';
  const ctaText    = heroData?.buttonText?.trim()  || 'Discover Collection';
  const ctaUrl     = heroData?.buttonUrl?.trim()   || '/collections';
  const desktopVideoSrc = resolveHeroMediaUrl(heroData?.videoUrl,       heroDesktopVideo);
  const mobileVideoSrc  = resolveHeroMediaUrl(heroData?.mobileVideoUrl, heroMobileVideo);

  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia(MOBILE_MEDIA_QUERY).matches
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
  const [lowBandwidth, setLowBandwidth] = useState<boolean>(isLowBandwidthConnection);
  const [videoMountReady, setVideoMountReady] = useState<boolean>(false);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [isPaused,        setIsPaused]        = useState<boolean>(false);
  const [headerH,         setHeaderH]         = useState<number>(() => {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const nav = document.getElementById('main-nav');
      const bar = nav?.previousElementSibling as HTMLElement | null;
      if (nav && bar) {
        const measured = Math.round(nav.getBoundingClientRect().height + bar.getBoundingClientRect().height);
        if (measured > 0) return measured;
      }
      return window.matchMedia(MOBILE_MEDIA_QUERY).matches ? 126 : 123;
    }
    return 123;
  });

  const userPausedRef = useRef<boolean>(false);
  const inViewRef = useRef<boolean>(true);
  const prevMobileRef = useRef<boolean>(isMobile);

  // ── Measure real header + announcement bar height (all viewports, including dynamic AnnouncementBar mount) ──
  useEffect(() => {
    const nav = document.getElementById('main-nav');
    if (!nav) return;
    let lastH = 0;
    let allowBarless = false;

    const measure = () => {
      // Skip updates once scrolled so sticky header shrink does not alter hero height mid-scroll
      if (window.scrollY > 10) return;
      const bar = nav.previousElementSibling as HTMLElement | null;
      if (!bar && !allowBarless) return;
      const next = Math.round(nav.getBoundingClientRect().height + (bar ? bar.getBoundingClientRect().height : 0));
      if (next > 0 && Math.abs(next - lastH) > 1) {
        lastH = next;
        setHeaderH(next);
      }
    };

    // Wait briefly for StoreSettingsContext / AnnouncementBar initial mount before settling on nav-only height
    const settleTimer = window.setTimeout(() => {
      allowBarless = true;
      measure();
    }, 1500);

    measure();

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(nav);
      const bar = nav.previousElementSibling as HTMLElement | null;
      if (bar) ro.observe(bar);
    }

    let mo: MutationObserver | undefined;
    if (nav.parentElement && typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        if (ro) {
          ro.disconnect();
          ro.observe(nav);
          const bar = nav.previousElementSibling as HTMLElement | null;
          if (bar) ro.observe(bar);
        }
        measure();
      });
      mo.observe(nav.parentElement, { childList: true });
    }

    window.addEventListener('resize', measure, { passive: true });
    return () => {
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // ── Defer video mount until idle/load so poster is first paint ─────────
  useEffect(() => {
    let cancelled = false;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined, timerId: number | undefined;

    const mount = () => { if (!cancelled) setVideoMountReady(true); };
    const schedule = () => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(mount, { timeout: 1200 });
      } else {
        timerId = window.setTimeout(mount, 250);
      }
    };

    if (document.readyState === 'complete') {
      timerId = window.setTimeout(schedule, 350);
    } else {
      window.addEventListener('load', schedule, { once: true });
    }
    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
      if (idleId !== undefined) win.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, []);

  // ── Track breakpoint / reduced-motion / bandwidth ──────────────────────
  useEffect(() => {
    const mqM = window.matchMedia(MOBILE_MEDIA_QUERY);
    const mqR = window.matchMedia(REDUCED_MOTION_QUERY);
    const nav = navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
      mozConnection?: EventTarget; webkitConnection?: EventTarget;
    };
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;

    const onM = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    const onR = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
      if (e.matches) { videoRef.current?.pause(); setIsPaused(true); }
    };
    const onC = () => setLowBandwidth(isLowBandwidthConnection());

    mqM.addEventListener?.('change', onM);
    mqR.addEventListener?.('change', onR);
    conn?.addEventListener?.('change', onC);
    return () => {
      mqM.removeEventListener?.('change', onM);
      mqR.removeEventListener?.('change', onR);
      conn?.removeEventListener?.('change', onC);
    };
  }, []);

  const shouldShowPosterOnly = prefersReducedMotion || lowBandwidth || videoFailed;

  const attemptPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || shouldShowPosterOnly || userPausedRef.current || document.hidden || !inViewRef.current) return;
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.play()
      .then(() => { setAutoplayBlocked(p => p ? false : p); setIsPaused(p => p ? false : p); })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'NotAllowedError') { setAutoplayBlocked(true); setIsPaused(true); }
      });
  }, [shouldShowPosterOnly]);

  // ── Reload sources when breakpoint flips ──────────────────────────────
  useEffect(() => {
    if (prevMobileRef.current !== isMobile) {
      prevMobileRef.current = isMobile;
      const v = videoRef.current;
      if (v && !shouldShowPosterOnly) { v.style.opacity = '0'; v.load(); attemptPlay(); }
    }
  }, [isMobile, shouldShowPosterOnly, attemptPlay]);

  useEffect(() => {
    if (!shouldShowPosterOnly && videoMountReady) attemptPlay();
  }, [shouldShowPosterOnly, videoMountReady, desktopVideoSrc, mobileVideoSrc, attemptPlay]);

  // ── Pause when out-of-view ─────────────────────────────────────────────
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || shouldShowPosterOnly || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      inViewRef.current = e.isIntersecting;
      if (!e.isIntersecting) videoRef.current?.pause();
      else if (!userPausedRef.current && !document.hidden && !autoplayBlocked) attemptPlay();
    }, { threshold: 0.1 });
    io.observe(node);
    return () => io.disconnect();
  }, [shouldShowPosterOnly, autoplayBlocked, attemptPlay]);

  // ── Pause when tab hidden ──────────────────────────────────────────────
  useEffect(() => {
    if (shouldShowPosterOnly) return;
    const onVis = () => {
      if (document.hidden) videoRef.current?.pause();
      else if (inViewRef.current && !userPausedRef.current && !autoplayBlocked) attemptPlay();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [shouldShowPosterOnly, autoplayBlocked, attemptPlay]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) { userPausedRef.current = !isPaused; setIsPaused(!isPaused); setVideoMountReady(true); return; }
    if (v.paused) {
      userPausedRef.current = false; setAutoplayBlocked(false);
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      v.play().then(() => { if (videoRef.current) videoRef.current.style.opacity = '1'; setIsPaused(false); })
        .catch(() => { setAutoplayBlocked(true); setIsPaused(true); });
    } else {
      userPausedRef.current = true; v.pause(); setIsPaused(true);
    }
  };

  const onLastSrcError = (e: React.SyntheticEvent<HTMLSourceElement>) => {
    const v = e.currentTarget.parentElement as HTMLVideoElement | null;
    queueMicrotask(() => {
      if (v && (v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)) setVideoFailed(true);
    });
  };

  const currentPoster = isMobile ? heroMobilePoster : heroDesktopPoster;

  return (
    <section
      ref={sectionRef}
      aria-label="Al Ahad Attars — Luxury Fragrance"
      className="hv2-shell"
      style={{ '--header-total-height': `${headerH}px` } as React.CSSProperties}
    >
      {/* ── Poster: first paint, eager, high priority ── */}
      <picture className="absolute inset-0 z-0 w-full h-full pointer-events-none" aria-hidden="true">
        <source media="(max-width: 760px)" srcSet={heroMobilePoster} />
        <img
          src={heroDesktopPoster}
          alt=""
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          className="w-full h-full hv2-poster"
        />
      </picture>

      {/* ── Video ── */}
      {!shouldShowPosterOnly && videoMountReady && (
        <video
          ref={videoRef}
          key={`${isMobile ? 'm' : 'd'}-${mobileVideoSrc}-${desktopVideoSrc}`}
          autoPlay muted loop playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          poster={currentPoster}
          onPlaying={e => { e.currentTarget.style.opacity = '1'; }}
          onLoadedData={e => { if (!e.currentTarget.paused) e.currentTarget.style.opacity = '1'; }}
          onError={e => { if (e.target === e.currentTarget) setVideoFailed(true); }}
          style={{ opacity: 0, ...(autoplayBlocked ? { visibility: 'hidden' } : {}) }}
          className="absolute inset-0 z-[1] w-full h-full hv2-video transition-opacity duration-300 pointer-events-none"
        >
          <source src={mobileVideoSrc} media="(max-width: 760px)" type="video/mp4" />
          <source src={desktopVideoSrc} type="video/mp4" onError={onLastSrcError} />
        </video>
      )}

      {/* ── Gradient overlay ── */}
      <div className="absolute inset-0 z-[2] hv2-gradient pointer-events-none" aria-hidden="true" />

      {/* ── Text block ── */}
      <div className="hv2-text" aria-label="Hero content">
        <div className="hv2-eyebrow">
          <span className="hv2-eyebrow-line" aria-hidden="true" />
          {sanitizeText(eyebrow)}
        </div>
        <h1 className="hv2-headline">{sanitizeText(headline)}</h1>
        <p className="hv2-supporting">{sanitizeText(supporting)}</p>
        <div className="hv2-actions">
          <Link to={ctaUrl} className="hv2-btn-primary">
            {sanitizeText(ctaText)}
          </Link>
          <Link to="/about" className="hv2-btn-secondary">
            Our Heritage →
          </Link>
        </div>
      </div>

      {/* ── Pause / Play button ── */}
      {!shouldShowPosterOnly && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPaused ? 'Play background video' : 'Pause background video'}
          aria-pressed={isPaused}
          className="hv2-pause-btn cursor-pointer"
        >
          <span className="hv2-pause-circle" aria-hidden="true">
            {isPaused
              ? <Play className="hv2-pause-icon ml-px fill-current" aria-hidden="true" />
              : <Pause className="hv2-pause-icon fill-current" aria-hidden="true" />}
          </span>
        </button>
      )}
    </section>
  );
}, (prev, next) => {
  const a = prev.heroes?.[0], b = next.heroes?.[0];
  return (
    resolveHeroMediaUrl(a?.videoUrl,       heroDesktopVideo) === resolveHeroMediaUrl(b?.videoUrl,       heroDesktopVideo) &&
    resolveHeroMediaUrl(a?.mobileVideoUrl, heroMobileVideo)  === resolveHeroMediaUrl(b?.mobileVideoUrl, heroMobileVideo)  &&
    (a?.buttonUrl?.trim()   || '/collections') === (b?.buttonUrl?.trim()   || '/collections') &&
    (a?.badge?.trim()       || '')             === (b?.badge?.trim()       || '')             &&
    (a?.title?.trim()       || '')             === (b?.title?.trim()       || '')             &&
    (a?.subtitle?.trim()    || '')             === (b?.subtitle?.trim()    || '')             &&
    (a?.description?.trim() || '')             === (b?.description?.trim() || '')             &&
    (a?.buttonText?.trim()  || '')             === (b?.buttonText?.trim()  || '')
  );
});

const CategoriesSection = ({ categories, section }: { categories: any[], section?: any }) => {
  if (!categories || categories.length === 0) return null;

  const displayCategories = categories.slice(0, section?.maxItems || 3);

  return (
    <section className="py-16 md:py-24 px-4 md:px-8 max-w-7xl mx-auto">
      <div className="text-center mb-14 md:mb-18">
        <div className="inline-flex items-center gap-3 mb-3">
          <span className="w-5 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
          <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.35em] block">
            {section?.subtitle || 'THE COLLECTIONS'}
          </span>
          <span className="w-5 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
        </div>
        <h2 className="home-heading-reveal font-headline-lg text-3xl sm:text-4xl md:text-5xl text-ink font-normal tracking-wide">
          {section?.title || 'Featured Categories'}
        </h2>
        {section?.description && (
          <p className="home-sub-reveal mt-4 font-body-md text-on-surface-variant max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {displayCategories.map((cat) => (
          <div key={cat.id} className="stagger-card">
            <Link
              to={cat.homepageButtonUrl || `/category/${cat.type.toLowerCase()}`}
              className="home-category-card home-category-sheen group relative aspect-[3/4] overflow-hidden rounded-[2px] border border-[#e4dcc8]/60 hover:border-accent/55 flex flex-col justify-end transition-all duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 shadow-sm hover:shadow-[0_20px_44px_rgba(18,28,42,0.15)] block"
            >
              <div className="home-category-frame" aria-hidden="true" />
              <div className="absolute inset-0 bg-black overflow-hidden">
                <picture>
                  {cat.mobileImageUrl && <source media="(max-width: 768px)" srcSet={getImageUrl(cat.mobileImageUrl)} />}
                  {cat.desktopImageUrl ? (
                    <img
                      src={getImageUrl(cat.desktopImageUrl)}
                      alt={cat.homepageTitle || cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center opacity-40">
                      <Sparkles className="w-16 h-16 text-white mb-4 stroke-[1.2]" />
                    </div>
                  )}
                </picture>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-600"></div>
              </div>

              <div className="relative z-10 p-6 md:p-8 text-center flex flex-col items-center">
                <span className="text-[9px] text-accent uppercase tracking-[0.25em] font-medium mb-2">
                  COLLECTION
                </span>
                <h3 className="font-headline-md text-2xl md:text-3xl text-white mb-2 font-normal tracking-wide group-hover:text-accent transition-colors duration-300">
                  {cat.homepageTitle || (cat.name.toLowerCase() === 'bakhoor' ? 'Bakhoor & Incense Stick' : cat.name.toLowerCase() === 'perfumes' ? 'Perfumes & Car Perfumes' : cat.name)}
                </h3>
                {cat.homepageSubtitle && (
                  <p className="text-white/80 font-body-sm text-xs sm:text-sm mb-4 italic leading-relaxed max-w-[90%] mx-auto">
                    {cat.homepageSubtitle}
                  </p>
                )}
                <span className="relative inline-flex items-center gap-2 text-[10px] text-accent uppercase tracking-[0.2em] font-semibold pb-1 group-hover:gap-3 transition-all duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]">
                  <span>{cat.homepageButtonText || 'EXPLORE COLLECTION'}</span>
                  <span className="home-arrow-nudge text-xs transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1.5">→</span>
                  <span className="absolute bottom-0 left-0 w-full h-[1.5px] bg-accent transform scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]" />
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
};

const BrandStorySection = ({ section }: { section?: any }) => {
  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
        {/* Left: Framed Brand Image */}
        <div className="home-story-media lg:col-span-6 relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-[3/4] overflow-hidden rounded-[2px] shadow-[0_16px_40px_rgba(18,28,42,0.08)] border border-[#e4dcc8] group bg-[#f5f1e8]">
          <div
            className="home-ken-burns absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${section?.imageUrl ? getImageUrl(section.imageUrl) : 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=1887&auto=format&fit=crop'}')` }}
          ></div>
          <div className="absolute inset-0 border border-accent/30 group-hover:border-accent/65 m-2.5 sm:m-3 pointer-events-none rounded-[1px] transition-colors duration-500"></div>
          <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-accent/70 pointer-events-none transition-all duration-500 group-hover:w-12 group-hover:h-12" aria-hidden="true" />
          <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-accent/70 pointer-events-none transition-all duration-500 group-hover:w-12 group-hover:h-12" aria-hidden="true" />
        </div>

        {/* Right: Editorial Story */}
        <div className="home-story-copy lg:col-span-6 flex flex-col justify-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-3 sm:mb-4">
              <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
              <Sparkles className="w-3 h-3 text-accent home-spin-slow" aria-hidden="true" />
              <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] sm:tracking-[0.35em] block font-medium">
                {sanitizeText(section?.subtitle || 'OUR HERITAGE')}
              </span>
              <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl xs:text-3xl sm:text-4xl md:text-5xl text-ink mb-4 sm:mb-6 leading-[1.18] font-normal whitespace-pre-line tracking-tight">
              {sanitizeText(section?.title || 'The Art of Fine \nPerfumery')}
            </h2>
            <p className="font-body-md text-on-surface-variant font-light leading-relaxed mb-6 sm:mb-8 whitespace-pre-line text-xs sm:text-sm md:text-base">
              {sanitizeText(section?.description || 'Born from a passion for the rarest ingredients and the most exquisite olfactory experiences, Al Ahad Attars represents the pinnacle of luxury Arabic perfumery.\n\nEvery drop is a testament to generations of masterful craftsmanship, blending rich oud, pure musk, and delicate floral essences into timeless signatures that linger long after you leave the room.')}
            </p>
            <Link
              to="/about"
              className="inline-flex items-center gap-2.5 sm:gap-3 text-[10.5px] sm:text-[11px] text-ink font-label-md uppercase tracking-[0.2em] border-b border-accent pb-1 hover:text-accent group transition-colors"
            >
              <span>LEARN MORE ABOUT US</span>
              <span className="transform group-hover:translate-x-1.5 transition-transform duration-300 text-accent">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

const FeaturedProductsSection = ({ products, section }: { products: any[], section?: any }) => {
  if (!products || products.length === 0) return null;

  const displayProducts = products.slice(0, section?.maxItems || 8);

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12 border-b border-[#121c2a]/10 pb-5 sm:pb-6">
        <div>
          <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-2 sm:mb-3">
            <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
            <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] block font-medium">
              {sanitizeText(section?.subtitle || 'SIGNATURE SCENTS')}
            </span>
            <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
          </div>
          <h2 className="home-heading-reveal font-serif text-2xl sm:text-3xl md:text-4xl text-ink font-normal tracking-wide">
            {sanitizeText(section?.title || 'Featured Products')}
          </h2>
          {section?.description && (
            <p className="home-sub-reveal mt-2 font-body-md text-on-surface-variant text-xs sm:text-sm max-w-xl leading-relaxed font-light">
              {sanitizeText(section.description)}
            </p>
          )}
        </div>
        <Link
          to="/collections"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[10.5px] sm:text-[11px] font-label-md uppercase tracking-[0.2em] text-ink border-b border-accent pb-0.5 hover:text-accent transition-colors group self-start sm:self-auto whitespace-nowrap"
        >
          <span>View Full Catalog</span>
          <span className="transform group-hover:translate-x-1 transition-transform duration-300 text-accent">→</span>
        </Link>
      </div>

      {/* 2-Column Mobile Grid / 4-Column Desktop Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
        {displayProducts.map(product => (
          <div key={product.id} className="w-full stagger-card">
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <div className="mt-10 sm:mt-14 flex justify-center">
        <Link
          to="/collections"
          className="bg-ink text-white px-10 sm:px-12 py-3.5 sm:py-4 text-[10.5px] sm:text-[11px] font-label-md uppercase tracking-[0.2em] font-medium hover:bg-accent hover:text-ink hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(18,28,42,0.16)] transition-all duration-300 shadow-xs rounded-[2px] gold-shimmer-btn"
        >
          VIEW ALL PRODUCTS
        </Link>
      </div>
    </section>
  );
};

const CuratedGiftSetsSection = ({ giftSets }: { giftSets: GiftSet[] }) => {
  if (!giftSets || giftSets.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12 border-b border-[#121c2a]/10 pb-5 sm:pb-6">
        <div>
          <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-2 sm:mb-3">
            <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
            <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] block font-medium">
              BESPOKE PRESENTATION
            </span>
            <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
          </div>
          <h2 className="home-heading-reveal font-serif text-2xl sm:text-3xl md:text-4xl text-ink font-normal tracking-wide">
            Curated Gift Sets
          </h2>
          <p className="home-sub-reveal mt-2 font-body-md text-on-surface-variant text-xs sm:text-sm max-w-xl leading-relaxed font-light">
            Exquisite fragrance selections presented in handcrafted luxury packaging, designed for unforgettable gifting.
          </p>
        </div>
        <Link
          to="/gift-sets"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[10.5px] sm:text-[11px] font-label-md uppercase tracking-[0.2em] text-ink border-b border-accent pb-0.5 hover:text-accent transition-colors group self-start sm:self-auto whitespace-nowrap"
        >
          <span>Explore All Sets</span>
          <span className="transform group-hover:translate-x-1 transition-transform duration-300 text-accent">→</span>
        </Link>
      </div>

      {/* Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
        {giftSets.slice(0, 4).map(gs => (
          <div key={gs.id} className="w-full stagger-card">
            <GiftSetCard giftSet={gs} />
          </div>
        ))}
      </div>

      <div className="mt-10 sm:mt-14 flex justify-center">
        <Link
          to="/gift-sets"
          className="bg-ink text-white px-10 sm:px-12 py-3.5 sm:py-4 text-[10.5px] sm:text-[11px] font-label-md uppercase tracking-[0.2em] font-medium hover:bg-accent hover:text-ink hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(18,28,42,0.16)] transition-all duration-300 shadow-xs rounded-[2px] gold-shimmer-btn"
        >
          VIEW ALL GIFT SETS
        </Link>
      </div>
    </section>
  );
};

const PromoBannerSection = ({ banners }: { banners: any[] }) => {
  if (!banners || banners.length === 0) return null;
  const banner = banners[0];

  return (
    <section className="py-10 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
      <div className="relative h-[420px] xs:h-[460px] sm:h-[520px] md:h-[580px] w-full overflow-hidden flex items-center justify-center text-center rounded-[2px] shadow-[0_16px_40px_rgba(18,28,42,0.1)] group">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div
            className="home-promo-drift w-full h-full bg-cover bg-center"
            style={{ backgroundImage: `url('${getImageUrl(banner.imageUrl)}')` }}
          ></div>
          <div className="absolute inset-0 bg-black/35"></div>
          <div className="home-promo-aura absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.28)_0%,_rgba(25,15,5,0.28)_48%,_transparent_78%)] pointer-events-none"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25"></div>
          {PROMO_MOTES.map((m, idx) => (
            <span
              key={idx}
              className="home-mote"
              aria-hidden="true"
              style={
                {
                  left: m.left,
                  width: m.size,
                  height: m.size,
                  '--mote-dur': m.dur,
                  '--mote-delay': m.delay,
                  '--mote-drift': m.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="home-promo-copy relative z-10 px-4 sm:px-6 w-full max-w-[850px] flex flex-col items-center">
          <div className="flex flex-col items-center mb-6 sm:mb-8 text-center" style={{ textShadow: '0 2px 18px rgba(0,0,0,0.6)' }}>
            <span className="text-accent text-[10px] sm:text-xs font-label-md uppercase tracking-[0.3em] sm:tracking-[0.35em] mb-3 sm:mb-4 font-medium">
              EXCLUSIVE CREATIONS
            </span>
            <h2 className="font-serif text-xl xs:text-2xl sm:text-3xl md:text-4xl text-[#e0c990] mb-2 sm:mb-3 font-normal tracking-wide leading-tight">
              {sanitizeText(banner.title || 'What Are You Waiting For?')}
            </h2>
            <p className="font-serif text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-[#fdf7ea] leading-[1.12] font-normal tracking-tight max-w-2xl">
              {sanitizeText(banner.subtitle || 'Discover Your Signature Fragrance')}
            </p>
          </div>
          {banner.buttonUrl && (
            <Link
              to={banner.buttonUrl}
              className="home-cta-sheen bg-[#cda64b] text-[#0a1118] px-8 sm:px-10 py-3 sm:py-3.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] hover:bg-[#d8b35a] hover:-translate-y-0.5 hover:scale-[1.03] shadow-[0_4px_20px_rgba(205,166,75,0.35)] hover:shadow-[0_10px_30px_rgba(205,166,75,0.45)] transition-all duration-300 rounded-[2px]"
            >
              {sanitizeText(banner.buttonText || 'EXPLORE PRODUCTS')}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

const WhyChooseUsSection = ({ items, section }: { items: any[], section?: any }) => {
  if (!items || items.length === 0) return null;
  const displayItems = items.slice(0, section?.maxItems || 4);

  const getWhyIcon = (iconName: string, title: string) => {
    const key = ((iconName || '') + ' ' + (title || '')).toLowerCase();
    if (key.includes('auth') || key.includes('verify')) return <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />;
    if (key.includes('ship') || key.includes('deliver')) return <Truck className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />;
    if (key.includes('gift') || key.includes('pack')) return <Gift className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />;
    if (key.includes('concierge') || key.includes('support') || key.includes('agent')) return <Headphones className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />;
    return <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />;
  };

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
      <div className="text-center mb-10 sm:mb-12">
        <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-2.5 sm:mb-3">
          <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
          <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] block font-medium">
            {sanitizeText(section?.subtitle || 'THE AL AHAD PROMISE')}
          </span>
          <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
        </div>
        <h2 className="home-heading-reveal font-serif text-2xl sm:text-3xl md:text-4xl text-ink font-normal tracking-wide">
          {sanitizeText(section?.title || 'Why Choose Al Ahad Attars')}
        </h2>
      </div>

      {/* Balanced 2x2 Mobile Grid / 4-Column Desktop Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6 lg:gap-8 text-center">
        {displayItems.map((item) => (
          <div
            key={item.id}
            className="stagger-card home-promise-card flex flex-col items-center p-4 sm:p-6 bg-white rounded-[2px] border border-[#e4dcc8]/70 shadow-xs hover:border-accent/55 hover:shadow-[0_14px_34px_rgba(18,28,42,0.08)] hover:-translate-y-1.5 transition-all duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <div className="home-promise-orb w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-accent/10 border border-accent/25 flex items-center justify-center mb-3 sm:mb-4 shrink-0">
              {getWhyIcon(item.icon, item.title)}
            </div>
            <h4 className="font-serif text-[11px] sm:text-xs md:text-sm text-ink mb-1.5 sm:mb-2 font-normal tracking-wider uppercase">
              {sanitizeText(item.title)}
            </h4>
            <p className="font-body-md text-[10.5px] sm:text-xs text-on-surface-variant font-light leading-relaxed max-w-[200px]">
              {sanitizeText(item.description)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

const TestimonialsSection = ({ testimonials, section }: { testimonials: any[], section?: any }) => {
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto overflow-hidden relative">
      <div className="text-center mb-10 sm:mb-14">
        <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-2.5 sm:mb-3">
          <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
          <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] block font-medium">
            {sanitizeText(section?.subtitle || 'TESTIMONIALS')}
          </span>
          <span className="w-5 sm:w-6 h-px bg-accent/60 hairline-draw" aria-hidden="true" />
        </div>
        <h2 className="home-heading-reveal font-serif text-2xl sm:text-3xl md:text-4xl text-ink font-normal tracking-wide">
          {sanitizeText(section?.title || 'Client Experiences')}
        </h2>
        {section?.description && (
          <p className="home-sub-reveal mt-3 font-body-md text-on-surface-variant max-w-2xl mx-auto text-xs sm:text-sm leading-relaxed font-light">
            {sanitizeText(section.description)}
          </p>
        )}
      </div>

      {/* Luxury Scroll Snap Carousel */}
      <div
        className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 md:gap-8 pb-8 hide-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {testimonials.map(test => (
          <div
            key={test.id}
            className="stagger-card group snap-start shrink-0 w-[80vw] xs:w-[320px] sm:w-[360px] md:w-[390px] bg-white p-6 sm:p-8 rounded-[2px] border border-[#e4dcc8] hover:border-accent/65 hover:-translate-y-2 flex flex-col items-center text-center shadow-[0_6px_24px_rgba(18,28,42,0.03)] hover:shadow-[0_20px_44px_rgba(212,175,55,0.14)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] relative"
          >
            <span
              className="home-quote-mark font-serif text-5xl leading-none text-accent select-none mb-1"
              aria-hidden="true"
            >
              “
            </span>
            <div className="flex gap-1 text-accent mb-4 sm:mb-5">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`home-star-twinkle w-3.5 h-3.5 ${i < test.rating ? 'text-accent fill-accent' : 'text-[#e4dcc8]'
                    }`}
                />
              ))}
            </div>
            <p className="font-serif text-sm sm:text-base text-ink mb-6 italic font-light leading-relaxed">
              "{sanitizeText(test.review)}"
            </p>
            <div className="flex flex-col items-center gap-2.5 mt-auto">
              {test.photoUrl ? (
                <img
                  src={getImageUrl(test.photoUrl)}
                  alt={test.customerName}
                  loading="lazy"
                  className="w-12 h-12 rounded-full object-cover border border-accent/40 p-0.5"
                />
              ) : (
                <div className="w-11 h-11 rounded-full border border-accent/40 p-0.5 flex items-center justify-center">
                  <div className="w-full h-full bg-[#f5f1e8] rounded-full flex items-center justify-center text-accent font-serif text-base font-normal">
                    {test.customerName.charAt(0)}
                  </div>
                </div>
              )}
              <div>
                <h4 className="font-body-md text-xs sm:text-sm text-ink tracking-wider uppercase font-semibold">
                  {test.customerName}
                </h4>
                {(test.isVerifiedPurchase === true || test.verifiedPurchase === true || test.verified === true) && (
                  <p className="text-[9px] text-accent uppercase tracking-[0.2em] mt-0.5 font-medium">
                    Verified Buyer
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </section>
  );
};
