import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Filter,
  Ban,
  CheckCircle,
  Trash2,
  Shield,
  RefreshCw,
} from 'lucide-react';
import userService from '../../services/userService';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const ROLES = [
  { value: '', label: 'All Roles' },
  { value: 'customer', label: 'Customer' },
  { value: 'restaurant_owner', label: 'Restaurant Owner' },
  { value: 'delivery_partner', label: 'Delivery Partner' },
  { value: 'admin', label: 'Admin' },
];

const ManageUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Confirmation modals
  const [blockUserObj, setBlockUserObj] = useState(null);
  const [deleteUserId, setDeleteUserId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;

      const res = await userService.getAll(params);
      const data = res?.data || res;

      const list = data?.users || (Array.isArray(data) ? data : []);
      setUsers(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 10) || 1);
    } catch (err) {
      setToast({ message: 'Failed to fetch users list', type: 'error' });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleBlock = async () => {
    if (!blockUserObj) return;
    try {
      setActionLoading(true);
      if (blockUserObj.isBlocked) {
        await userService.unblock(blockUserObj._id);
        setToast({ message: `User ${blockUserObj.name} unblocked`, type: 'success' });
      } else {
        await userService.block(blockUserObj._id);
        setToast({ message: `User ${blockUserObj.name} has been blocked`, type: 'success' });
      }
      setBlockUserObj(null);
      fetchUsers();
    } catch (err) {
      setToast({ message: err?.message || 'Operation failed', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    try {
      setActionLoading(true);
      await userService.delete(deleteUserId);
      setToast({ message: 'User account deleted successfully', type: 'success' });
      setDeleteUserId(null);
      fetchUsers();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete user', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Block Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!blockUserObj}
        title={blockUserObj?.isBlocked ? 'Unblock User?' : 'Block User?'}
        message={
          blockUserObj?.isBlocked
            ? `Allow ${blockUserObj?.name} to access their BiteRush account again?`
            : `Are you sure you want to block ${blockUserObj?.name}? They will not be able to log in.`
        }
        confirmText={blockUserObj?.isBlocked ? 'Yes, Unblock' : 'Yes, Block User'}
        cancelText="Cancel"
        onConfirm={handleToggleBlock}
        onCancel={() => setBlockUserObj(null)}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!deleteUserId}
        title="Permanently Delete User?"
        message="This will completely remove the user account and associated credentials. Proceed?"
        confirmText="Yes, Delete User"
        cancelText="Cancel"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteUserId(null)}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage Users</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Search, filter, block or remove registered accounts across all roles ({total} total)
            </p>
          </div>

          <button
            onClick={fetchUsers}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Filters and Search Bar */}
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
              placeholder="Search by name or email..."
              className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Filter Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-full md:w-auto text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Users Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : users.length > 0 ? (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">User</th>
                      <th className="py-3.5 px-4">Contact</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Joined Date</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#4B1416] font-bold text-xs flex items-center justify-center">
                              {u.name?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{u.name}</p>
                              <p className="text-xs text-gray-400">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-gray-600 font-medium">
                          {u.phone || 'N/A'}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              u.role === 'admin'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : u.role === 'restaurant_owner'
                                ? 'bg-orange-50 text-[#B4691F] border border-orange-200'
                                : u.role === 'delivery_partner'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-gray-700'
                            }`}
                          >
                            {u.role?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              u.isBlocked
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-green-50 text-green-700 border border-green-200'
                            }`}
                          >
                            {u.isBlocked ? 'Blocked' : 'Active'}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-gray-400 text-xs">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setBlockUserObj(u)}
                              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                u.isBlocked
                                  ? 'text-green-600 hover:bg-green-50'
                                  : 'text-amber-600 hover:bg-amber-50'
                              }`}
                              title={u.isBlocked ? 'Unblock user' : 'Block user'}
                            >
                              <Ban className="w-4 h-4" />
                              <span className="hidden sm:inline">
                                {u.isBlocked ? 'Unblock' : 'Block'}
                              </span>
                            </button>

                            <button
                              onClick={() => setDeleteUserId(u._id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                              title="Delete user"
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
            icon={Users}
            title="No Users Found"
            description="No user profiles match your filter or search query."
          />
        )}
      </div>
    </div>
  );
};

export default ManageUsersPage;
