import { useState, useEffect } from 'react';
import userService from '../../services/userService';
import Spinner from '../../components/common/Spinner';
import { useToast } from '../../components/common/Toast';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const loadUsers = async () => {
    try {
      const res = await userService.getAll();
      const list = res?.data?.users || res?.data || [];
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleBlock = async (user) => {
    try {
      if (user.isBlocked) {
        await userService.unblock(user._id);
        addToast(`Unblocked ${user.name}`, 'success');
      } else {
        await userService.block(user._id);
        addToast(`Blocked ${user.name}`, 'warning');
      }
      loadUsers();
    } catch (err) {
      addToast(err?.message || 'Operation failed', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">User Management</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage customer, owner, and rider accounts</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Role</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-gray-900">{u.name}</td>
                  <td className="py-3.5 px-6 text-gray-600">{u.email}</td>
                  <td className="py-3.5 px-6">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-secondary/10 text-secondary uppercase">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {u.isBlocked ? 'Blocked' : 'Active'}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleBlock(u)}
                      className={`text-xs font-semibold px-3 py-1 rounded-lg ${u.isBlocked ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
                    >
                      {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Users;
