# 🍕 BiteRush – Multi-Vendor Food Ordering & Food Donation Platform

> **Delivering Happiness, One Bite at a Time** | Ahmedabad, Gujarat, India

BiteRush is a full-stack, multi-vendor food ordering and management platform with a unique **Food for Everyone** donation feature. It connects customers, restaurant owners, delivery partners, and administrators through one integrated platform.

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| File Upload | Multer |
| Icons | Lucide React |

## ✨ Key Features

### Customer
- Browse restaurants and food menus.
- Search and filter restaurants.
- Add dishes to cart and apply coupons.
- Checkout with COD and simulated online payment.
- Track order status through a timeline.
- Manage profile, addresses and favourites.
- Review and rate restaurants.
- Earn and redeem reward points.

### Restaurant Owner
- Manage restaurant profiles.
- Add, update and delete dishes.
- Manage incoming orders.
- Update order statuses.
- View sales analytics.
- Create promotional offers.

### Delivery Partner
- Online/Offline availability.
- View assigned deliveries.
- Update delivery statuses.
- Track earnings and delivery history.

### Super Admin
- Admin dashboard and analytics.
- Manage customers and restaurant owners.
- Approve restaurants and delivery partners.
- Manage dishes, categories, orders and offers.
- Monitor food donations.
- View platform reports.

### Food for Everyone
- Donate surplus food.
- Browse available food donations.
- Claim available donations.
- Prevent duplicate donation claims.
- Earn reward points for completed donations.
- Redeem points for discount coupons.

## 📋 Prerequisites

- Node.js v18 or higher
- npm v9 or higher
- MongoDB v6 or MongoDB Atlas

## ⚡ Installation & Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd BiteRush
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create your `.env` file using `.env.example`.

Configure your MongoDB connection and JWT secret in the environment file.

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

### 3. Seed Sample Data

```bash
npm run seed
```

### 4. Start Backend

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 5. Configure Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 📁 Project Structure

```text
BiteRush/
│
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── server/                 # Node.js backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seeders/
│   ├── services/
│   ├── utils/
│   ├── uploads/
│   ├── server.js
│   └── package.json
│
├── presentation/            # Project presentation
│
├── report/                  # Project documentation
│
├── .gitignore
└── README.md
```

## 🗃️ Database Models

- User
- Restaurant
- DeliveryPartner
- Category
- Dish
- Address
- Cart
- Order
- Coupon
- Review
- Donation
- DonationClaim
- RewardTransaction
- Notification

## 🌐 API Modules

| Module | Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Users | `/api/users` |
| Restaurants | `/api/restaurants` |
| Categories | `/api/categories` |
| Dishes | `/api/dishes` |
| Cart | `/api/cart` |
| Orders | `/api/orders` |
| Delivery | `/api/delivery` |
| Coupons | `/api/coupons` |
| Reviews | `/api/reviews` |
| Donations | `/api/donations` |
| Rewards | `/api/rewards` |
| Admin | `/api/admin` |
| Notifications | `/api/notifications` |

## 🔧 Available Scripts

### Backend

```bash
npm run dev
npm start
npm run seed
```

### Frontend

```bash
npm run dev
npm run build
npm run preview
```

## 🌍 Deployment

BiteRush can be deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

Production deployment requires configuring environment variables, CORS, API URLs and persistent image storage.

## 📌 Important Notes

- Cash on Delivery is supported.
- Online payment is simulated and does not process actual payments.
- Order tracking is status-based, not live GPS tracking.
- Uploaded images are stored locally by default.
- Email functionality is not fully implemented.
- This project was developed as a BSc IT Semester 5 academic project and is not production-ready without further configuration and testing.

## 👨‍💻 Project

**BiteRush – Online Food Ordering & Management System**

Developed as a BSc IT Semester 5 project.

**Built with ❤️ in Ahmedabad, Gujarat, India.**