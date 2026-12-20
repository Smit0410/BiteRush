import { Star } from 'lucide-react';

const StarRating = ({ rating = 0, max = 5, size = 16, onChange }) => (
  <div className="flex items-center gap-0.5">
    {Array.from({ length: max }, (_, i) => (
      <button
        key={i}
        onClick={() => onChange?.(i + 1)}
        className={onChange ? 'cursor-pointer' : 'cursor-default'}
        type="button"
        disabled={!onChange}
      >
        <Star
          size={size}
          className={i < Math.floor(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
        />
      </button>
    ))}
  </div>
);

export default StarRating;
