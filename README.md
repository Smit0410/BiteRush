# 🍕 BiteRush – Multi-Vendor Food Ordering & Food Donation Platform

> **Delivering Happiness, One Bite at a Time** | Ahmedabad, Gujarat, India

BiteRush is a full-stack, multi-vendor food ordering platform with a unique **Food for Everyone** food donation feature. It supports four distinct user roles: Customers, Restaurant Owners, Delivery Partners, and Super Admin.

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, React Router v6, Axios, Lucide React |
| Backend | Node.js, Express.js, MongoDB, Mongoose |
| Auth | JWT + bcryptjs |
| File Upload | Multer (disk storage) |

---

## 📋 Prerequisites

- **Node.js** v18+ — [Download](https://nodejs.org/)
- **MongoDB** v6+ — [Download](https://www.mongodb.com/try/download/community)
- npm v9+

---

## ⚡ Quick Start

### 1. Clone / Navigate to Project

```
cd C:\Users\smitPatel\Desktop\SEM_5
```

### 2. Start MongoDB

**Option A — MongoDB installed as service:**
```powershell
Start-Service MongoDB
```

**Option B — Manual start (portable):**
```powershell
# Create data directory first
New-Item -ItemType Directory -Force "C:\data\db"
# Start mongod
& "C:\path\to\mongod.exe" --dbpath "C:\data\db"
```

**Option C — MongoDB Atlas (Cloud, free):**
1. Go to https://cloud.mongodb.com and create a free cluster
2. Get your connection string
3. Update `server/.env` → `MONGODB_URI=mongodb+srv://...`

### 3. Setup Backend

```powershell
cd server
npm install
# Copy env file
Copy-Item .env.example .env
# Edit .env if needed (default works for local MongoDB)
npm run seed       # Populate sample data
npm run dev        # Start backend on http://localhost:5000
```

### 4. Setup Frontend

```powershell
cd client
npm install
npm run dev        # Start frontend on http://localhost:5173
```

### 5. Open in Browser

```
http://localhost:5173
```

---

## 🔐 Default Login Credentials

> ⚠️ These are **development-only** credentials. Change in production.

| Role | Email | Password |
|---|---|---|
| **Super Admin** | admin@biterush.com | Admin@123 |
| Restaurant Owner 1 | owner1@biterush.com | Password@123 |
| Restaurant Owner 2 | owner2@biterush.com | Password@123 |
| Delivery Partner 1 | delivery1@biterush.com | Password@123 |
| Customer 1 | customer1@biterush.com | Password@123 |

---

## 📁 Project Structure

```
SEM_5/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── App.jsx             # Router + providers
│   │   ├── main.jsx            # Entry point
│   │   ├── index.css           # Tailwind + global styles
│   │   ├── services/           # API service layer (14 files)
│   │   ├── context/            # AuthContext, CartContext, NotificationContext
│   │   ├── hooks/              # useAuth, useCart, useDebounce
│   │   ├── routes/             # ProtectedRoute, PublicRoute
│   │   ├── layouts/            # MainLayout, AdminLayout, RestaurantLayout, DeliveryLayout, AuthLayout
│   │   ├── components/
│   │   │   ├── common/         # Navbar, Footer, Button, Input, Modal, Toast, Spinner, etc.
│   │   │   ├── restaurant/     # RestaurantCard, RestaurantFilter
│   │   │   ├── dish/           # DishCard, DishModal
│   │   │   ├── cart/           # CartItem, CartSummary, CouponApply
│   │   │   ├── order/          # OrderCard, OrderTimeline
│   │   │   ├── donation/       # DonationCard, DonationForm, ClaimModal
│   │   │   ├── dashboard/      # StatsCard, RecentOrdersTable
│   │   │   └── sidebars/       # AdminSidebar, RestaurantSidebar, DeliverySidebar
│   │   └── pages/
│   │       ├── public/         # Home, Restaurants, RestaurantDetail, Search, Categories, Offers, FoodForEveryone, About, Contact
│   │       ├── auth/           # Login, Register, ForgotPassword
│   │       ├── customer/       # Dashboard, Cart, Checkout, OrderConfirmation, MyOrders, OrderTracking, Profile, Addresses, Favourites
│   │       ├── restaurant/     # Dashboard, Profile, ManageMenu, AddEditDish, Orders, Offers, Analytics
│   │       ├── delivery/       # Dashboard, AssignedOrders, History, Earnings, Profile
│   │       └── admin/          # Dashboard, Users, Restaurants, Approvals, DeliveryPartners, Dishes, Categories, Orders, Offers, Donations, Reports, Settings
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
└── server/                     # Express Backend
    ├── server.js               # Main entry
    ├── .env                    # Environment variables
    ├── config/db.js            # MongoDB connection
    ├── models/                 # 14 Mongoose schemas
    │   ├── User.js
    │   ├── Restaurant.js
    │   ├── DeliveryPartner.js
    │   ├── Category.js
    │   ├── Dish.js
    │   ├── Address.js
    │   ├── Cart.js
    │   ├── Order.js
    │   ├── Coupon.js
    │   ├── Review.js
    │   ├── Donation.js
    │   ├── DonationClaim.js
    │   ├── RewardTransaction.js
    │   └── Notification.js
    ├── controllers/            # 14 controller files
    ├── routes/                 # 14 route files
    ├── middleware/             # auth.js, errorHandler.js, upload.js
    ├── utils/                  # asyncHandler, ApiError, ApiResponse, generateToken, sendNotification
    ├── seeders/seed.js         # Sample data
    └── uploads/                # Uploaded images
```

---

## 🌐 API Endpoints Summary

| Module | Base URL | Methods |
|---|---|---|
| Auth | `/api/auth` | POST /register, /login, GET /me, PUT /profile, /change-password |
| Users | `/api/users` | Full CRUD + block/unblock + addresses + favourites |
| Restaurants | `/api/restaurants` | CRUD + approve/reject + analytics |
| Categories | `/api/categories` | Full CRUD |
| Dishes | `/api/dishes` | CRUD + toggle availability |
| Cart | `/api/cart` | GET + add/update/remove + coupon |
| Orders | `/api/orders` | Create + status updates + history |
| Delivery | `/api/delivery` | Profile + toggle online + assigned + status |
| Coupons | `/api/coupons` | CRUD + validate |
| Reviews | `/api/reviews` | Create + list + delete |
| Donations | `/api/donations` | CRUD + claim + complete |
| Rewards | `/api/rewards` | Balance + history + redeem |
| Admin | `/api/admin` | Dashboard stats + activities |
| Notifications | `/api/notifications` | List + mark read + delete |

---

## 🗃️ Database Models

| Model | Purpose |
|---|---|
| User | Customers, owners, delivery partners, admin |
| Restaurant | Multi-vendor restaurant profiles |
| DeliveryPartner | Rider profiles linked to User |
| Category | Food categories (Biryani, Pizza, etc.) |
| Dish | Menu items per restaurant |
| Address | Saved delivery addresses |
| Cart | Per-user cart with coupon |
| Order | Full order lifecycle with status history |
| Coupon | Discount codes with validation rules |
| Review | Restaurant ratings and comments |
| Donation | Food for Everyone donations |
| DonationClaim | Claim tracking for donations |
| RewardTransaction | Points earn/redeem history |
| Notification | In-app notifications |

---

## 🎨 Design System

| Token | Value |
|---|---|
| Primary (Navy) | `#172554` |
| Secondary (Orange) | `#FF7A35` |
| Background | `#F8FAFC` |
| Text | `#172033` |
| Success | `#16A34A` |
| Error | `#DC2626` |

---

## 🌱 Seed Data Included

- 1 Admin account
- 5 Restaurant owners
- 10 Restaurants in Ahmedabad (Navrangpura, Bopal, Satellite, Maninagar, Vastrapur, Thaltej, Bodakdev, Prahladnagar, CG Road, Drive-in Road)
- 8 Food categories
- 42 Dishes (mix of veg and non-veg)
- 3 Delivery partners (pre-approved)
- 5 Customers
- 5 Coupons: `WELCOME20`, `BITERUSH50`, `SAVE30`, `FREEDELIVERY`, `FLAT100`
- 10 Sample orders in various statuses
- 5 Food donations

---

## ✅ Completed Features

### Customer
- Browse restaurants with search & filters
- View menus and dish details
- Cart management with coupon apply
- Multi-step checkout (COD + Simulated Online Payment)
- Real-time order tracking with status timeline
- Favourite restaurants
- Saved delivery addresses
- Review and rate restaurants
- Reward points system

### Restaurant Owner
- Full restaurant profile management
- Menu CRUD with categories
- Real-time incoming orders (30s auto-refresh)
- Order status management
- Sales analytics with top dishes
- Promotional offers

### Delivery Partner
- Online/Offline toggle
- View and accept assigned deliveries
- Step-by-step delivery status updates
- Earnings and history dashboard

### Admin
- Complete platform oversight dashboard
- Approve/reject restaurant registrations
- Approve delivery partners
- Full CRUD on all entities
- Manage coupons and offers
- Monitor food donations
- Platform reports and analytics

### Food for Everyone (Unique Feature)
- Donate surplus food with form + image
- Browse available donations
- Claim mechanism with duplicate prevention
- Reward points for completed donations (50 pts per donation)
- Redeem 100 points for ₹30 coupon

---

## ⚙️ Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/biterush
JWT_SECRET=biterush_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

---

## 🔧 Available Scripts

### Backend (from `/server`)
```bash
npm run dev     # Development with nodemon
npm start       # Production
npm run seed    # Populate database with sample data
```

### Frontend (from `/client`)
```bash
npm run dev     # Development server (port 5173)
npm run build   # Production build
npm run preview # Preview production build
```

---

## 📌 Notes

- **Payments**: COD is real; online payment is simulated (no actual charges)
- **Order Tracking**: Status-based tracking (not live GPS)
- **Images**: Stored locally in `/server/uploads/` (use Cloudinary for production)
- **Email**: Not implemented (forgot password shows success message only)
- This is a **SEM 5 Project** — not production-ready as-is

---

*Built with ❤️ for Ahmedabad | BiteRush © 2024*
