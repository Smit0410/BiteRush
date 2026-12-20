import { useState, useEffect } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  PackageCheck,
  History,
  Wallet,
  User,
  LogOut,
  Power,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import deliveryService from '../../services/deliveryService';

const navItems = [
  { label: 'Dashboard', path: '/delivery/dashboard', icon: LayoutDashboard },
  { label: 'Assigned Orders', path: '/delivery/assigned', icon: PackageCheck },
  { label: 'Delivery History', path: '/delivery/history', icon: History },
  { label: 'Earnings', path: '/delivery/earnings', icon: Wallet },
  { label: 'Rider Profile', path: '/delivery/profile', icon: User },
];

const DeliverySidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    const fetchDeliveryProfile = async () => {
      try {
        const res = await deliveryService.getProfile();
        const profile = res?.data || res;
        setIsOnline(Boolean(profile?.isOnline));
      } catch {
        // May not be registered or active yet
      }
    };
    if (user?.role === 'delivery_partner') {
      fetchDeliveryProfile();
    }
  }, [user]);

  const handleToggleOnline = async () => {
    setToggleLoading(true);
    try {
      const res = await deliveryService.toggleOnline();
      const updated = res?.data || res;
      setIsOnline(Boolean(updated?.isOnline !== undefined ? updated.isOnline : !isOnline));
    } catch (err) {
      console.error('Failed to toggle online status:', err);
    } finally {
      setToggleLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 w-64">
      {/* Brand */}
      <div className="p-6 border-b border-gray-100 flex items-center justify-between">
        <Link to="/delivery/dashboard" className="flex items-center gap-1.5">
          <span className="text-xl font-black text-secondary">Bite</span>
          <span className="text-xl font-black text-primary">Rush</span>
          <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
            Rider
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="lg:hidden p-1 rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Online/Offline Toggle Button */}
      <div className="p-4 border-b border-gray-100">
        <button
          type="button"
          onClick={handleToggleOnline}
          disabled={toggleLoading}
          className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all shadow-sm ${
            isOnline
              ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
          }`}
        >
          <Power className={`w-4 h-4 ${isOnline ? 'animate-pulse text-white' : 'text-gray-500'}`} />
          <span>{toggleLoading ? 'Updating...' : isOnline ? "You're Online" : "You're Offline"}</span>
        </button>
      </div>

      {/* Nav Links */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-secondary text-white shadow-md'
                    : 'text-gray-600 hover:bg-secondary/10 hover:text-secondary'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Bottom logout */}
      <div className="p-4 border-t border-gray-100">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="p-2.5 rounded-xl bg-white shadow-md border border-gray-200 text-gray-700"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Desktop static sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

export default DeliverySidebar;
