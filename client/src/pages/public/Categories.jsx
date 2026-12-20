import { useState, useEffect } from 'react';
import categoryService from '../../services/categoryService';
import Spinner from '../../components/common/Spinner';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await categoryService.getAll();
        const list = res?.data || res || [];
        setCategories(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCats();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold text-primary">Food Categories</h1>
        <p className="text-sm text-gray-500 mt-1">Browse mouthwatering dishes by category.</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <div key={cat._id || cat.id} className="card p-4 text-center hover:scale-105 transition-all cursor-pointer">
              <div className="w-16 h-16 rounded-2xl bg-secondary/10 mx-auto flex items-center justify-center font-bold text-secondary text-xl mb-3">
                {cat.name?.charAt(0)}
              </div>
              <h4 className="font-bold text-sm text-primary truncate">{cat.name}</h4>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Categories;
