import { useState, useEffect } from 'react';
import categoryService from '../../services/categoryService';
import Spinner from '../../components/common/Spinner';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryService.getAll().then((res) => {
      const list = res?.data || res || [];
      setCategories(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Category Management</h1>
        <p className="text-sm text-gray-500 mt-0.5">Organize food categories displayed on the home page</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {categories.map((c) => (
            <div key={c._id || c.id} className="card p-4 text-center border border-gray-100 bg-white">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 text-secondary font-bold flex items-center justify-center mx-auto mb-2">
                {c.name?.charAt(0)}
              </div>
              <p className="text-xs font-bold text-gray-800 truncate">{c.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Categories;
