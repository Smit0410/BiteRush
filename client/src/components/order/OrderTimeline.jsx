import { Check, Clock, XCircle } from 'lucide-react';

const steps = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing Food' },
  { key: 'ready', label: 'Ready for Pickup' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'on_the_way', label: 'On The Way' },
  { key: 'delivered', label: 'Delivered' },
];

// Backend statuses: pending, confirmed, preparing, ready, picked_up, on_the_way,
// delivered (+ cancelled). Normalised so casing/format differences stay in sync.
const STATUS_ALIASES = {
  order_placed: 'pending',
  placed: 'pending',
  accepted: 'confirmed',
  in_progress: 'preparing',
  cooking: 'preparing',
  ready_for_pickup: 'ready',
  packed: 'ready',
  pickedup: 'picked_up',
  out_for_delivery: 'on_the_way',
  in_transit: 'on_the_way',
  completed: 'delivered',
};

const normalizeStatus = (value) => {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return STATUS_ALIASES[key] || key;
};

const OrderTimeline = ({ currentStatus, statusHistory, order }) => {
  // Accept either an explicit status or a whole order object (tracking page and
  // delivery panel pass <OrderTimeline order={order} />).
  const resolvedStatus = normalizeStatus(
    currentStatus ?? order?.status ?? 'pending'
  );
  const history = statusHistory || order?.statusHistory || [];

  if (resolvedStatus === 'cancelled') {
    return (
      <div className="p-6 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-4 text-red-800">
        <XCircle className="w-8 h-8 text-red-500 shrink-0" />
        <div>
          <h4 className="font-bold text-base">Order Cancelled</h4>
          <p className="text-xs text-red-600 mt-0.5">
            This order was cancelled and will not be prepared or delivered.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = steps.findIndex((s) => s.key === resolvedStatus);
  // Preserve the original progression for every status. Only 'delivered' is
  // treated as fully completed so all seven circles show a checkmark instead
  // of a pulsing clock on the last step.
  const activeIdx =
    currentIndex >= 0
      ? resolvedStatus === 'delivered'
        ? steps.length
        : currentIndex
      : 0;

  const getStepTime = (stepKey) => {
    const record = history.find((h) => normalizeStatus(h.status) === stepKey);
    if (!record?.timestamp) return null;
    return new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="w-full py-4">
      {/* Desktop & Tablet horizontal timeline */}
      <div className="hidden md:flex items-start justify-between relative">
        {/* Continuous connector bar */}
        <div className="absolute top-5 left-6 right-6 h-1 bg-gray-200 -z-0">
          <div
            className="h-full bg-secondary transition-all duration-500"
            style={{ width: `${Math.min(100, (activeIdx / (steps.length - 1)) * 100)}%` }}
          />
        </div>

        {steps.map((step, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const isFuture = idx > activeIdx;
          const time = getStepTime(step.key);

          return (
            <div key={step.key} className="flex flex-col items-center text-center z-10 flex-1 px-1">
              {/* Circle */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 shadow-sm ${
                  isCompleted
                    ? 'bg-secondary text-white'
                    : isCurrent
                    ? 'bg-white border-4 border-secondary text-secondary ring-4 ring-secondary/20 animate-pulse'
                    : 'bg-white border-2 border-gray-300 text-gray-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5 stroke-[3]" />
                ) : isCurrent ? (
                  <Clock className="w-4 h-4 text-secondary" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              {/* Label */}
              <span
                className={`mt-3 text-xs font-semibold leading-tight max-w-[90px] ${
                  isCurrent ? 'text-secondary font-bold' : isCompleted ? 'text-primary' : 'text-gray-400'
                }`}
              >
                {step.label}
              </span>

              {/* Timestamp */}
              {time && <span className="text-[10px] text-gray-400 mt-1">{time}</span>}
            </div>
          );
        })}
      </div>

      {/* Mobile vertical timeline */}
      <div className="md:hidden space-y-6 relative pl-6 border-l-2 border-gray-200 ml-4">
        {steps.map((step, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const time = getStepTime(step.key);

          return (
            <div key={step.key} className="relative flex items-center justify-between">
              {/* Dot */}
              <div
                className={`absolute -left-[31px] w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isCompleted
                    ? 'bg-secondary text-white'
                    : isCurrent
                    ? 'bg-white border-2 border-secondary text-secondary ring-2 ring-secondary/20'
                    : 'bg-white border border-gray-300 text-gray-400'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </div>

              <span
                className={`text-sm ${
                  isCurrent ? 'font-bold text-secondary' : isCompleted ? 'font-semibold text-primary' : 'text-gray-400'
                }`}
              >
                {step.label}
              </span>

              {time && <span className="text-xs text-gray-400">{time}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderTimeline;
