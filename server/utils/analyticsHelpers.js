const ORDER_FULFILLMENT_GROUPS = [
  { status: 'Delivered', keys: ['delivered'], color: 'bg-green-500' },
  { status: 'In Delivery', keys: ['picked_up', 'on_the_way'], color: 'bg-amber-500' },
  {
    status: 'Kitchen Preparing',
    keys: ['pending', 'confirmed', 'preparing', 'ready'],
    color: 'bg-orange-500',
  },
  { status: 'Cancelled', keys: ['cancelled'], color: 'bg-red-400' },
];

// Convert raw order status counts into the four groups used by Admin Reports.
const buildOrderFulfillment = (statusCounts = {}) => {
  const counts = statusCounts && typeof statusCounts === 'object' ? statusCounts : {};
  const total = Object.values(counts).reduce((sum, value) => {
    const n = Number(value);
    return sum + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);

  return ORDER_FULFILLMENT_GROUPS.map((group) => {
    const count = group.keys.reduce((sum, key) => {
      const n = Number(counts[key]);
      return sum + (Number.isFinite(n) && n > 0 ? n : 0);
    }, 0);
    return {
      status: group.status,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      color: group.color,
    };
  });
};

const dayKey = (date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

// Build a real 7-day revenue series ending on the reference date.
const buildWeeklyRevenue = (orders = [], referenceDate = new Date()) => {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    days.push({
      key: dayKey(date),
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      revenue: 0,
    });
  }

  const buckets = new Map(days.map((entry) => [entry.key, entry]));
  for (const order of Array.isArray(orders) ? orders : []) {
    if (!order || order.status !== 'delivered') continue;
    const created = new Date(order.createdAt || order.actualDeliveryTime);
    if (Number.isNaN(created.getTime())) continue;
    const bucket = buckets.get(dayKey(created));
    if (!bucket) continue;
    const amount = Number(order.total);
    if (Number.isFinite(amount) && amount > 0) bucket.revenue += amount;
  }

  const maxRevenue = Math.max(...days.map((entry) => entry.revenue), 0);
  return days.map((entry) => ({
    day: entry.day,
    revenue: Math.round(entry.revenue * 100) / 100,
    height:
      maxRevenue > 0
        ? `${Math.round((entry.revenue / maxRevenue) * 100)}%`
        : '0%',
  }));
};

const calculateCompletionRate = (totalOrders, deliveredOrders) => {
  const total = Number(totalOrders);
  const delivered = Number(deliveredOrders);
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (!Number.isFinite(delivered) || delivered <= 0) return 0;
  return Math.min(100, Math.round((delivered / total) * 100));
};

module.exports = {
  buildOrderFulfillment,
  buildWeeklyRevenue,
  calculateCompletionRate,
};
