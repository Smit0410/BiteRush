import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Flame,
  Tag,
  ArrowRight,
  Clock,
  Plus,
  Sparkles,
  Gift,
  Copy,
  Check,
  Utensils,
  Wallet,
} from 'lucide-react';
import loyaltyService from '../../services/loyaltyService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import getImageUrl from '../../utils/imageUrl';

const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

const formatEnd = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

const SectionHeader = ({ eyebrow, title, subtitle, to, linkLabel }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
    <div>
      {eyebrow && (
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-secondary mb-1.5">
          {eyebrow}
        </span>
      )}
      <h2 className="text-2xl sm:text-3xl text-primary">{title}</h2>
      {subtitle && <p className="text-ink-soft text-sm mt-1">{subtitle}</p>}
    </div>
    {to && (
      <Link
        to={to}
        className="text-secondary hover:text-primary font-semibold text-sm flex items-center gap-1"
      >
        {linkLabel || 'View All'} <ArrowRight className="w-4 h-4" />
      </Link>
    )}
  </div>
);

/** Compact loyalty strip for signed-in customers: streak, points and referral. */
export const RewardsSummaryStrip = () => {
  const { user } = useAuth() || {};
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'customer') return;
    loyaltyService
      .getDashboard()
      .then((res) => setData(res?.data || res))
      .catch(() => {});
  }, [user]);

  if (!user || user.role !== 'customer' || !data) return null;

  const streak = data.streak;
  const referralCode = data.referral?.code || data.referralCode;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      setCopied(false);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-xl border border-[#E4CFA6] bg-cream-card shadow-temple">
      <div className="absolute inset-0 bg-weave opacity-50 pointer-events-none" />
      <div className="relative grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E9D9B8]">
        <Link to="/rewards" className="group p-5 flex items-center gap-3 hover:bg-cream/60 transition">
          <div className="w-11 h-11 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-ink-soft">
              Weekly streak
            </p>
            <p className="font-display text-lg text-primary leading-tight">
              {streak?.currentStreak || 0} week{streak?.currentStreak === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-ink-soft truncate">
              {streak?.thisWeek?.qualified
                ? 'This week is done — keep it going'
                : `Order ${money(data.settings?.minOrderValue)} to qualify`}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-secondary ml-auto shrink-0" />
        </Link>

        <Link to="/rewards" className="group p-5 flex items-center gap-3 hover:bg-cream/60 transition">
          <div className="w-11 h-11 rounded-xl bg-gold/20 text-[#8E4E14] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-ink-soft">
              BiteRush points
            </p>
            <p className="font-display text-lg text-primary leading-tight">
              {data.wallet?.balance || 0} pts
            </p>
            <p className="text-[11px] text-ink-soft truncate">
              {data.vouchers?.available?.length || 0} voucher
              {(data.vouchers?.available?.length || 0) === 1 ? '' : 's'} ready to use
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-secondary ml-auto shrink-0" />
        </Link>

        <div className="p-5 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-ink-soft">
              Refer a friend
            </p>
            <p className="font-mono text-xs font-bold text-primary truncate">{referralCode || '—'}</p>
            <button
              type="button"
              onClick={copyCode}
              disabled={!referralCode}
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:text-primary disabled:opacity-50"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : `Earn ${money(data.settings?.referralVoucherValue)} each`}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/** Deal of the Day cards built from real admin-configured deals. */
export const DealOfTheDaySection = () => {
  const navigate = useNavigate();
  const [deals, setDeals] = useState([]);

  useEffect(() => {
    loyaltyService
      .getDeals({ limit: 6 })
      .then((res) => {
        const payload = res?.data || res;
        setDeals(payload?.deals || []);
      })
      .catch(() => setDeals([]));
  }, []);

  if (deals.length === 0) return null;

  return (
    <section>
      <SectionHeader
        eyebrow={
          <>
            <Sparkles className="w-3.5 h-3.5" /> Today only
          </>
        }
        title="Deal of the Day"
        subtitle="Handpicked dishes at a special price, refreshed daily"
        to="/offers"
        linkLabel="All Offers"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {deals.map((deal) => {
          const restaurant = deal.restaurant;
          const dish = deal.dish;
          return (
            <article
              key={deal._id}
              className="group card overflow-hidden flex flex-col hover:-translate-y-1 transition-all duration-300"
            >
              <div className="relative h-44 overflow-hidden bg-[#5A1A19]">
                {getImageUrl(dish?.image) ? (
                  <img
                    src={getImageUrl(dish.image)}
                    alt={dish.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Utensils className="w-8 h-8 text-[#F3E1C8]/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#2B1A14]/80 via-transparent to-transparent" />

                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-secondary text-[#FFF8EA] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border border-gold/40">
                  <Tag className="w-3 h-3" /> {deal.discountPercent}% off
                </span>

                <div className="absolute bottom-3 left-3 right-3">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#E7D3B4] font-semibold truncate">
                    {restaurant?.name}
                  </p>
                  <h3 className="font-display text-lg text-[#FBF1E4] leading-tight truncate">
                    {dish?.name}
                  </h3>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-cream-card">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-primary leading-snug">{deal.title}</p>
                  {deal.description && (
                    <p className="text-xs text-ink-soft line-clamp-2 leading-relaxed">
                      {deal.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl text-primary">{money(deal.dealPrice)}</span>
                    <span className="text-xs text-ink-soft/60 line-through">
                      {money(deal.originalPrice)}
                    </span>
                  </div>

                  <p className="flex items-center gap-1 text-[11px] text-ink-soft">
                    <Clock className="w-3 h-3 text-secondary" /> Ends {formatEnd(deal.endDate)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#E9D9B8]">
                  <button
                    type="button"
                    onClick={() => navigate(`/restaurants/${restaurant?._id}`)}
                    className="flex-1 text-xs font-bold border border-primary/30 text-primary rounded-lg py-2 hover:bg-primary hover:text-[#F7E7C8] transition"
                  >
                    View Dish
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/restaurants/${restaurant?._id}`)}
                    className="flex-1 text-xs font-bold bg-secondary hover:bg-secondary-dark text-[#FFF8EA] rounded-lg py-2 border border-gold/40 transition"
                  >
                    Order Now
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

/** Personalised dish rail based on real order history. */
export const RecommendedForYouSection = () => {
  const navigate = useNavigate();
  const { user } = useAuth() || {};
  const { addToCart } = useCart() || {};
  const [section, setSection] = useState(null);
  const [notice, setNotice] = useState('');
  const [addingId, setAddingId] = useState('');

  useEffect(() => {
    loyaltyService
      .getRecommendations()
      .then((res) => {
        const payload = res?.data || res;
        const sections = payload?.sections || [];
        const dishSection =
          sections.find((s) => s.key === 'order_again' && s.type === 'dish') ||
          sections.find((s) => s.type === 'dish');
        if (dishSection) setSection(dishSection);
      })
      .catch(() => setSection(null));
  }, [user?._id]);

  if (!section || !section.items?.length) return null;

  const handleAdd = async (dishId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!addToCart) return;
    setAddingId(dishId);
    try {
      const result = await addToCart(dishId, 1);
      if (result?.conflict) {
        setNotice(result.message || 'Your cart has items from another restaurant.');
        setTimeout(() => setNotice(''), 4000);
      }
    } catch (error) {
      setNotice(error?.message || 'Could not add this dish to your cart');
      setTimeout(() => setNotice(''), 4000);
    } finally {
      setAddingId('');
    }
  };

  return (
    <section>
      <SectionHeader
        eyebrow={
          <>
            <Sparkles className="w-3.5 h-3.5" /> {section.title}
          </>
        }
        title="Picked For You"
        subtitle={section.subtitle}
        to="/restaurants"
        linkLabel="Browse More"
      />

      {notice && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {section.items.slice(0, 4).map((dish) => (
          <article
            key={dish._id}
            className="card overflow-hidden group hover:-translate-y-1 transition-all duration-300"
          >
            <button
              type="button"
              onClick={() => navigate(`/restaurants/${dish.restaurant?._id || dish.restaurant}`)}
              className="block w-full text-left"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-cream-deep">
                {getImageUrl(dish.image) ? (
                  <img
                    src={getImageUrl(dish.image)}
                    alt={dish.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Utensils className="w-7 h-7 text-ink-soft/30" />
                  </div>
                )}
                {dish.orderCount > 1 && (
                  <span className="absolute top-2 left-2 rounded-full bg-cream-card/95 border border-gold/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7E4A1B]">
                    Ordered {dish.orderCount}x
                  </span>
                )}
              </div>

              <div className="p-3.5 space-y-1">
                <h3 className="font-display text-sm text-primary leading-tight line-clamp-1">
                  {dish.name}
                </h3>
                <p className="text-[11px] text-ink-soft truncate">
                  {dish.restaurant?.name || 'BiteRush kitchen'}
                </p>
                <p className="font-bold text-sm text-primary">{money(dish.discountedPrice || dish.price)}</p>
              </div>
            </button>

            <div className="px-3.5 pb-3.5">
              <button
                type="button"
                onClick={() => handleAdd(dish._id)}
                disabled={addingId === dish._id || dish.isAvailable === false}
                className="w-full inline-flex items-center justify-center gap-1 bg-secondary hover:bg-secondary-dark disabled:bg-slate-200 disabled:text-slate-500 text-[#FFF8EA] text-[11px] font-bold py-1.5 rounded-lg border border-gold/40 transition"
              >
                <Plus className="w-3 h-3" />
                {dish.isAvailable === false ? 'Unavailable' : addingId === dish._id ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
