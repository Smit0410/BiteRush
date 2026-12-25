import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Utensils,
  ShoppingBag,
  Smile,
  Tag,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import couponService from '../../services/couponService';
import Spinner from '../../components/common/Spinner';
import SearchBar from '../../components/common/SearchBar';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';
import {
  RewardsSummaryStrip,
  DealOfTheDaySection,
  RecommendedForYouSection,
} from '../../components/reward/HomeRewardSections';

// Each category gets its own illustration, drawn in one consistent gouache style.
const CATEGORIES = [
  { name: 'Biryani', image: '/categories/biryani.jpg' },
  { name: 'Pizza', image: '/categories/pizza.jpg' },
  { name: 'Burger', image: '/categories/burger.jpg' },
  { name: 'South Indian', image: '/categories/south-indian.jpg' },
  { name: 'Chinese', image: '/categories/chinese.jpg' },
  { name: 'Gujarati Thali', image: '/categories/gujarati-thali.jpg' },
  { name: 'Desserts', image: '/categories/desserts.jpg' },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Choose Your Kitchen',
    description: 'Browse thali houses, biryani handis and chaat corners across Ahmedabad.',
    icon: Utensils,
  },
  {
    step: 2,
    title: 'Build Your Thali',
    description: 'Pick your favourites, apply a coupon and check out in under a minute.',
    icon: ShoppingBag,
  },
  {
    step: 3,
    title: 'Served Hot at Home',
    description: 'Track your rider live and eat while everything is still steaming.',
    icon: Smile,
  },
];

const HomePage = () => {
  const navigate = useNavigate();
  const [featuredRestaurants, setFeaturedRestaurants] = useState([]);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const categoryRail = useRef(null);
  const [railEdges, setRailEdges] = useState({ start: true, end: false });

  const syncRailEdges = useCallback(() => {
    const rail = categoryRail.current;
    if (!rail) return;
    setRailEdges({
      start: rail.scrollLeft <= 4,
      end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    syncRailEdges();
    window.addEventListener('resize', syncRailEdges);
    return () => window.removeEventListener('resize', syncRailEdges);
  }, [syncRailEdges]);

  const scrollCategories = (direction) => {
    const rail = categoryRail.current;
    if (!rail) return;

    const maxLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const distance = direction * Math.max(rail.clientWidth * 0.7, 240);
    const start = rail.scrollLeft;
    const target = Math.min(Math.max(start + distance, 0), maxLeft);
    rail.scrollBy({ left: distance, behavior: 'smooth' });

    // A few Chromium builds ship with native smooth scrolling disabled, which
    // silently swallows scrollBy({ behavior: 'smooth' }). Jump if nothing moved.
    window.setTimeout(() => {
      if (Math.abs(rail.scrollLeft - start) < 8) {
        rail.scrollLeft = target;
        // These builds also report a programmatic jump late, so derive the
        // arrow state from the target instead of reading scrollLeft back.
        setRailEdges({ start: target <= 4, end: target >= maxLeft - 4 });
      } else {
        syncRailEdges();
      }
    }, 260);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [resResponse, couponResponse] = await Promise.allSettled([
          restaurantService.getAll({ limit: 6 }),
          couponService.getActive(),
        ]);

        if (resResponse.status === 'fulfilled') {
          const resData = resResponse.value?.data || resResponse.value;
          setFeaturedRestaurants(resData?.restaurants || resData || []);
        } else {
          console.error('Error fetching restaurants', resResponse.reason);
        }

        if (couponResponse.status === 'fulfilled') {
          const coupData = couponResponse.value?.data || couponResponse.value;
          setActiveCoupons(Array.isArray(coupData) ? coupData.slice(0, 3) : []);
        } else {
          console.error('Error fetching coupons', couponResponse.reason);
        }
      } catch (err) {
        setToast({ message: 'Failed to load some homepage content', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSearch = (query) => {
    if (query?.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const copyCouponCode = (code) => {
    navigator.clipboard.writeText(code);
    setToast({ message: `Coupon code "${code}" copied!`, type: 'success' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Hero — madder block with rangoli texture and a gold arch */}
      <section className="relative overflow-hidden bg-primary text-[#FBF1E4]">
        <div className="absolute inset-0 bg-mandala opacity-[0.14] pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gold/40" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-20 grid lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-12 items-center">
          <div className="space-y-6 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-[#5A1A19]/70 px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#F2D69A]">
              <span aria-hidden>🪔</span> Ahmedabad&apos;s traditional kitchens, one app
            </span>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight">
              Ghar Ka Khana,
              <br />
              <span className="text-gold-gradient">Delivered Warm</span>
            </h1>

            <p className="text-base sm:text-lg text-[#E7D3B4] max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Handi biryanis, unlimited Gujarati thali, tandoori breads and chaat from kitchens that have been
              feeding this city for decades.
            </p>

            <div className="max-w-xl mx-auto lg:mx-0 pt-2">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Search for a thali, biryani, chaat or kitchen..."
                className="w-full shadow-2xl "
              />
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9AE85] mr-1">Popular</span>
              {CATEGORIES.slice(0, 5).map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => navigate(`/restaurants?cuisine=${encodeURIComponent(cat.name)}`)}
                  className="rounded-full border border-gold/35 bg-[#5A1A19]/60 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#F3E1C8] hover:border-gold hover:bg-gold hover:text-primary transition-all duration-200"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Arched hero photo */}
          <div className="relative hidden lg:flex justify-center">
            <div className="absolute -inset-4 rounded-t-[9rem] border border-gold/35" />
            <div className="absolute -inset-8 rounded-t-[10rem] border border-gold/15" />
            <img
              src={getImageUrl('/uploads/demo/gujarati-g1.jpg')}
              alt="Traditional Gujarati thali"
              className="arch-frame relative w-full max-w-[380px] h-[420px] object-cover ring-1 ring-gold/40 shadow-2xl"
            />
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-gold/50 bg-cream px-5 py-2 text-center shadow-lg">
              <p className="font-display text-sm text-primary leading-none">Thali · Biryani · Chaat</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="bg-cream-deep border-b border-[#E4CFA6]">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-around gap-3 text-center">
          {[
            { value: '25+', label: 'Home kitchens' },
            { value: '250+', label: 'Dishes on the menu' },
            { value: '30 min', label: 'Average delivery' },
            { value: '#1', label: 'Food app for thali lovers' },
          ].map((stat, index) => (
            <div key={stat.label} className="flex items-center gap-4">
              {index > 0 && <span className="hidden sm:block h-6 w-px bg-[#DCC49B]" />}
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl text-primary">{stat.value}</span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-ink-soft font-semibold">
                  {stat.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Compact rewards strip for signed-in customers */}
        <RewardsSummaryStrip />

        {/* Categories */}
        <section>
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="ornament justify-start mb-2">
                <span aria-hidden className="text-sm">❖</span>
              </div>
              <h2 className="text-2xl sm:text-3xl text-primary">What Are You Craving?</h2>
              <p className="text-ink-soft text-sm mt-1">Cuisines Ahmedabad orders the most, all day long</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCategories(-1)}
                disabled={railEdges.start}
                aria-label="Scroll categories left"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#E4CFA6] bg-cream-card text-primary shadow-sm transition-all duration-200 hover:border-gold hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#E4CFA6] disabled:hover:bg-cream-card"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCategories(1)}
                disabled={railEdges.end}
                aria-label="Scroll categories right"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#E4CFA6] bg-cream-card text-primary shadow-sm transition-all duration-200 hover:border-gold hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#E4CFA6] disabled:hover:bg-cream-card"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Link
                to="/categories"
                className="ml-1 text-secondary hover:text-primary font-semibold text-sm flex items-center gap-1 transition-colors"
              >
                See All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div
            ref={categoryRail}
            onScroll={syncRailEdges}
            className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => navigate(`/restaurants?cuisine=${encodeURIComponent(cat.name)}`)}
                className="group relative w-[8.5rem] shrink-0 overflow-hidden rounded-[1.4rem] border border-[#E4CFA6] bg-cream-card text-left shadow-temple transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/70 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60 sm:w-[9.5rem]"
              >
                <span className="relative block aspect-[4/5] overflow-hidden bg-cream-deep">
                  <img
                    src={cat.image}
                    alt={`${cat.name} dishes`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[600ms] ease-out group-hover:scale-[1.07]"
                  />
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2B1A14]/85 via-[#2B1A14]/20 to-transparent" />
                  <span className="pointer-events-none absolute inset-x-3 top-3 h-px bg-gradient-to-r from-gold/70 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1.5 p-3">
                    <span className="font-display text-[13px] leading-tight tracking-wide text-[#FFF8EA] sm:text-sm">
                      {cat.name}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 translate-x-1 text-gold-light opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Offers */}
        {activeCoupons.length > 0 && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <h2 className="text-2xl sm:text-3xl text-primary">Today&apos;s Deals</h2>
                <p className="text-ink-soft text-sm mt-1">Codes you can copy and use at checkout</p>
              </div>
              <Link
                to="/offers"
                className="text-secondary hover:text-primary font-semibold text-sm flex items-center gap-1"
              >
                All Offers <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activeCoupons.map((coupon) => (
                <div
                  key={coupon._id || coupon.code}
                  className="relative overflow-hidden rounded-xl bg-[#FFFBF3] border border-[#E4CFA6] shadow-temple"
                >
                  {/* Ticket top band */}
                  <div className="relative bg-primary px-5 py-3">
                    <div className="absolute inset-0 bg-mandala opacity-[0.16]" />
                    <div className="relative flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F2D69A]">
                        <Tag className="w-3 h-3" /> Deal
                      </span>
                      <span className="text-[11px] text-[#E7D3B4] font-medium">
                        Min ₹{coupon.minOrderAmount || 149}
                      </span>
                    </div>
                    <h3 className="relative mt-2 font-display text-2xl text-[#FBF1E4]">
                      {coupon.title || `${coupon.discountValue}% OFF`}
                    </h3>
                  </div>

                  <div className="p-5 space-y-4">
                    <p className="text-ink-soft text-xs leading-relaxed line-clamp-2">
                      {coupon.description || 'Special limited-time deal on your favourite dishes.'}
                    </p>

                    <div className="pt-3 border-t border-dashed border-[#DCC49B] flex items-center justify-between gap-3">
                      <span className="font-display tracking-[0.18em] text-primary text-sm bg-cream-deep px-3 py-1 rounded border border-[#DCC49B]">
                        {coupon.code}
                      </span>
                      <button
                        onClick={() => copyCouponCode(coupon.code)}
                        className="bg-secondary hover:bg-secondary-dark text-[#FFF8EA] font-bold text-xs px-4 py-2 rounded border border-gold/40 transition-colors"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Deal of the Day from live admin-configured deals */}
        <DealOfTheDaySection />

        {/* Featured restaurants */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2 className="text-2xl sm:text-3xl text-primary">Kitchens Worth the Wait</h2>
              <p className="text-ink-soft text-sm mt-1">Handpicked thali houses and biryani masters</p>
            </div>
            <Link
              to="/restaurants"
              className="text-secondary hover:text-primary font-semibold text-sm flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredRestaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredRestaurants.map((restaurant) => (
                <RestaurantCard key={restaurant._id} restaurant={restaurant} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No restaurants found"
              description="Check back later as new partner restaurants join BiteRush."
            />
          )}
        </section>

        {/* Personalised recommendations */}
        <RecommendedForYouSection />

        {/* How it works */}
        <section className="relative overflow-hidden rounded-xl border border-[#E4CFA6] bg-cream-card p-6 sm:p-12 shadow-temple">
          <div className="absolute inset-0 bg-weave opacity-60 pointer-events-none" />
          <div className="relative text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl text-primary">How BiteRush Works</h2>
            <div className="ornament my-3">
              <span aria-hidden className="text-xs">❖</span>
            </div>
            <p className="text-ink-soft text-sm">Three steps between you and a hot thali</p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const IconComp = step.icon;
              return (
                <div key={step.step} className="text-center flex flex-col items-center">
                  <div className="relative mb-6">
                    <div className="w-20 h-20 rounded-full bg-cream-deep text-primary flex items-center justify-center border border-gold/50 shadow-inner">
                      <IconComp className="w-9 h-9 text-secondary" />
                    </div>
                    <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-primary text-[#F7E7C8] font-display text-sm flex items-center justify-center ring-1 ring-gold/60">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="text-lg text-primary mb-2">{step.title}</h3>
                  <p className="text-ink-soft text-sm leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Food For Everyone */}
        <section className="relative overflow-hidden rounded-xl bg-primary text-[#FBF1E4] p-6 sm:p-12 shadow-xl">
          <div className="absolute inset-0 bg-mandala opacity-[0.12] pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-px bg-gold/40" />
          <div className="relative max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2D69A]">
              <HeartHandshake className="w-4 h-4" /> Social Initiative
            </div>
            <h2 className="text-3xl sm:text-4xl leading-tight">Food For Everyone: No One Goes Hungry</h2>
            <p className="text-[#E7D3B4] text-sm sm:text-base leading-relaxed">
              Have surplus food from a function or kitchen? Share it with families nearby. Need a meal? Claim
              freshly cooked food, safely and with dignity.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                to="/food-for-everyone"
                className="bg-secondary hover:bg-secondary-dark text-[#FFF8EA] font-bold px-6 py-3 rounded-lg border border-gold/50 transition duration-200 shadow-lg flex items-center gap-2 text-sm"
              >
                Donate or Claim Food <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="hidden lg:block absolute right-12 bottom-4 text-9xl opacity-[0.12] select-none" aria-hidden>
            🍲
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
