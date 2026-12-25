import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './components/common/Toast';
import Spinner from './components/common/Spinner';

// Route Guards
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';

// Layouts
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';
import AdminLayout from './layouts/AdminLayout';  
import RestaurantLayout from './layouts/RestaurantLayout';
import DeliveryLayout from './layouts/DeliveryLayout';

// Public Pages (Lazy Loaded)
const HomePage = lazy(() => import('./pages/public/HomePage'));
const RestaurantsPage = lazy(() => import('./pages/public/RestaurantsPage'));
const RestaurantDetailPage = lazy(() => import('./pages/public/RestaurantDetailPage'));
const CategoriesPage = lazy(() => import('./pages/public/CategoriesPage'));
const SearchResultsPage = lazy(() => import('./pages/public/SearchResultsPage'));
const OffersPage = lazy(() => import('./pages/public/OffersPage'));
const FoodForEveryonePage = lazy(() => import('./pages/public/FoodForEveryonePage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Auth Pages (Lazy Loaded)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));

// Customer Pages (Lazy Loaded)
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard'));
const CartPage = lazy(() => import('./pages/customer/CartPage'));
const CheckoutPage = lazy(() => import('./pages/customer/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('./pages/customer/OrderConfirmationPage'));
const MyOrdersPage = lazy(() => import('./pages/customer/MyOrdersPage'));
const OrderTrackingPage = lazy(() => import('./pages/customer/OrderTrackingPage'));
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage'));
const AddressesPage = lazy(() => import('./pages/customer/AddressesPage'));
const FavouritesPage = lazy(() => import('./pages/customer/FavouritesPage'));
const RewardsPage = lazy(() => import('./pages/customer/RewardsPage'));

// Restaurant Owner Pages (Lazy Loaded)
const RestaurantDashboard = lazy(() => import('./pages/restaurant/RestaurantDashboard'));
const RestaurantProfile = lazy(() => import('./pages/restaurant/RestaurantProfile'));
const ManageMenuPage = lazy(() => import('./pages/restaurant/ManageMenuPage'));
const AddEditDishPage = lazy(() => import('./pages/restaurant/AddEditDishPage'));
const RestaurantOrdersPage = lazy(() => import('./pages/restaurant/RestaurantOrdersPage'));
const RestaurantOffersPage = lazy(() => import('./pages/restaurant/RestaurantOffersPage'));
const RestaurantAnalyticsPage = lazy(() => import('./pages/restaurant/RestaurantAnalyticsPage'));

// Delivery Partner Pages (Lazy Loaded)
const DeliveryDashboard = lazy(() => import('./pages/delivery/DeliveryDashboard'));
const AssignedOrdersPage = lazy(() => import('./pages/delivery/AssignedOrdersPage'));
const DeliveryHistoryPage = lazy(() => import('./pages/delivery/DeliveryHistoryPage'));
const EarningsPage = lazy(() => import('./pages/delivery/EarningsPage'));
const DeliveryProfilePage = lazy(() => import('./pages/delivery/DeliveryProfilePage'));

// Admin Pages (Lazy Loaded)
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageUsersPage = lazy(() => import('./pages/admin/ManageUsersPage'));
const ManageRestaurantsPage = lazy(() => import('./pages/admin/ManageRestaurantsPage'));
const RestaurantApprovalsPage = lazy(() => import('./pages/admin/RestaurantApprovalsPage'));
const ManageDeliveryPartnersPage = lazy(() => import('./pages/admin/ManageDeliveryPartnersPage'));
const DeliveryPartnerApprovalsPage = lazy(() => import('./pages/admin/DeliveryPartnerApprovalsPage'));
const ManageDishesPage = lazy(() => import('./pages/admin/ManageDishesPage'));
const ManageCategoriesPage = lazy(() => import('./pages/admin/ManageCategoriesPage'));
const ManageOrdersPage = lazy(() => import('./pages/admin/ManageOrdersPage'));
const ManageOffersPage = lazy(() => import('./pages/admin/ManageOffersPage'));
const ManageDonationsPage = lazy(() => import('./pages/admin/ManageDonationsPage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const ManageLoyaltyPage = lazy(() => import('./pages/admin/ManageLoyaltyPage'));
const ManageDealsPage = lazy(() => import('./pages/admin/ManageDealsPage'));

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
            <Suspense fallback={<Spinner fullScreen />}>
              <Routes>
                {/* Auth Routes */}
                <Route element={<AuthLayout />}>
                  <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
                  <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
                  <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
                </Route>

                {/* Public & Customer Routes (Main Layout) */}
                <Route element={<MainLayout />}>
                  {/* Public routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/restaurants" element={<RestaurantsPage />} />
                  <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/search" element={<SearchResultsPage />} />
                  <Route path="/offers" element={<OffersPage />} />
                  <Route path="/food-for-everyone" element={<FoodForEveryonePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />

                  {/* Customer Protected Routes */}
                  <Route path="/dashboard" element={<ProtectedRoute roles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
                  <Route path="/cart" element={<ProtectedRoute roles={['customer']}><CartPage /></ProtectedRoute>} />
                  <Route path="/checkout" element={<ProtectedRoute roles={['customer']}><CheckoutPage /></ProtectedRoute>} />
                  <Route path="/order-confirmation/:id" element={<ProtectedRoute roles={['customer']}><OrderConfirmationPage /></ProtectedRoute>} />
                  <Route path="/my-orders" element={<ProtectedRoute roles={['customer']}><MyOrdersPage /></ProtectedRoute>} />
                  <Route path="/track-order/:id" element={<ProtectedRoute roles={['customer']}><OrderTrackingPage /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute roles={['customer']}><ProfilePage /></ProtectedRoute>} />
                  <Route path="/addresses" element={<ProtectedRoute roles={['customer']}><AddressesPage /></ProtectedRoute>} />
                  <Route path="/favourites" element={<ProtectedRoute roles={['customer']}><FavouritesPage /></ProtectedRoute>} />
                  <Route path="/rewards" element={<ProtectedRoute roles={['customer']}><RewardsPage /></ProtectedRoute>} />

                  {/* 404 Catch-All */}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Restaurant Owner Routes (Restaurant Layout) */}
                <Route element={<ProtectedRoute roles={['restaurant_owner']}><RestaurantLayout /></ProtectedRoute>}>
                  <Route path="/restaurant/dashboard" element={<RestaurantDashboard />} />
                  <Route path="/restaurant/profile" element={<RestaurantProfile />} />
                  <Route path="/restaurant/menu" element={<ManageMenuPage />} />
                  <Route path="/restaurant/dishes/add" element={<AddEditDishPage />} />
                  <Route path="/restaurant/dishes/:id/edit" element={<AddEditDishPage />} />
                  <Route path="/restaurant/orders" element={<RestaurantOrdersPage />} />
                  <Route path="/restaurant/offers" element={<RestaurantOffersPage />} />
                  <Route path="/restaurant/analytics" element={<RestaurantAnalyticsPage />} />
                </Route>

                {/* Delivery Partner Routes (Delivery Layout) */}
                <Route element={<ProtectedRoute roles={['delivery_partner']}><DeliveryLayout /></ProtectedRoute>}>
                  <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
                  <Route path="/delivery/assigned" element={<AssignedOrdersPage />} />
                  <Route path="/delivery/history" element={<DeliveryHistoryPage />} />
                  <Route path="/delivery/earnings" element={<EarningsPage />} />
                  <Route path="/delivery/profile" element={<DeliveryProfilePage />} />
                </Route>

                {/* Admin Routes (Admin Layout) */}
                <Route element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/users" element={<ManageUsersPage />} />
                  <Route path="/admin/restaurants" element={<ManageRestaurantsPage />} />
                  <Route path="/admin/restaurant-approvals" element={<RestaurantApprovalsPage />} />
                  <Route path="/admin/delivery-partners" element={<ManageDeliveryPartnersPage />} />
                  <Route path="/admin/delivery-approvals" element={<DeliveryPartnerApprovalsPage />} />
                  <Route path="/admin/dishes" element={<ManageDishesPage />} />
                  <Route path="/admin/categories" element={<ManageCategoriesPage />} />
                  <Route path="/admin/orders" element={<ManageOrdersPage />} />
                  <Route path="/admin/offers" element={<ManageOffersPage />} />
                  <Route path="/admin/donations" element={<ManageDonationsPage />} />
                  <Route path="/admin/loyalty" element={<ManageLoyaltyPage />} />
                  <Route path="/admin/deals" element={<ManageDealsPage />} />
                  <Route path="/admin/reports" element={<ReportsPage />} />
                  <Route path="/admin/settings" element={<AdminSettingsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
