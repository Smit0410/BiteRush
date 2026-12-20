import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Star,
  Trash2,
  Power,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const ManageRestaurantsPage = () => {
  const navigate = useNavigate();

  const [restaurants, setRestaurants] = useState([]);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'approved' | 'pending'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [deleteRestaurantId, setDeleteRestaurantId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchRestaurants = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (filterType === 'pending') {
        params.isApproved = false;
      }

      const res = await restaurantService.getAll(params);
      const data = res?.data || res;

      let list = data?.restaurants || (Array.isArray(data) ? data : []);
      if (filterType === 'pending') {
        list = list.filter((r) => !r.isApproved);
      } else if (filterType === 'approved') {
        list = list.filter((r) => r.isApproved);
      }

      setRestaurants(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 10) || 1);
    } catch (err) {
      setToast({ message: 'Failed to retrieve restaurants list', type: 'error' });
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterType]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const handleToggleActive = async (id, currentVal) => {
    try {
      await restaurantService.toggleActive(id);
      setRestaurants((prev) =>
        prev.map((r) => (r._id === id ? { ...r, isActive: !currentVal } : r))
      );
      setToast({
        message: `Restaurant is now ${!currentVal ? 'Active & Open' : 'Deactivated'}`,
        type: 'success',
      });
    } catch (err) {
      setToast({ message: 'Failed to update restaurant status', type: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deleteRestaurantId) return;
    try {
      setActionLoading(true);
      await restaurantService.delete(deleteRestaurantId);
      setToast({ message: 'Restaurant deleted permanently', type: 'success' });
      setDeleteRestaurantId(null);
      fetchRestaurants();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete restaurant', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteRestaurantId}
        title="Delete Restaurant?"
        message="Are you sure you want to remove this restaurant and its menu items? This cannot be undone."
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteRestaurantId(null)}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage Restaurants</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Oversee partner restaurants, toggle operational availability, and manage listings
          </p>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search restaurant name..."
              className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setFilterType('all');
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                filterType === 'all'
                  ? 'bg-[#4B1416] text-white border-[#4B1416]'
                  : 'bg-white text-gray-600 border-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => {
                setFilterType('approved');
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                filterType === 'approved'
                  ? 'bg-green-600 text-white border-green-600'
                  : 'bg-white text-gray-600 border-gray-200'
              }`}
            >
              Approved
            </button>
            <button
              onClick={() => {
                setFilterType('pending');
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                filterType === 'pending'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-gray-600 border-gray-200'
              }`}
            >
              Pending Approval
            </button>
          </div>
        </div>

        {/* Restaurants Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : restaurants.length > 0 ? (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">Restaurant</th>
                      <th className="py-3.5 px-4">Owner</th>
                      <th className="py-3.5 px-4">Area</th>
                      <th className="py-3.5 px-4">Cuisine</th>
                      <th className="py-3.5 px-4">Rating</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {restaurants.map((res) => (
                      <tr key={res._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4">
                          <Link
                            to={`/restaurants/${res._id}`}
                            className="font-bold text-[#4B1416] hover:text-[#B4691F] flex items-center gap-1.5 transition"
                          >
                            <span>{res.name}</span>
                            <ExternalLink className="w-3 h-3 text-gray-400" />
                          </Link>
                        </td>
                        <td className="py-4 px-4 text-gray-600">
                          {res.owner?.name || 'Owner'}
                        </td>
                        <td className="py-4 px-4 text-gray-600">
                          {res.address?.area || 'Ahmedabad'}
                        </td>
                        <td className="py-4 px-4 text-gray-500 text-xs">
                          {Array.isArray(res.cuisineType)
                            ? res.cuisineType.slice(0, 2).join(', ')
                            : res.cuisineType || 'Cuisine'}
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 font-bold text-xs px-2 py-0.5 rounded">
                            {res.avgRating?.toFixed(1) || '4.0'} <Star className="w-3 h-3 fill-green-600" />
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              res.isApproved
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {res.isApproved ? 'Approved' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleToggleActive(res._id, res.isActive)}
                              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                res.isActive
                                  ? 'text-green-700 hover:bg-green-50'
                                  : 'text-gray-400 hover:bg-slate-100'
                              }`}
                              title={res.isActive ? 'Deactivate kitchen' : 'Activate kitchen'}
                            >
                              <Power className="w-4 h-4" />
                              <span className="hidden sm:inline">
                                {res.isActive ? 'Open' : 'Closed'}
                              </span>
                            </button>

                            <button
                              onClick={() => setDeleteRestaurantId(res._id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                              title="Delete restaurant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="pt-4 flex justify-center">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => setPage(p)}
                />
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Store}
            title="No Restaurants Found"
            description="No restaurants match your selected filter."
          />
        )}
      </div>
    </div>
  );
};

export default ManageRestaurantsPage;
