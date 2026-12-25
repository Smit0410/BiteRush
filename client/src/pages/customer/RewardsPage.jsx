import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Gift,
  Ticket,
  Copy,
  Share2,
  Cake,
  HeartHandshake,
  Coins,
  ChevronRight,
  Check,
  Lock,
  Clock,
  ArrowRight,
  Utensils,
  Wallet,
  Users,
  Sparkles,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import loyaltyService from '../../services/loyaltyService';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatRange = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  }
};

const SectionCard = ({ children, className = '' }) => (
  <section className={`bg-white rounded-3xl border border-slate-100 shadow-sm ${className}`}>
    {children}
  </section>
);

const SectionHeading = ({ icon: Icon, title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#B4691F] flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-[#4B1416] leading-tight">{title}</h2>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {action}
  </div>
);

const VoucherCard = ({ voucher, onCopy, copiedCode }) => {
  const isExpired = voucher.status === 'expired';
  const isUsed = voucher.status === 'used';
  const needsChoice = voucher.status === 'choice_pending' || voucher.voucherType === 'free_dish';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${
        isUsed || isExpired ? 'border-slate-200 bg-slate-50' : 'border-[#E4CFA6] bg-[#FFFBF3]'
      }`}
    >
      <div className={`px-4 py-3 ${isUsed || isExpired ? 'bg-slate-200' : 'bg-[#4B1416]'}`}>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isUsed || isExpired
                ? 'border-slate-400 text-slate-600'
                : 'border-[#C9A227]/60 text-[#F2D69A]'
            }`}
          >
            <Ticket className="w-3 h-3" />
            {voucher.source}
          </span>
          <span className={`text-[11px] font-semibold ${isUsed || isExpired ? 'text-slate-500' : 'text-[#E7D3B4]'}`}>
            {isExpired ? 'Expired' : isUsed ? 'Used' : `Valid till ${formatDate(voucher.expiryDate)}`}
          </span>
        </div>
        <h3
          className={`mt-1.5 text-base font-bold leading-tight ${
            isUsed || isExpired ? 'text-slate-600' : 'text-[#FBF1E4]'
          }`}
        >
          {voucher.title}
        </h3>
      </div>

      <div className="p-4 space-y-3">
        {voucher.description && (
          <p className="text-xs text-gray-600 leading-relaxed">{voucher.description}</p>
        )}

        {needsChoice && !isUsed && !isExpired && (
          <p className="text-[11px] font-semibold text-[#B4691F]">
            Choose your reward from the milestone section below.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#DCC49B]">
          <span className="font-mono tracking-[0.12em] text-xs font-bold text-[#4B1416] bg-[#F4E8D3] px-2.5 py-1 rounded border border-[#DCC49B]">
            {voucher.code}
          </span>
          <button
            type="button"
            onClick={() => onCopy(voucher.code)}
            disabled={isUsed || isExpired}
            className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-[#B4691F]/40 text-[#8E4E14] hover:bg-[#B4691F] hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copiedCode === voucher.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedCode === voucher.code ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
};

const RewardsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [voucherTab, setVoucherTab] = useState('available');
  const [claimTarget, setClaimTarget] = useState(null);
  const [choiceTarget, setChoiceTarget] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemedCode, setRedeemedCode] = useState('');

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await loyaltyService.getDashboard();
      setData(res?.data || res);
    } catch (error) {
      setToast({ message: error?.message || 'Failed to load your rewards', type: 'error' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const streak = data?.streak;
  const wallet = data?.wallet;
  const settings = data?.settings;
  const referral = data?.referral;
  const impact = data?.donationImpact;
  const vouchers = data?.vouchers || { available: [], used: [], expired: [] };

  const progressPercent = useMemo(() => {
    if (!streak) return 0;
    return Math.min(100, Math.round(((streak.weeksInCycle || 0) / 4) * 100));
  }, [streak]);

  const handleCopy = async (text, label = 'Copied') => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedCode(text);
      setToast({ message: `${label} to clipboard`, type: 'success' });
      setTimeout(() => setCopiedCode(''), 2000);
    } else {
      setToast({ message: 'Could not copy — please copy manually', type: 'error' });
    }
  };

  const handleShareReferral = async () => {
    const link = `${window.location.origin}/register?ref=${encodeURIComponent(referral?.code || '')}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join BiteRush',
          text: `Use my code ${referral?.code} and get ₹${settings?.referralVoucherValue} off your first BiteRush order.`,
          url: link,
        });
        return;
      } catch (error) {
        // User dismissed the share sheet — fall through to copying.
      }
    }
    handleCopy(link, 'Referral link copied');
  };

  const runClaim = async (week, choice) => {
    setClaiming(true);
    try {
      const res = await loyaltyService.claimMilestone(week, choice);
      setToast({ message: res?.message || 'Reward claimed', type: 'success' });
      setChoiceTarget(null);
      setClaimTarget(null);
      await load(true);
    } catch (error) {
      setToast({ message: error?.message || 'Could not claim this reward', type: 'error' });
    } finally {
      setClaiming(false);
    }
  };

  const handleRedeem = async () => {
    setRedeeming(true);
    try {
      const res = await loyaltyService.redeemPoints();
      const payload = res?.data || res;
      setRedeemedCode(payload?.couponCode || '');
      setToast({ message: res?.message || 'Points redeemed', type: 'success' });
      setRedeemOpen(false);
      await load(true);
    } catch (error) {
      setToast({ message: error?.message || 'Could not redeem points', type: 'error' });
    } finally {
      setRedeeming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle className="w-10 h-10 text-red-400" />
        <p className="text-sm text-gray-600">We could not load your rewards right now.</p>
        <button onClick={() => load()} className="btn-primary" type="button">
          Try Again
        </button>
      </div>
    );
  }

  const activeVoucherList = vouchers[voucherTab] || [];

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl bg-[#4B1416] text-[#FBF1E4] p-6 sm:p-8 shadow-xl">
          <div className="absolute inset-0 bg-mandala opacity-[0.12] pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2D69A]">
                <Sparkles className="w-3.5 h-3.5" /> {settings?.programName || 'BiteRush Rewards'}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                {streak?.currentStreak > 0
                  ? `${streak.currentStreak} Week Streak!`
                  : 'Start Your Rewards Streak'}
              </h1>
              <p className="text-xs sm:text-sm text-[#E7D3B4] max-w-xl">
                {streak?.cycleComplete
                  ? 'Your 4-week cycle is complete. Keep ordering weekly to start the next cycle.'
                  : streak?.currentStreak > 0
                  ? `One more qualifying week unlocks your next reward — a ${streak?.nextMilestone?.label || 'new reward'}.`
                  : `Place a qualifying order of ${money(settings?.minOrderValue)} or more this week to start earning.`}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 bg-white/10 border border-white/20 backdrop-blur-md rounded-2xl px-4 py-3">
                <div className="w-11 h-11 rounded-xl bg-[#B4691F] flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-amber-200 tracking-wider">Points</p>
                  <p className="text-xl font-black">{wallet?.balance ?? 0}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => load(true)}
                className="p-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition"
                aria-label="Refresh rewards"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Streak + progress */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SectionCard className="lg:col-span-2">
            <SectionHeading
              icon={Flame}
              title="Weekly Streak"
              subtitle={`One qualifying order per week keeps the fire alive (min ${money(settings?.minOrderValue)})`}
            />

            <div className="p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#B4691F] to-[#8E4E14] text-white flex items-center justify-center shadow-lg">
                    <Flame className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-3xl font-black text-[#4B1416] leading-none">
                      {streak?.currentStreak || 0}
                      <span className="text-sm font-bold text-gray-400 ml-1.5">
                        week{streak?.currentStreak === 1 ? '' : 's'}
                      </span>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Longest streak: {streak?.longestStreak || 0} weeks
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    This week
                  </p>
                  <p
                    className={`text-sm font-bold ${
                      streak?.thisWeek?.qualified ? 'text-green-700' : 'text-[#B4691F]'
                    }`}
                  >
                    {streak?.thisWeek?.qualified ? 'Qualified' : 'Not qualified yet'}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {formatRange(streak?.thisWeek?.startDate)} – {formatRange(streak?.thisWeek?.endDate)}
                  </p>
                </div>
              </div>

              {/* Monthly progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-gray-600">Monthly cycle progress</span>
                  <span className="text-[#B4691F]">{progressPercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B4691F] to-[#C9A227] transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Weekly timeline */}
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {(streak?.cycleWeeks || []).map((week) => (
                  <div
                    key={week.week}
                    className={`rounded-2xl border p-2.5 sm:p-3 text-center ${
                      week.completed
                        ? 'border-[#B4691F] bg-amber-50'
                        : week.isCurrent
                        ? 'border-dashed border-[#B4691F]/60 bg-white'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {week.completed ? (
                        <Check className="w-4 h-4 text-[#B4691F]" />
                      ) : week.isCurrent ? (
                        <Flame className="w-4 h-4 text-[#B4691F]" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-[#4B1416]">{week.label}</p>
                    <p className="text-[10px] text-gray-400 leading-tight mt-0.5">{week.dateRange}</p>
                  </div>
                ))}
              </div>

              {/* Recent weeks */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Last 8 weeks
                </p>
                <div className="flex items-end gap-1.5">
                  {(streak?.recentWeeks || []).map((week, idx, weeks) => (
                    <div key={week.key} className="flex-1 group relative min-w-0">
                      <div
                        className={`h-9 rounded-md border ${
                          week.completed
                            ? 'bg-[#B4691F]/80 border-[#B4691F]'
                            : week.isCurrent
                            ? 'bg-amber-100 border-[#B4691F] border-dashed'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      />
                      <p className="mt-1 text-[9px] text-center text-gray-400 truncate">{week.label}</p>
                      <span
                        className={`pointer-events-none absolute -top-7 hidden group-hover:block whitespace-nowrap rounded bg-[#4B1416] px-1.5 py-0.5 text-[9px] text-white ${
                          idx === 0
                            ? 'left-0'
                            : idx === weeks.length - 1
                            ? 'right-0'
                            : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        {week.orders} qualifying order{week.orders === 1 ? '' : 's'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3">
                <p className="text-xs text-[#7E4A1B] font-medium flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" />
                  Last qualifying order: {streak?.lastQualifyingOrderDate ? formatDate(streak.lastQualifyingOrderDate) : 'No qualifying order yet'}
                </p>
                <Link
                  to="/restaurants"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#4B1416] hover:text-[#B4691F]"
                >
                  Order now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </SectionCard>

          {/* Points wallet summary */}
          <SectionCard>
            <SectionHeading icon={Coins} title="Points Wallet" subtitle="Earn 5 points per ₹100 spent" />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl bg-[#4B1416] text-white p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-amber-200">Available</p>
                <p className="text-3xl font-black mt-0.5">{wallet?.balance ?? 0}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[10px] uppercase font-bold text-gray-400">Earned</p>
                  <p className="text-lg font-bold text-[#4B1416]">{wallet?.totalEarned ?? 0}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[10px] uppercase font-bold text-gray-400">Redeemed</p>
                  <p className="text-lg font-bold text-[#4B1416]">{wallet?.totalRedeemed ?? 0}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRedeemOpen(true)}
                disabled={(wallet?.balance || 0) < (wallet?.redeemPointsRequired || 100)}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#B4691F] hover:bg-[#8E4E14] disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold text-sm py-2.5 rounded-xl transition"
              >
                <Gift className="w-4 h-4" />
                Redeem {(wallet?.redeemPointsRequired || 100)} pts for {money(wallet?.redeemValue || 30)}
              </button>

              {redeemedCode && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-800">
                  Voucher ready: <strong className="font-mono">{redeemedCode}</strong>
                </div>
              )}

              <p className="text-[11px] text-gray-400 leading-relaxed">
                Points are credited only for delivered, paid orders of {money(settings?.minOrderValue)} or
                more. Delivery fees, taxes and discounts are excluded from earning.
              </p>
            </div>
          </SectionCard>
        </div>

        {/* Milestones */}
        <SectionCard>
          <SectionHeading
            icon={Trophy}
            title="Monthly Reward Milestones"
            subtitle={`Cycle ${streak?.cycleNumber || 1} · ${streak?.weeksInCycle || 0} of 4 weeks completed`}
          />
          <div className="p-5 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(streak?.milestones || []).map((milestone) => {
                const unlocked = (streak?.weeksInCycle || 0) >= milestone.week;
                const grant = (streak?.grants || []).find((g) => g.week === milestone.week);
                const claimed = grant?.status === 'claimed';
                const isChoice = milestone.rewardType === 'choice';

                return (
                  <div
                    key={milestone.week}
                    className={`relative rounded-2xl border p-4 flex flex-col justify-between ${
                      unlocked
                        ? 'border-[#B4691F]/50 bg-gradient-to-br from-[#FFFBF3] to-amber-50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            unlocked
                              ? 'bg-[#4B1416] text-[#F2D69A] border-[#4B1416]'
                              : 'bg-white text-gray-400 border-slate-200'
                          }`}
                        >
                          Week {milestone.week}
                        </span>
                        {claimed ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : unlocked ? (
                          <Gift className="w-4 h-4 text-[#B4691F]" />
                        ) : (
                          <Lock className="w-4 h-4 text-slate-300" />
                        )}
                      </div>

                      <div className="w-10 h-10 rounded-xl bg-white border border-[#E4CFA6] flex items-center justify-center text-[#B4691F]">
                        {isChoice ? <Utensils className="w-5 h-5" /> : <Gift className="w-5 h-5" />}
                      </div>

                      <p className="text-sm font-bold text-[#4B1416] leading-tight">{milestone.label}</p>
                      <p className="text-[11px] text-gray-500">
                        {milestone.rewardType === 'points'
                          ? `${milestone.points} points added to your wallet`
                          : isChoice
                          ? `Free dish worth ${money(milestone.freeDishValue)} or a ${money(milestone.value)} voucher`
                          : milestone.rewardType === 'free_delivery'
                          ? 'Delivery fee waived on your next order'
                          : `Flat ${money(milestone.value)} off your next order`}
                      </p>
                    </div>

                    <div className="pt-4">
                      {unlocked ? (
                        claimed ? (
                          <span className="block text-center text-[11px] font-bold text-green-700 bg-green-50 border border-green-200 rounded-lg py-2">
                            Claimed
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              isChoice
                                ? setChoiceTarget(milestone)
                                : setClaimTarget(milestone)
                            }
                            className="w-full bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-[11px] font-bold py-2 rounded-lg transition"
                          >
                            Claim Reward
                          </button>
                        )
                      ) : (
                        <span className="block text-center text-[11px] font-semibold text-gray-400 bg-white border border-slate-200 rounded-lg py-2">
                          {milestone.week - (streak?.weeksInCycle || 0)} week
                          {milestone.week - (streak?.weeksInCycle || 0) === 1 ? '' : 's'} to unlock
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SectionCard>

        {/* Vouchers */}
        <SectionCard>
          <SectionHeading
            icon={Ticket}
            title="Your Vouchers"
            subtitle="Copy a code and apply it at checkout"
            action={
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {['available', 'used', 'expired'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setVoucherTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize transition ${
                      voucherTab === tab ? 'bg-white text-[#4B1416] shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    {tab} ({vouchers[tab]?.length || 0})
                  </button>
                ))}
              </div>
            }
          />

          <div className="p-5 sm:p-6 space-y-4">
            <div className="sm:hidden flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {['available', 'used', 'expired'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setVoucherTab(tab)}
                  className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] font-bold capitalize transition ${
                    voucherTab === tab ? 'bg-white text-[#4B1416] shadow-sm' : 'text-gray-500'
                  }`}
                >
                  {tab} ({vouchers[tab]?.length || 0})
                </button>
              ))}
            </div>

            {activeVoucherList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeVoucherList.map((voucher) => (
                  <VoucherCard
                    key={voucher._id}
                    voucher={voucher}
                    onCopy={(code) => handleCopy(code, 'Voucher code copied')}
                    copiedCode={copiedCode}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-10 space-y-2">
                <Ticket className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-gray-600">
                  No {voucherTab} vouchers yet
                </p>
                <p className="text-xs text-gray-400">
                  Keep your weekly streak alive to unlock milestone vouchers.
                </p>
              </div>
            )}
          </div>
        </SectionCard>

        {/* Referral + Birthday */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard>
            <SectionHeading
              icon={Users}
              title="Refer & Earn"
              subtitle={`You and your friend each get ${money(referral?.rewardPerReferral)} after their first order`}
            />

            <div className="p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl border border-dashed border-[#B4691F]/50 bg-amber-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8E4E14]">
                  Your referral code
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm sm:text-base font-black text-[#4B1416] tracking-wider">
                    {referral?.code || data?.referralCode || '—'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(referral?.code || '', 'Referral code copied')}
                      className="p-2 rounded-lg bg-white border border-[#DCC49B] text-[#8E4E14] hover:bg-[#FFFBF3]"
                      aria-label="Copy referral code"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleShareReferral}
                      className="p-2 rounded-lg bg-[#4B1416] text-white hover:bg-[#6B1D1D]"
                      aria-label="Share referral link"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-3 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 sm:p-3">
                  <p className="text-lg font-bold text-[#4B1416]">{referral?.totalReferrals || 0}</p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Invited</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 sm:p-3">
                  <p className="text-lg font-bold text-green-700">{referral?.completedReferrals || 0}</p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Rewarded</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 sm:p-3">
                  <p className="text-lg font-bold text-[#B4691F]">{money(referral?.totalEarned || 0)}</p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Earned</p>
                </div>
              </div>

              {referral?.history?.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {referral.history.map((entry) => (
                    <div
                      key={entry._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#4B1416] truncate">{entry.name}</p>
                        <p className="text-[10px] text-gray-400">
                          Joined {formatDate(entry.joinedAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          entry.status === 'completed'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : entry.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        {entry.status === 'completed'
                          ? `+${money(entry.reward)}`
                          : entry.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-3">
                  No invites yet. Share your code to start earning.
                </p>
              )}
            </div>
          </SectionCard>

          <SectionCard>
            <SectionHeading icon={Cake} title="Birthday Surprise" subtitle="A gift during your birthday month" />
            <div className="p-5 sm:p-6 space-y-4">
              {data?.birthday?.voucher ? (
                <div className="rounded-2xl border border-[#E4CFA6] bg-gradient-to-br from-amber-50 to-[#FFFBF3] p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#4B1416] text-[#F2D69A] flex items-center justify-center">
                      <Cake className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#4B1416]">
                        Happy Birthday Month!
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Valid till {formatDate(data.birthday.voucher.expiryDate)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600">{data.birthday.voucher.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#DCC49B]">
                    <span className="font-mono text-xs font-bold text-[#4B1416]">
                      {data.birthday.voucher.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(data.birthday.voucher.code, 'Birthday voucher copied')}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8E4E14] hover:text-[#4B1416]"
                    >
                      <Copy className="w-3 h-3" /> Copy code
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <Cake className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-gray-600">
                    {data?.birthday?.dateOfBirth
                      ? 'Your birthday treat arrives during your birthday month'
                      : 'Add your date of birth to unlock a birthday treat'}
                  </p>
                  <p className="text-xs text-gray-400 max-w-xs mx-auto">
                    {data?.birthday?.dateOfBirth
                      ? `We will generate a ${money(settings?.birthdayRewardValue)} voucher automatically.`
                      : 'We only use it to send a reward — never shown publicly.'}
                  </p>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#B4691F] hover:text-[#4B1416]"
                  >
                    Update profile <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </SectionCard>
        </div>

        {/* Donation impact */}
        <SectionCard>
          <SectionHeading
            icon={HeartHandshake}
            title="Your Food Donation Impact"
            subtitle="Every completed donation can earn bonus points"
          />
          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Donations made', value: impact?.totalDonations ?? 0, icon: HeartHandshake },
                { label: 'Meals contributed', value: impact?.mealsContributed ?? 0, icon: Utensils },
                { label: 'Successfully claimed', value: impact?.claimed ?? 0, icon: Check },
                { label: 'Completed', value: impact?.completed ?? 0, icon: TrendingUp },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <stat.icon className="w-4 h-4 text-[#B4691F] mb-2" />
                  <p className="text-xl font-black text-[#4B1416]">{stat.value}</p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#4B1416] text-[#FBF1E4] p-5">
              <p className="text-sm leading-relaxed">
                {impact?.mealsContributed > 0
                  ? `You have helped contribute ${impact.mealsContributed} meal${impact.mealsContributed === 1 ? '' : 's'} to people in need.`
                  : (impact?.totalDonations || 0) > 0
                  ? 'Your donation is on its way to a family — meals are counted once the food is claimed.'
                  : 'Your first donation can put a warm meal in someone’s hands today.'}
              </p>
              <p className="text-[11px] text-[#E7D3B4] mt-2">
                Across BiteRush, {impact?.community?.mealsShared || 0} meals have been shared through{' '}
                {impact?.community?.totalDonations || 0} donations.
              </p>
              <Link
                to="/food-for-everyone"
                className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-[#F2D69A] hover:text-white"
              >
                Donate food <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {impact?.history?.length > 0 && (
              <div className="space-y-2">
                {impact.history.map((entry) => (
                  <div
                    key={entry._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#4B1416] truncate">{entry.foodName}</p>
                      <p className="text-[10px] text-gray-400">
                        {entry.quantity} {entry.unit} · {formatDate(entry.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-50 text-slate-600 border-slate-200 capitalize">
                      {entry.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>

        {/* Points ledger */}
        <SectionCard>
          <SectionHeading icon={Coins} title="Rewards Transaction History" subtitle="Every point earned and redeemed" />
          <div className="p-5 sm:p-6">
            {wallet?.transactions?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-slate-100">
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 pr-3">Activity</th>
                      <th className="py-2.5 pr-3">Reference</th>
                      <th className="py-2.5 pr-3 text-right">Points</th>
                      <th className="py-2.5 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wallet.transactions.map((txn) => (
                      <tr key={txn._id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3 text-gray-500 whitespace-nowrap">
                          {formatDate(txn.createdAt)}
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#4B1416] capitalize">
                            {(txn.activityType || txn.type).replace(/_/g, ' ')}
                          </p>
                          <p className="text-[10px] text-gray-400 line-clamp-1">{txn.reason}</p>
                        </td>
                        <td className="py-3 pr-3 text-gray-500 whitespace-nowrap">
                          {txn.order?.orderNumber || '—'}
                        </td>
                        <td
                          className={`py-3 pr-3 text-right font-bold whitespace-nowrap ${
                            txn.points > 0 ? 'text-green-700' : 'text-red-600'
                          }`}
                        >
                          {txn.points > 0 ? `+${txn.points}` : txn.points}
                        </td>
                        <td className="py-3 text-right font-semibold text-gray-700">
                          {txn.balanceAfter ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 space-y-2">
                <Coins className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-gray-600">No points activity yet</p>
                <p className="text-xs text-gray-400">
                  Complete a qualifying order to earn your first BiteRush points.
                </p>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Claim confirmation (points / vouchers) */}
      <ConfirmDialog
        isOpen={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        onConfirm={() => runClaim(claimTarget.week)}
        title={`Claim Week ${claimTarget?.week || ''} Reward`}
        message={`Add "${claimTarget?.label || ''}" to your BiteRush wallet now?`}
        confirmLabel="Claim Reward"
        variant="primary"
        loading={claiming}
      />

      {/* Week 4 choice */}
      <Modal
        isOpen={Boolean(choiceTarget)}
        onClose={() => setChoiceTarget(null)}
        title="Choose Your 4-Week Reward"
        size="md"
      >
        <p className="text-xs text-gray-500 mb-4">
          You can claim one option for this milestone. The choice cannot be changed later.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={claiming}
            onClick={() => runClaim(choiceTarget.week, 'free_dish')}
            className="text-left rounded-2xl border border-[#E4CFA6] bg-[#FFFBF3] p-4 hover:border-[#B4691F] transition disabled:opacity-60"
          >
            <Utensils className="w-5 h-5 text-[#B4691F] mb-2" />
            <p className="text-sm font-bold text-[#4B1416]">Free Dish Voucher</p>
            <p className="text-[11px] text-gray-500 mt-1">
              Worth up to {money(choiceTarget?.freeDishValue)} off a single dish.
            </p>
          </button>
          <button
            type="button"
            disabled={claiming}
            onClick={() => runClaim(choiceTarget.week, 'discount')}
            className="text-left rounded-2xl border border-[#E4CFA6] bg-[#FFFBF3] p-4 hover:border-[#B4691F] transition disabled:opacity-60"
          >
            <Ticket className="w-5 h-5 text-[#B4691F] mb-2" />
            <p className="text-sm font-bold text-[#4B1416]">{money(choiceTarget?.value)} Discount Voucher</p>
            <p className="text-[11px] text-gray-500 mt-1">
              Flat {money(choiceTarget?.value)} off any eligible order.
            </p>
          </button>
        </div>
      </Modal>

      {/* Redeem points */}
      <ConfirmDialog
        isOpen={redeemOpen}
        onClose={() => setRedeemOpen(false)}
        onConfirm={handleRedeem}
        title="Redeem Points"
        message={`Convert ${wallet?.redeemPointsRequired || 100} points into a ${money(
          wallet?.redeemValue || 30
        )} voucher? Your remaining balance will be ${Math.max(
          0,
          (wallet?.balance || 0) - (wallet?.redeemPointsRequired || 100)
        )} points.`}
        confirmLabel="Redeem Now"
        variant="primary"
        loading={redeeming}
      />
    </div>
  );
};

export default RewardsPage;
