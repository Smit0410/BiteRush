import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ShoppingCart, Bell, User, ChevronDown, LogOut, LayoutDashboard, Settings, Gift } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import SearchBar from './SearchBar';
import getImageUrl from '../../utils/imageUrl';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const avatarUrl = getImageUrl(user?.avatar);

  // Close the mobile drawer after any route change.
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDashboardPath = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'restaurant_owner':
        return '/restaurant/dashboard';
      case 'delivery_partner':
        return '/delivery/dashboard';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/dashboard';
    }
  };

  const handleLogout = () => {
    setUserDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `relative text-sm font-semibold tracking-wide transition-colors ${
      isActive ? 'text-primary' : 'text-ink-soft hover:text-primary'
    }`;

  const navUnderline = (isActive) =>
    isActive ? 'absolute -bottom-1.5 left-0 right-0 h-px bg-gold' : '';

  return (
    <header className="sticky top-0 z-40 bg-cream-card/95 backdrop-blur-md border-b border-[#E4CFA6]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8 min-w-0">
            <Link to="/" className="group flex shrink-0 items-baseline gap-1 sm:gap-1.5">
              <span className="font-display text-[22px] sm:text-[26px] leading-none tracking-wide text-primary">BiteRush</span>
              <span className="text-gold text-base sm:text-lg leading-none">❖</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-7">
              <NavLink to="/" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    Home
                    <span className={navUnderline(isActive)} />
                  </>
                )}
              </NavLink>
              <NavLink to="/restaurants" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    Restaurants
                    <span className={navUnderline(isActive)} />
                  </>
                )}
              </NavLink>
              <NavLink to="/food-for-everyone" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    Food for Everyone
                    <span className={navUnderline(isActive)} />
                  </>
                )}
              </NavLink>
              <NavLink to="/offers" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    Offers
                    <span className={navUnderline(isActive)} />
                  </>
                )}
              </NavLink>
              {user?.role === 'customer' && (
                <NavLink to="/rewards" className={navLinkClass}>
                  {({ isActive }) => (
                    <>
                      Rewards
                      <span className={navUnderline(isActive)} />
                    </>
                  )}
                </NavLink>
              )}
            </nav>
          </div>

          {/* Right section: Search, Cart, Notifications, User Menu */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden md:block w-52 lg:w-64">
              <SearchBar placeholder="Search food..." className="!py-2 !px-3 text-xs" />
            </div>

            {/* Cart Icon (Customer or Guest) */}
            {(!user || user.role === 'customer') && (
              <Link
                to="/cart"
                className="relative p-2 sm:p-2.5 rounded-full text-primary border border-[#E4CFA6] hover:border-gold hover:bg-cream transition-colors"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-secondary text-[#FFF8EA] text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-cream-card">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Dropdown or Login / Register */}
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={userDropdownOpen}
                  onClick={() => setUserDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 sm:pl-2.5 rounded-full border border-[#E4CFA6] hover:border-gold transition-colors bg-cream-card"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary text-[#F7E7C8] font-bold flex items-center justify-center text-xs sm:text-sm">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={user.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      user.name?.charAt(0).toUpperCase() || 'U'
                    )}
                  </div>
                  <span className="hidden sm:inline-block text-sm font-medium text-ink max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className="hidden sm:block w-4 h-4 text-ink-soft" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-cream-card rounded-xl shadow-xl border border-[#E4CFA6] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#E9D9B8]">
                      <p className="text-xs text-ink-soft font-medium">Signed in as</p>
                      <p className="text-sm font-bold text-primary truncate">{user.email}</p>
                      <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold/15 text-[#7E4A1B] border border-gold/40">
                        {user.role?.replace('_', ' ')}
                      </span>
                    </div>

                    <Link
                      to={getDashboardPath()}
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream font-medium transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-ink-soft" />
                      Dashboard
                    </Link>

                    {user.role === 'customer' && (
                      <>
                        <Link
                          to="/rewards"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream font-medium transition-colors"
                        >
                          <Gift className="w-4 h-4 text-[#B4691F]" />
                          BiteRush Rewards
                        </Link>
                        <Link
                          to="/my-orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream font-medium transition-colors"
                        >
                          <ShoppingCart className="w-4 h-4 text-ink-soft" />
                          My Orders
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream font-medium transition-colors"
                        >
                          <User className="w-4 h-4 text-ink-soft" />
                          Profile
                        </Link>
                      </>
                    )}

                    <div className="border-t border-[#E9D9B8] my-1"></div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-700 hover:bg-red-50 font-medium transition-colors"
                    >
                      <LogOut className="w-4 h-4 text-red-600" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              // On phones both actions live in the mobile drawer to keep the top bar uncramped.
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-primary hover:text-secondary transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold bg-primary text-[#F7E7C8] rounded-lg border border-gold/50 hover:bg-[#5C1B1B] transition-all"
                >
                  Sign up
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-1.5 sm:p-2 rounded-lg text-primary border border-[#E4CFA6] hover:bg-cream transition-colors"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-cream-card border-b border-[#E4CFA6] px-4 pt-2 pb-6 space-y-3 shadow-lg max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="pb-2">
            <SearchBar placeholder="Search food..." onSearch={() => setMobileMenuOpen(false)} />
          </div>

          <div className="flex flex-col space-y-1 font-sans">
            {[
              { to: '/', label: 'Home' },
              { to: '/restaurants', label: 'Restaurants' },
              { to: '/food-for-everyone', label: 'Food for Everyone (Donations)' },
              { to: '/offers', label: 'Offers & Coupons' },
              ...(user?.role === 'customer' ? [{ to: '/rewards', label: 'BiteRush Rewards' }] : []),
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isActive ? 'bg-primary text-[#F7E7C8]' : 'text-ink hover:bg-cream'
                  }`
                }
              >
                <span aria-hidden className="text-gold mr-2">❖</span>
                {item.label}
              </NavLink>
            ))}
          </div>

          {user && (
            <div className="pt-3 border-t border-[#E9D9B8] flex flex-col space-y-1">
              {[
                { to: getDashboardPath(), label: 'Dashboard' },
                ...(user.role === 'customer'
                  ? [
                      { to: '/my-orders', label: 'My Orders' },
                      { to: '/profile', label: 'Profile' },
                    ]
                  : []),
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                      isActive ? 'bg-primary text-[#F7E7C8]' : 'text-ink hover:bg-cream'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-red-700 text-left hover:bg-red-50 transition-colors"
              >
                Sign Out
              </button>
            </div>
          )}

          {!user && (
            <div className="pt-4 border-t border-[#E9D9B8] flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 text-center text-sm font-semibold border border-primary text-primary rounded-lg"
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 text-center text-sm font-semibold bg-primary text-[#F7E7C8] rounded-lg"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
