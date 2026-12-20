import React, { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  Users,
  Coins,
  Ticket,
  Gift,
  Settings,
  BarChart2,
  RefreshCw,
  Save,
  Plus,
  Minus,
  HeartHandshake,
  Trophy,
  Loader2,
  Search,
} from 'lucide-react';
import loyaltyService from '../../services/loyaltyService';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart2 },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Rules & Settings', icon: Settings },
  { id: 'vouchers', label: 'Vouchers', icon: Ticket },
  { id: 'referrals', label: 'Referrals', icon: Gift },
];

const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const formatDate = (v) =>
  v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const StatCard = ({ label, value, icon: Icon, tone = 'primary', note }) => {
  const tones = {
    primary: 'bg-[#4B1416] text-[#F2D69A]',
    amber: 'bg-amber-100 text-[#8E4E14]',
    green: 'bg-green-100 text-green-700',
    slate: 'bg-slate-100 text-slate-600',
    red: 'bg-red-100 text-red-700',
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="mt-3 text-2xl font-black text-[#4B1416]">{value}</p>
      <p className="text-[11px] uppercase tracking-wider font-bold text-gray-400">{label}</p>
      {note && <p className="text-[11px] text-gray-400 mt-1">{note}</p>}
    </div>
  );
};

const ManageLoyaltyPage = () => {
  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [referrals, setReferrals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState(null);

  const [customerSearch, setCustomerSearch] = useState('');
  const [voucherStatus, setVoucherStatus] = useState('');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustPoints, setAdjustPoints] = useState('50');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, c, s, v, r] = await Promise.allSettled([
        loyaltyService.getAnalytics(),
        loyaltyService.getCustomers({ limit: 50, search: customerSearch || undefined }),
        loyaltyService.getSettings(),
        loyaltyService.getAdminVouchers({ limit: 50, status: voucherStatus || undefined }),
        loyaltyService.getAdminReferrals(),
      ]);

      if (a.status === 'fulfilled') setAnalytics(a.value?.data || a.value);
      if (c.status === 'fulfilled') {
        const payload = c.value?.data || c.value;
        setCustomers(payload?.customers || []);
      }
      if (s.status === 'fulfilled') {
        const payload = s.value?.data || s.value;
        setSettings(payload);
      }
      if (v.status === 'fulfilled') {
        const payload = v.value?.data || v.value;
        setVouchers(payload?.vouchers || []);
      }
      if (r.status === 'fulfilled') setReferrals(r.value?.data || r.value);
    } catch (error) {
      setToast({ message: error?.message || 'Failed to load loyalty data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [customerSearch, voucherStatus]);

  useEffect(() => {
    load();
    // Reload when filters change; the handler is already memoised on them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerSearch, voucherStatus]);

  const updateSetting = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const updateMilestone = (index, field, value) => {
    setSettings((prev) => {
      const milestones = [...(prev.milestones || [])];
      milestones[index] = { ...milestones[index], [field]: value };
      return { ...prev, milestones };
    });
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const payload = {
        minOrderValue: settings.minOrderValue,
        pointsPerHundred: settings.pointsPerHundred,
        firstOrderBonus: settings.firstOrderBonus,
        streakCompleteBonus: settings.streakCompleteBonus,
        redeemPointsRequired: settings.redeemPointsRequired,
        redeemValue: settings.redeemValue,
        voucherValidityDays: settings.voucherValidityDays,
        referralEnabled: settings.referralEnabled,
        referralBonus: settings.referralBonus,
        referralVoucherValue: settings.referralVoucherValue,
        donationRewardsEnabled: settings.donationRewardsEnabled,
        donationPoints: settings.donationPoints,
        birthdayEnabled: settings.birthdayEnabled,
        birthdayRewardType: settings.birthdayRewardType,
        birthdayRewardValue: settings.birthdayRewardValue,
        birthdayDishValue: settings.birthdayDishValue,
        birthdayVoucherDays: settings.birthdayVoucherDays,
        loyaltyEnabled: settings.loyaltyEnabled,
        milestones: settings.milestones,
      };

      const res = await loyaltyService.updateSettings(payload);
      setToast({ message: res?.message || 'Settings saved', type: 'success' });
      await load();
    } catch (error) {
      setToast({ message: error?.message || 'Could not save settings', type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAdjustPoints = async () => {
    setAdjusting(true);
    try {
      const res = await loyaltyService.adjustPoints({
        userId: adjustTarget._id,
        points: Number(adjustPoints),
        reason: adjustReason || 'Manual adjustment by admin',
      });
      setToast({ message: res?.message || 'Points adjusted', type: 'success' });
      setAdjustTarget(null);
      setAdjustReason('');
      setAdjustPoints('50');
      await load();
    } catch (error) {
      setToast({ message: error?.message || 'Could not adjust points', type: 'error' });
    } finally {
      setAdjusting(false);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const totals = analytics?.totals || {};

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Rewards &amp; Loyalty Management</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Streaks, points, vouchers, referrals and deals across the platform
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-2 rounded-xl hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex overflow-x-auto gap-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                tab === item.id ? 'bg-[#4B1416] text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Enrolled Customers" value={totals.enrolledCustomers || 0} icon={Users} />
              <StatCard label="Active Weekly Streaks" value={totals.activeWeeklyStreaks || 0} icon={Flame} tone="amber" />
              <StatCard label="4-Week Achievers" value={totals.customersCompleting4Weeks || 0} icon={Trophy} tone="green" />
              <StatCard label="Points Distributed" value={totals.totalPointsDistributed || 0} icon={Coins} />
              <StatCard label="Points Redeemed" value={totals.totalPointsRedeemed || 0} icon={Coins} tone="slate" />
              <StatCard label="Vouchers Issued" value={totals.totalVouchers || 0} icon={Ticket} tone="amber" />
              <StatCard label="Successful Referrals" value={totals.totalSuccessfulReferrals || 0} icon={Gift} tone="green" />
              <StatCard
                label="Donation Points Paid"
                value={analytics?.donationStats?.pointsIssued || 0}
                icon={HeartHandshake}
                tone="red"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#4B1416]">Voucher Status</h2>
                </div>
                <div className="p-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-green-50 border border-green-100 p-3">
                    <p className="text-xl font-black text-green-700">{totals.vouchersAvailable || 0}</p>
                    <p className="text-[10px] uppercase font-bold text-gray-500">Available</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xl font-black text-slate-600">{totals.vouchersUsed || 0}</p>
                    <p className="text-[10px] uppercase font-bold text-gray-500">Used</p>
                  </div>
                  <div className="rounded-xl bg-red-50 border border-red-100 p-3">
                    <p className="text-xl font-black text-red-700">{totals.vouchersExpired || 0}</p>
                    <p className="text-[10px] uppercase font-bold text-gray-500">Expired</p>
                  </div>
                </div>
                <div className="px-5 pb-5 text-xs text-gray-500 space-y-1">
                  <p>Average active streak: <strong>{totals.averageStreak || 0} weeks</strong></p>
                  <p>Longest live streak: <strong>{totals.longestActiveStreak || 0} weeks</strong></p>
                  <p>Pending referrals: <strong>{totals.pendingReferrals || 0}</strong></p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#4B1416]">Most Popular Daily Deals</h2>
                  <p className="text-[11px] text-gray-400">Ranked by real orders placed since each deal started</p>
                </div>
                <div className="p-5 space-y-2">
                  {analytics?.popularDeals?.length ? (
                    analytics.popularDeals.map((deal, index) => (
                      <div
                        key={deal._id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#4B1416] truncate">
                            {index + 1}. {deal.title}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {deal.dish} · {deal.restaurant}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-[#B4691F]">{deal.orderCount} orders</p>
                          <p className="text-[10px] text-gray-400">{deal.isActive ? 'Active' : 'Inactive'}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-gray-400 text-center py-6">No deals created yet.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h2 className="text-base font-bold text-[#4B1416] flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-[#B4691F]" /> Donation Reward Statistics
              </h2>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Donations', value: analytics?.donationStats?.total || 0 },
                  { label: 'Completed', value: analytics?.donationStats?.completed || 0 },
                  { label: 'Rewarded', value: analytics?.donationStats?.rewarded || 0 },
                  { label: 'Points Paid', value: analytics?.donationStats?.pointsIssued || 0 },
                  { label: 'Meals Shared', value: analytics?.donationStats?.mealsShared || 0 },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-lg font-black text-[#4B1416]">{stat.value}</p>
                    <p className="text-[10px] uppercase font-bold text-gray-400">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === 'customers' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#4B1416]">Customer Streaks &amp; Balances</h2>
                <p className="text-[11px] text-gray-400">Live streak state computed from delivered orders</p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                <input
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search name or email"
                  className="input-field !py-2 !pl-9 text-xs w-full sm:w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-slate-100">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Points</th>
                    <th className="py-3 px-4">Streak</th>
                    <th className="py-3 px-4">Cycle</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Vouchers</th>
                    <th className="py-3 px-4 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((customer) => (
                    <tr key={customer._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#4B1416]">{customer.name}</p>
                        <p className="text-[10px] text-gray-400">{customer.email}</p>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#B4691F]">{customer.rewardPoints}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-bold text-[#4B1416]">
                          <Flame className="w-3 h-3 text-[#B4691F]" /> {customer.currentStreak}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">{customer.weeksInCycle}/4</td>
                      <td className="py-3 px-4 text-gray-500">{customer.totalOrders}</td>
                      <td className="py-3 px-4 text-gray-500">{customer.vouchers}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setAdjustTarget(customer)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#B4691F]/40 text-[#8E4E14] hover:bg-[#B4691F] hover:text-white transition"
                        >
                          <Coins className="w-3 h-3" /> Points
                        </button>
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400">
                        No customers match this search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && settings && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
              <h2 className="text-base font-bold text-[#4B1416]">Earning &amp; Qualification Rules</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { key: 'minOrderValue', label: 'Minimum qualifying order (₹)' },
                  { key: 'pointsPerHundred', label: 'Points per ₹100 spent' },
                  { key: 'firstOrderBonus', label: 'First order bonus (points)' },
                  { key: 'streakCompleteBonus', label: '4-week completion bonus (points)' },
                  { key: 'redeemPointsRequired', label: 'Points needed to redeem' },
                  { key: 'redeemValue', label: 'Voucher value on redemption (₹)' },
                  { key: 'voucherValidityDays', label: 'Voucher validity (days)' },
                  { key: 'referralVoucherValue', label: 'Referral reward each side (₹)' },
                  { key: 'referralBonus', label: 'Referral bonus points' },
                  { key: 'donationPoints', label: 'Donation completion points' },
                  { key: 'birthdayRewardValue', label: 'Birthday discount (₹)' },
                  { key: 'birthdayDishValue', label: 'Birthday free dish (₹)' },
                  { key: 'birthdayVoucherDays', label: 'Birthday voucher validity (days)' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      {field.label}
                    </label>
                    <Input
                      type="number"
                      min="0"
                      value={settings[field.key] ?? 0}
                      onChange={(e) => updateSetting(field.key, Number(e.target.value))}
                      className="!py-2 text-xs"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Birthday reward type
                  </label>
                  <select
                    value={settings.birthdayRewardType}
                    onChange={(e) => updateSetting('birthdayRewardType', e.target.value)}
                    className="input-field !py-2 text-xs"
                  >
                    <option value="discount">Discount voucher</option>
                    <option value="free_dish">Free dessert</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-100">
                {[
                  { key: 'loyaltyEnabled', label: 'Rewards program active' },
                  { key: 'referralEnabled', label: 'Referral program active' },
                  { key: 'donationRewardsEnabled', label: 'Donation rewards active' },
                  { key: 'birthdayEnabled', label: 'Birthday rewards active' },
                ].map((toggle) => (
                  <label key={toggle.key} className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                    <input
                      type="checkbox"
                      checked={Boolean(settings[toggle.key])}
                      onChange={(e) => updateSetting(toggle.key, e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-[#B4691F]"
                    />
                    {toggle.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#4B1416]">Weekly Milestone Rewards</h2>
              <p className="text-[11px] text-gray-400">
                These fire automatically when a customer completes each consecutive week.
              </p>

              <div className="space-y-3">
                {(settings.milestones || []).map((milestone, index) => (
                  <div
                    key={milestone.week}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end rounded-xl border border-slate-100 p-3"
                  >
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400">Milestone</p>
                      <p className="text-sm font-bold text-[#4B1416]">Week {milestone.week}</p>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">Type</label>
                      <select
                        value={milestone.rewardType}
                        onChange={(e) => updateMilestone(index, 'rewardType', e.target.value)}
                        className="input-field !py-2 text-xs"
                      >
                        <option value="points">Points</option>
                        <option value="free_delivery">Free delivery</option>
                        <option value="discount">Discount voucher</option>
                        <option value="choice">Customer choice</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">Points</label>
                      <Input
                        type="number"
                        min="0"
                        value={milestone.points || 0}
                        onChange={(e) => updateMilestone(index, 'points', Number(e.target.value))}
                        className="!py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">Voucher value (₹)</label>
                      <Input
                        type="number"
                        min="0"
                        value={milestone.value || 0}
                        onChange={(e) => updateMilestone(index, 'value', Number(e.target.value))}
                        className="!py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">Free dish value (₹)</label>
                      <Input
                        type="number"
                        min="0"
                        value={milestone.freeDishValue || 0}
                        onChange={(e) => updateMilestone(index, 'freeDishValue', Number(e.target.value))}
                        className="!py-2 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 bg-[#4B1416] hover:bg-[#6B1D1D] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
                >
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Loyalty Settings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VOUCHERS */}
        {tab === 'vouchers' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#4B1416]">Issued Vouchers</h2>
              <select
                value={voucherStatus}
                onChange={(e) => setVoucherStatus(e.target.value)}
                className="input-field !py-2 text-xs w-40"
              >
                <option value="">All statuses</option>
                <option value="available">Available</option>
                <option value="used">Used</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-slate-100">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Value</th>
                    <th className="py-3 px-4">Expires</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vouchers.map((voucher) => (
                    <tr key={voucher._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-[#4B1416]">{voucher.code}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{voucher.user?.name || '—'}</p>
                        <p className="text-[10px] text-gray-400">{voucher.user?.email || ''}</p>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{voucher.title}</td>
                      <td className="py-3 px-4 capitalize text-gray-500">{voucher.source}</td>
                      <td className="py-3 px-4 font-bold">{money(voucher.value)}</td>
                      <td className="py-3 px-4 text-gray-500">{formatDate(voucher.expiryDate)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                            voucher.status === 'available'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : voucher.status === 'used'
                              ? 'bg-slate-50 text-slate-600 border-slate-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {voucher.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {vouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400">
                        No vouchers issued yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REFERRALS */}
        {tab === 'referrals' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard label="Total Referrals" value={referrals?.stats?.total || 0} icon={Users} />
              <StatCard label="Completed" value={referrals?.stats?.completed || 0} icon={Trophy} tone="green" />
              <StatCard label="Pending" value={referrals?.stats?.pending || 0} icon={RefreshCw} tone="amber" />
              <StatCard label="Voucher Value Paid" value={money(referrals?.stats?.rewardsPaid || 0)} icon={Gift} />
              <StatCard label="Bonus Points Paid" value={referrals?.stats?.pointsPaid || 0} icon={Coins} tone="slate" />
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-slate-100">
                    <th className="py-3 px-4">Referrer</th>
                    <th className="py-3 px-4">Invited Customer</th>
                    <th className="py-3 px-4">Code Used</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(referrals?.referrals || []).map((ref) => (
                    <tr key={ref._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#4B1416]">{ref.referrer?.name || '—'}</p>
                        <p className="text-[10px] text-gray-400">{ref.referrer?.email || ''}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{ref.referee?.name || '—'}</p>
                        <p className="text-[10px] text-gray-400">{ref.referee?.email || ''}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600">{ref.code}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                            ref.status === 'completed'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : ref.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {ref.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">{formatDate(ref.createdAt)}</td>
                      <td className="py-3 px-4 text-gray-500">{formatDate(ref.completedAt)}</td>
                    </tr>
                  ))}
                  {(referrals?.referrals || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-gray-400">
                        No referrals yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Adjust Points"
        size="sm"
      >
        <p className="text-xs text-gray-500 mb-4">
          {adjustTarget?.name} currently has <strong>{adjustTarget?.rewardPoints}</strong> points.
          Adjustments are written to the points ledger.
        </p>
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Points (use a negative number to deduct)
            </label>
            <Input
              type="number"
              value={adjustPoints}
              onChange={(e) => setAdjustPoints(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Reason</label>
            <Input
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g. Goodwill credit for delayed order"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={() => setAdjustTarget(null)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAdjustPoints}
            disabled={adjusting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4B1416] text-white text-xs font-bold disabled:opacity-60"
          >
            {Number(adjustPoints) >= 0 ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            {adjusting ? 'Saving...' : 'Apply Adjustment'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default ManageLoyaltyPage;
