import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const colorThemes = {
  orange: {
    iconBg: 'bg-orange-50 text-secondary',
    border: 'border-orange-100',
  },
  blue: {
    iconBg: 'bg-amber-50 text-amber-600',
    border: 'border-amber-100',
  },
  green: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    border: 'border-emerald-100',
  },
  purple: {
    iconBg: 'bg-purple-50 text-purple-600',
    border: 'border-purple-100',
  },
  navy: {
    iconBg: 'bg-primary/10 text-primary',
    border: 'border-primary/10',
  },
};

const StatsCard = ({ icon: Icon, label, title, value, trend, color = 'orange' }) => {
  // Callers pass the heading as either `label` or `title`.
  const heading = label ?? title;
  const theme = colorThemes[color] || colorThemes.orange;

  const isPositiveTrend = typeof trend === 'object' ? trend.isUp : typeof trend === 'number' ? trend >= 0 : String(trend).startsWith('+');
  const trendText = typeof trend === 'object' ? trend.value : trend;

  return (
    <div className={`card p-6 border ${theme.border} bg-white flex flex-col justify-between`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{heading}</p>
          <h3 className="text-2xl font-black text-primary tracking-tight">{value}</h3>
        </div>

        {Icon && (
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${theme.iconBg}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>

      {trend !== undefined && trend !== null && (
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-1.5 text-xs font-semibold">
          <span
            className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-md ${
              isPositiveTrend
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {isPositiveTrend ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5" />
            )}
            <span>{trendText}</span>
          </span>
          <span className="text-gray-400 font-normal">vs last month</span>
        </div>
      )}
    </div>
  );
};

export default StatsCard;
