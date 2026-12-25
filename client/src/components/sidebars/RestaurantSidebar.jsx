import { useState, useEffect } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  ShoppingBag,
  Percent,
  BarChart2,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import restaurantService from '../../services/restaurantService';

const navItems = [
  { label: 'Dashboard', path: '/restaurant/dashboard', icon: LayoutDashboard },
  { label: 'Restaurant Profile', path: '/restaurant/profile', icon: Store },
  { label: 'Menu Management', path: '/restaurant/menu', icon: UtensilsCrossed },
  { label: 'Orders', path: '/restaurant/orders', icon: ShoppingBag },
  { label: 'Offers', path: '/restaurant/offers', icon: Percent },
  { label: 'Analytics', path: '/restaurant/analytics', icon: BarChart2 },
];

const RestaurantSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [restaurant, setRestaurant] = useState(null);

  useEffect(() => {
    const fetchMine = async () => {
      try {
        const res = await restaurantService.getMyRestaurant();
        setRestaurant(res?.data || res);
      } catch {
        // May not have created restaurant yet
      }
    };
    if (user?.role === 'restaurant_owner') {
      fetchMine();
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Close the mobile drawer with Escape and stop the page behind it from scrolling.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 w-64 max-w-[80vw]">
      {/* Brand & Restaurant Name */}
      <div className="p-6 border-b border-gray-100 flex items-center justify-between">
        <div className="min-w-0">
          <Link to="/restaurant/dashboard" className="flex items-center gap-1.5">
            <span className="text-xl font-black text-secondary">Bite</span>
            <span className="text-xl font-black text-primary">Rush</span>
          </Link>
          <p className="text-xs font-semibold text-gray-500 mt-1 truncate max-w-[180px]">
            {restaurant?.name || 'Partner Portal'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="lg:hidden p-1 rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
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
      {/* Mobile top bar: stays in flow so it never covers page headings */}
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-gray-200 bg-white/95 px-4 backdrop-blur">
        <div className="min-w-0">
          <Link to="/restaurant/dashboard" className="flex items-center gap-1.5">
            <span className="text-lg font-black text-secondary">Bite</span>
            <span className="text-lg font-black text-primary">Rush</span>
          </Link>
          <p className="truncate text-[11px] font-semibold text-gray-500 leading-tight">
            {restaurant?.name || 'Partner Portal'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="shrink-0 rounded-xl border border-gray-200 bg-white p-2 text-gray-700 shadow-sm"
          aria-label="Open navigation menu"
          aria-expanded={isOpen}
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Desktop static sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Main navigation">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

export default RestaurantSidebar;
