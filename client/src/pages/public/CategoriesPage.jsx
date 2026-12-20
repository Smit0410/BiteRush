import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import categoryService from '../../services/categoryService';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const CATEGORY_COLORS = [
  'from-amber-500 to-orange-600',
  'from-red-500 to-rose-600',
  'from-orange-500 to-yellow-600',
  'from-emerald-500 to-teal-700',
  'from-red-600 to-orange-700',
  'from-green-600 to-lime-700',
  'from-pink-500 to-rose-500',
  'from-cyan-600 to-amber-700',
  'from-purple-600 to-indigo-700',
  'from-fuchsia-600 to-pink-600',
];

const EMOJI_MAP = {
  biryani: '🍛',
  pizza: '🍕',
  burger: '🍔',
  south: '🍲',
  chinese: '🍜',
  gujarati: '🥗',
  dessert: '🍮',
  beverage: '☕',
  thali: '🍱',
  sandwich: '🥪',
  pasta: '🍝',
  rolls: '🌯',
  cake: '🍰',
  ice: '🍨',
};

const getEmojiForCategory = (name = '') => {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(EMOJI_MAP)) {
    if (lower.includes(key)) return emoji;
  }
  return '🍽️';
};

const CategoriesPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const res = await categoryService.getAll();
        const data = res?.data || res;
        setCategories(Array.isArray(data) ? data : []);
      } catch (err) {
        setToast({ message: err?.message || 'Failed to fetch categories', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-10 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs uppercase font-bold tracking-widest text-[#B4691F] bg-orange-100/60 px-3 py-1 rounded-full">
            Explore Flavors
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4B1416] mt-3">
            All Food Categories
          </h1>
          <p className="text-gray-500 text-sm mt-2">
            Click any cuisine or food category to discover Ahmedabad's top restaurants specializing in it.
          </p>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-6">
            {categories.map((cat, index) => {
              const gradient = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
              const emoji = cat.emoji || getEmojiForCategory(cat.name);

              return (
                <div
                  key={cat._id || cat.name}
                  onClick={() => navigate(`/restaurants?cuisine=${encodeURIComponent(cat.name)}`)}
                  className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${gradient} p-6 text-white cursor-pointer shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between min-h-[170px] sm:min-h-[190px]`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-4xl sm:text-5xl filter drop-shadow group-hover:scale-110 transition-transform">
                      {emoji}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-base sm:text-lg tracking-wide">{cat.name}</h3>
                    {cat.description && (
                      <p className="text-xs text-white/80 line-clamp-1 mt-0.5">{cat.description}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No categories found"
            description="Categories will appear here once configured."
          />
        )}
      </div>
    </div>
  );
};

export default CategoriesPage;
