require('dotenv').config();
const dns = require('dns');
const fs = require('fs');
const path = require('path');
dns.setServers(['8.8.8.8', '8.8.4.4']);

// Existing demo food photos (tracked in Git under server/uploads/demo).
const DEMO_IMAGES = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'demo-images.json'), 'utf8'));
  } catch (error) {
    return {};
  }
})();
const DISH_IMAGE_TAG_BY_CATEGORY = {
  Biryani: 'biryani',
  Pizza: 'pizza',
  Burger: 'burger',
  'South Indian': 'southindian',
  Chinese: 'chinese',
  'Gujarati Thali': 'gujarati',
  Desserts: 'dessert',
  Beverages: 'beverage',
  Punjabi: 'punjabi',
  'North Indian': 'punjabi',
  Sandwich: 'sandwich',
  'Street Food': 'streetfood',
  Healthy: 'salad',
  Mughlai: 'punjabi',
  Italian: 'pasta',
  Bakery: 'breakfast',
  Asian: 'chinese',
  'Fast Food': 'streetfood',
};
const mongoose = require('mongoose');

// Import models
const User = require('../models/User');
const DeliveryPartner = require('../models/DeliveryPartner');
const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const Dish = require('../models/Dish');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const Donation = require('../models/Donation');
const DonationClaim = require('../models/DonationClaim');
const RewardTransaction = require('../models/RewardTransaction');
const Notification = require('../models/Notification');
const Address = require('../models/Address');
const Cart = require('../models/Cart');
const Review = require('../models/Review');

const seedDB = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/biterush';
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB successfully.');

    // Step 1: Clear all collections
    console.log('🧹 Clearing existing database collections...');
    await Promise.all([
      User.deleteMany({}),
      DeliveryPartner.deleteMany({}),
      Restaurant.deleteMany({}),
      Category.deleteMany({}),
      Dish.deleteMany({}),
      Coupon.deleteMany({}),
      Order.deleteMany({}),
      Donation.deleteMany({}),
      DonationClaim.deleteMany({}),
      RewardTransaction.deleteMany({}),
      Notification.deleteMany({}),
      Address.deleteMany({}),
      Cart.deleteMany({}),
      Review.deleteMany({}),
    ]);
    console.log('✅ All collections cleared.');

    // Step 2: Create Users
    console.log('👥 Creating users (Admin, Restaurant Owners, Delivery Partners, Customers)...');

    const adminUser = await User.create({
      name: 'BiteRush Admin',
      email: 'admin@biterush.com',
      password: 'Admin@123',
      role: 'admin',
      phone: '9999999999',
    });

    const ownersData = [
      { name: 'Rajesh Patel', email: 'owner1@biterush.com', password: 'Password@123', role: 'restaurant_owner', phone: '9825011111' },
      { name: 'Vikram Mehta', email: 'owner2@biterush.com', password: 'Password@123', role: 'restaurant_owner', phone: '9825022222' },
      { name: 'Anjali Sharma', email: 'owner3@biterush.com', password: 'Password@123', role: 'restaurant_owner', phone: '9825033333' },
      { name: 'Amit Shah', email: 'owner4@biterush.com', password: 'Password@123', role: 'restaurant_owner', phone: '9825044444' },
      { name: 'Kavita Joshi', email: 'owner5@biterush.com', password: 'Password@123', role: 'restaurant_owner', phone: '9825055555' },
    ];
    const owners = await Promise.all(ownersData.map((o) => User.create(o)));

    const deliveryUsersData = [
      { name: 'Ramesh Kumar', email: 'delivery1@biterush.com', password: 'Password@123', role: 'delivery_partner', phone: '9879011111' },
      { name: 'Suresh Patel', email: 'delivery2@biterush.com', password: 'Password@123', role: 'delivery_partner', phone: '9879022222' },
      { name: 'Mahesh Verma', email: 'delivery3@biterush.com', password: 'Password@123', role: 'delivery_partner', phone: '9879033333' },
    ];
    const deliveryUsers = await Promise.all(deliveryUsersData.map((d) => User.create(d)));

    const customersData = [
      { name: 'Priya Desai', email: 'customer1@biterush.com', password: 'Password@123', role: 'customer', phone: '9898011111', rewardPoints: 120 },
      { name: 'Rahul Verma', email: 'customer2@biterush.com', password: 'Password@123', role: 'customer', phone: '9898022222', rewardPoints: 80 },
      { name: 'Sneha Gupta', email: 'customer3@biterush.com', password: 'Password@123', role: 'customer', phone: '9898033333', rewardPoints: 50 },
      { name: 'Rohan Nair', email: 'customer4@biterush.com', password: 'Password@123', role: 'customer', phone: '9898044444', rewardPoints: 150 },
      { name: 'Neha Patel', email: 'customer5@biterush.com', password: 'Password@123', role: 'customer', phone: '9898055555', rewardPoints: 20 },
    ];
    const customers = await Promise.all(customersData.map((c) => User.create(c)));

    console.log(`✅ Created 1 Admin, 5 Owners, 3 Delivery Partners, and 5 Customers.`);

    // Step 3: Create DeliveryPartner profiles
    console.log('🛵 Creating Delivery Partner profiles...');
    const deliveryPartners = await Promise.all([
      DeliveryPartner.create({
        user: deliveryUsers[0]._id,
        vehicleType: 'bike',
        vehicleNumber: 'GJ-01-AB-1234',
        isApproved: true,
        isOnline: true,
        totalDeliveries: 45,
        totalEarnings: 1800,
        rating: 4.8,
      }),
      DeliveryPartner.create({
        user: deliveryUsers[1]._id,
        vehicleType: 'bike',
        vehicleNumber: 'GJ-01-CD-5678',
        isApproved: true,
        isOnline: true,
        totalDeliveries: 30,
        totalEarnings: 1200,
        rating: 4.6,
      }),
      DeliveryPartner.create({
        user: deliveryUsers[2]._id,
        vehicleType: 'scooter',
        vehicleNumber: 'GJ-01-EF-9012',
        isApproved: true,
        isOnline: false,
        totalDeliveries: 15,
        totalEarnings: 600,
        rating: 4.5,
      }),
    ]);
    console.log(`✅ Created ${deliveryPartners.length} Delivery Partner profiles.`);

    // Step 4: Create Categories
    console.log('📂 Creating Categories...');
    const categoriesData = [
      { name: 'Biryani', sortOrder: 1, description: 'Fragrant and authentic dum biryanis' },
      { name: 'Pizza', sortOrder: 2, description: 'Cheesy, stone-baked and loaded pizzas' },
      { name: 'Burger', sortOrder: 3, description: 'Juicy gourmet burgers with crisp sides' },
      { name: 'South Indian', sortOrder: 4, description: 'Crispy dosas, fluffy idlis, and fresh chutneys' },
      { name: 'Chinese', sortOrder: 5, description: 'Desi-Chinese noodles, fried rice, and gravies' },
      { name: 'Gujarati Thali', sortOrder: 6, description: 'Traditional Gujarati sweet and savory thalis' },
      { name: 'Desserts', sortOrder: 7, description: 'Decadent sweets, pastries, and ice creams' },
      { name: 'Beverages', sortOrder: 8, description: 'Refreshing shakes, mocktails, and fresh juices' },
    ];
    const categories = await Promise.all(categoriesData.map((c) => Category.create(c)));
    console.log(`✅ Created ${categories.length} Categories.`);

    // Map categories by name for easy reference
    const catMap = {};
    categories.forEach((cat) => {
      catMap[cat.name] = cat._id;
    });

    // Step 5: Create 10 Restaurants in Ahmedabad
    console.log('🏪 Creating 10 Restaurants in Ahmedabad...');
    const restaurantsData = [
      {
        name: 'Spice Garden',
        owner: owners[0]._id,
        description: 'Authentic Gujarati unlimited thalis with pure ghee sweets',
        cuisineType: ['Gujarati Thali', 'North Indian'],
        address: { line1: 'Shop 101, University Plaza', area: 'Navrangpura', city: 'Ahmedabad', pincode: '380009' },
        phone: '9825011111',
        email: 'spicegarden@biterush.com',
        logo: '/uploads/demo/logos/spice-garden.svg',
        coverImage: '/uploads/demo/gujarati-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 30,
        minOrder: 150,
        deliveryTime: '25-35 mins',
        openingHours: { open: '11:00', close: '23:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.6,
        totalReviews: 24,
      },
      {
        name: 'Biryani House',
        owner: owners[1]._id,
        description: 'Hyderabadi and Lucknowi royal biryanis slow-cooked in handis',
        cuisineType: ['Biryani', 'Mughlai'],
        address: { line1: '42 South Bopal Road', area: 'Bopal', city: 'Ahmedabad', pincode: '380058' },
        phone: '9825022222',
        email: 'biryanihouse@biterush.com',
        logo: '/uploads/demo/logos/biryani-house.svg',
        coverImage: '/uploads/demo/biryani-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 35,
        minOrder: 200,
        deliveryTime: '30-40 mins',
        openingHours: { open: '12:00', close: '23:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.7,
        totalReviews: 38,
      },
      {
        name: 'Pizza Paradise',
        owner: owners[2]._id,
        description: 'Artisanal wood-fired pizzas, garlic breads, and pasta specials',
        cuisineType: ['Pizza', 'Italian'],
        address: { line1: '12 Prernatirth Derasar Road', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
        phone: '9825033333',
        email: 'pizzaparadise@biterush.com',
        logo: '/uploads/demo/logos/pizza-paradise.svg',
        coverImage: '/uploads/demo/pizza-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 25,
        minOrder: 180,
        deliveryTime: '20-30 mins',
        openingHours: { open: '11:30', close: '00:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.5,
        totalReviews: 19,
      },
      {
        name: 'Burger Barn',
        owner: owners[3]._id,
        description: 'Smash burgers, loaded fries, and thick American milkshakes',
        cuisineType: ['Burger', 'Fast Food'],
        address: { line1: '15 Rambagh Complex', area: 'Maninagar', city: 'Ahmedabad', pincode: '380008' },
        phone: '9825044444',
        email: 'burgerbarn@biterush.com',
        logo: '/uploads/demo/logos/burger-barn.svg',
        coverImage: '/uploads/demo/burger-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 20,
        minOrder: 120,
        deliveryTime: '20-30 mins',
        openingHours: { open: '12:00', close: '01:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.4,
        totalReviews: 15,
      },
      {
        name: 'Dosa Delight',
        owner: owners[4]._id,
        description: 'Over 50 varieties of butter paper dosas, uttapams, and filter coffee',
        cuisineType: ['South Indian'],
        address: { line1: '8 Vastrapur Lake Road', area: 'Vastrapur', city: 'Ahmedabad', pincode: '380015' },
        phone: '9825055555',
        email: 'dosadelight@biterush.com',
        logo: '/uploads/demo/logos/dosa-delight.svg',
        coverImage: '/uploads/demo/southindian-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 25,
        minOrder: 100,
        deliveryTime: '15-25 mins',
        openingHours: { open: '08:00', close: '22:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.8,
        totalReviews: 42,
      },
      {
        name: 'Dragon Palace',
        owner: owners[0]._id,
        description: 'Hot wok tossed noodles, dim sums, and fiery Manchurian gravies',
        cuisineType: ['Chinese', 'Asian'],
        address: { line1: '21 Sindhu Bhavan Marg', area: 'Thaltej', city: 'Ahmedabad', pincode: '380059' },
        phone: '9825011111',
        email: 'dragonpalace@biterush.com',
        logo: '/uploads/demo/logos/dragon-palace.svg',
        coverImage: '/uploads/demo/chinese-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 30,
        minOrder: 150,
        deliveryTime: '25-35 mins',
        openingHours: { open: '12:00', close: '23:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.3,
        totalReviews: 18,
      },
      {
        name: 'Sweet Treats',
        owner: owners[1]._id,
        description: 'Pastries, chocolate truffles, brownies, and cold sundaes',
        cuisineType: ['Desserts', 'Bakery'],
        address: { line1: '5 Judges Bungalow Road', area: 'Bodakdev', city: 'Ahmedabad', pincode: '380054' },
        phone: '9825022222',
        email: 'sweettreats@biterush.com',
        logo: '/uploads/demo/logos/sweet-treats.svg',
        coverImage: '/uploads/demo/dessert-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 20,
        minOrder: 99,
        deliveryTime: '15-25 mins',
        openingHours: { open: '10:00', close: '23:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.6,
        totalReviews: 29,
      },
      {
        name: 'The Thali House',
        owner: owners[2]._id,
        description: 'Royal Kathiyawadi and Gujarati seasonal delicacies',
        cuisineType: ['Gujarati Thali'],
        address: { line1: '10 Corporate Road', area: 'Prahladnagar', city: 'Ahmedabad', pincode: '380015' },
        phone: '9825033333',
        email: 'thalihouse@biterush.com',
        logo: '/uploads/demo/logos/the-thali-house.svg',
        coverImage: '/uploads/demo/gujarati-2.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 30,
        minOrder: 200,
        deliveryTime: '30-40 mins',
        openingHours: { open: '11:00', close: '22:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.5,
        totalReviews: 31,
      },
      {
        name: 'CG Bites',
        owner: owners[3]._id,
        description: 'Urban street food cafe serving Frankie, sandwiches, fries, and shakes',
        cuisineType: ['Burger', 'Beverages', 'Fast Food'],
        address: { line1: '88 CG Road, Ellisbridge', area: 'CG Road', city: 'Ahmedabad', pincode: '380006' },
        phone: '9825044444',
        email: 'cgbites@biterush.com',
        logo: '/uploads/demo/logos/cg-bites.svg',
        coverImage: '/uploads/demo/streetfood-1.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 25,
        minOrder: 100,
        deliveryTime: '20-30 mins',
        openingHours: { open: '11:00', close: '00:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.2,
        totalReviews: 21,
      },
      {
        name: 'Drive-In Delights',
        owner: owners[4]._id,
        description: 'Late night open air bistro serving mocktails, pizzas, and desserts',
        cuisineType: ['Pizza', 'Beverages', 'Desserts'],
        address: { line1: 'Drive-In Cinema Road', area: 'Drive-in Road', city: 'Ahmedabad', pincode: '380052' },
        phone: '9825055555',
        email: 'driveindelights@biterush.com',
        logo: '/uploads/demo/logos/drive-in-delights.svg',
        coverImage: '/uploads/demo/pizza-2.jpg',
        isApproved: true,
        isActive: true,
        deliveryFee: 30,
        minOrder: 150,
        deliveryTime: '25-35 mins',
        openingHours: { open: '16:00', close: '02:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        avgRating: 4.4,
        totalReviews: 16,
      },
    ];

    const restaurants = await Promise.all(restaurantsData.map((r) => Restaurant.create(r)));
    console.log(`✅ Created ${restaurants.length} Restaurants.`);

    // Step 6: Create 40+ Dishes across all 10 Restaurants (4-5 dishes per restaurant)
    console.log('🍲 Creating 40+ dishes across restaurants...');
    const dishesData = [
      // 1. Spice Garden (Gujarati Thali, North Indian)
      {
        restaurant: restaurants[0]._id,
        category: catMap['Gujarati Thali'],
        name: 'Special Gujarati Deluxe Thali',
        description: '4 Rotis, 2 Sabzis, Dal, Rice, Kadhi, 2 Farsan, Sweet, Salad, Papad, Chaas',
        price: 240,
        discountedPrice: 210,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[0]._id,
        category: catMap['Gujarati Thali'],
        name: 'Kathiyawadi Ringan Olo with Bajra No Rotlo',
        description: 'Smoky roasted eggplant mash with jaggery, white butter, and 2 bajra rotlas',
        price: 190,
        discountedPrice: 175,
        isVeg: true,
        isAvailable: true,
        preparationTime: 25,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[0]._id,
        category: catMap['Gujarati Thali'],
        name: 'Surti Sev Usal Combo',
        description: 'Spicy pea gravy topped with crunchy sev, onions, lemon, and 3 butter buns',
        price: 120,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[0]._id,
        category: catMap['Beverages'],
        name: 'Rajwadi Masala Chaas',
        description: 'Chilled spiced buttermilk with roasted cumin, mint, and ginger',
        price: 40,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 5,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[0]._id,
        category: catMap['Desserts'],
        name: 'Shrikhand Puri Platter',
        description: 'Kesar Pista Shrikhand served with 5 piping hot puffed wheat puris',
        price: 150,
        discountedPrice: 135,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'mild',
      },

      // 2. Biryani House (Biryani)
      {
        restaurant: restaurants[1]._id,
        category: catMap['Biryani'],
        name: 'Hyderabadi Chicken Dum Biryani',
        description: 'Succulent chicken marinated in aromatic spices slow cooked with long grain basmati rice',
        price: 320,
        discountedPrice: 290,
        isVeg: false,
        isAvailable: true,
        preparationTime: 25,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[1]._id,
        category: catMap['Biryani'],
        name: 'Royal Paneer Tikka Biryani',
        description: 'Charcoal grilled cottage cheese chunks cooked in spiced saffron gravy and basmati rice',
        price: 260,
        discountedPrice: 235,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[1]._id,
        category: catMap['Biryani'],
        name: 'Mutton Handi Dum Biryani',
        description: 'Tender baby mutton pieces layered with mint, caramelized onions, and kewra water',
        price: 450,
        discountedPrice: null,
        isVeg: false,
        isAvailable: true,
        preparationTime: 30,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[1]._id,
        category: catMap['Biryani'],
        name: 'Veg Dum Biryani with Mirchi Salan',
        description: 'Garden fresh vegetables and paneer infused with fragrant biryani masala',
        price: 220,
        discountedPrice: 199,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[1]._id,
        category: catMap['Beverages'],
        name: 'Royal Rose Sherbet',
        description: 'Cold and refreshing rose water cooler with sabja seeds',
        price: 60,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 5,
        spiceLevel: 'mild',
      },

      // 3. Pizza Paradise (Pizza)
      {
        restaurant: restaurants[2]._id,
        category: catMap['Pizza'],
        name: 'Margherita Classica Pizza',
        description: 'San Marzano tomato sauce, fresh buffalo mozzarella, fresh basil, and extra virgin olive oil',
        price: 260,
        discountedPrice: 229,
        isVeg: true,
        isAvailable: true,
        preparationTime: 18,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[2]._id,
        category: catMap['Pizza'],
        name: 'Paneer Makhani Fusion Pizza',
        description: 'Spiced tandoori paneer, capsicum, red onion, and rich butter masala glaze on mozzarella',
        price: 340,
        discountedPrice: 299,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[2]._id,
        category: catMap['Pizza'],
        name: 'BBQ Chicken Feast Pizza',
        description: 'Tender smoked chicken breast, barbecue drizzle, jalapenos, and mozzarella',
        price: 390,
        discountedPrice: 350,
        isVeg: false,
        isAvailable: true,
        preparationTime: 22,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[2]._id,
        category: catMap['Pizza'],
        name: 'Cheesy Garlic Bread Sticks',
        description: 'Freshly baked pull-apart bread topped with roasted garlic butter and mozzarella',
        price: 140,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 12,
        spiceLevel: 'mild',
      },

      // 4. Burger Barn (Burger)
      {
        restaurant: restaurants[3]._id,
        category: catMap['Burger'],
        name: 'Classic Aloo Tikki Crunch Burger',
        description: 'Crispy spiced potato patty, mint mayo, crunchy lettuce, and sliced tomatoes',
        price: 99,
        discountedPrice: 79,
        isVeg: true,
        isAvailable: true,
        preparationTime: 12,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[3]._id,
        category: catMap['Burger'],
        name: 'Double Cheese Paneer Royale Burger',
        description: 'Golden fried paneer patty stuffed with molten cheese and chipotle dressing',
        price: 180,
        discountedPrice: 159,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[3]._id,
        category: catMap['Burger'],
        name: 'Crispy Fried Chicken Zinger Burger',
        description: 'Deep fried buttermilk spiced chicken fillet with garlic herb sauce in brioche',
        price: 220,
        discountedPrice: 199,
        isVeg: false,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[3]._id,
        category: catMap['Burger'],
        name: 'Peri Peri Masala Fries',
        description: 'Golden crispy skin-on potato fries tossed in fiery African peri peri powder',
        price: 90,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 8,
        spiceLevel: 'spicy',
      },

      // 5. Dosa Delight (South Indian)
      {
        restaurant: restaurants[4]._id,
        category: catMap['South Indian'],
        name: 'Mysore Masala Butter Dosa',
        description: 'Crispy rice crepe smeared with fiery red garlic chutney and filled with potato sabzi',
        price: 140,
        discountedPrice: 125,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[4]._id,
        category: catMap['South Indian'],
        name: 'Cheese Chilli Burst Dosa',
        description: 'Stuffed with gooey mozzarella, green chillies, spring onions, and butter',
        price: 170,
        discountedPrice: 150,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[4]._id,
        category: catMap['South Indian'],
        name: 'Steamed Ghee Podi Idli (4 pcs)',
        description: 'Pillowy soft fermented rice cakes tossed in aromatic gunpowder and desi ghee',
        price: 110,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[4]._id,
        category: catMap['South Indian'],
        name: 'Crispy Medu Vada Sambar (2 pcs)',
        description: 'Golden brown lentil donuts served with piping hot drumstick sambar & coconut chutney',
        price: 90,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[4]._id,
        category: catMap['Beverages'],
        name: 'Traditional Filter Coffee',
        description: 'Frothy hot chicory blended South Indian decoction coffee',
        price: 50,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 5,
        spiceLevel: 'mild',
      },

      // 6. Dragon Palace (Chinese)
      {
        restaurant: restaurants[5]._id,
        category: catMap['Chinese'],
        name: 'Veg Hakka Noodles & Manchurian Combo',
        description: 'Wok tossed thin noodles with bell peppers served with veg balls in dark soya gravy',
        price: 210,
        discountedPrice: 189,
        isVeg: true,
        isAvailable: true,
        preparationTime: 18,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[5]._id,
        category: catMap['Chinese'],
        name: 'Chilli Chicken Gravy with Fried Rice',
        description: 'Boneless batter fried chicken cubes tossed in ginger, green chillies, and soy sauce',
        price: 280,
        discountedPrice: 249,
        isVeg: false,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[5]._id,
        category: catMap['Chinese'],
        name: 'Schezwan Paneer Dry',
        description: 'Crispy cottage cheese wok-fried with homemade pungent Schezwan peppers',
        price: 220,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[5]._id,
        category: catMap['Chinese'],
        name: 'Steamed Chicken Momos (6 pcs)',
        description: 'Dumplings filled with finely minced chicken and scallions served with fiery red dip',
        price: 160,
        discountedPrice: 140,
        isVeg: false,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'spicy',
      },

      // 7. Sweet Treats (Desserts)
      {
        restaurant: restaurants[6]._id,
        category: catMap['Desserts'],
        name: 'Death by Chocolate Sundae',
        description: 'Fudge brownie, dark chocolate gelato, whipped cream, cherries, and hot fudge',
        price: 210,
        discountedPrice: 185,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[6]._id,
        category: catMap['Desserts'],
        name: 'Sizzling Brownie with Vanilla Scoop',
        description: 'Walnut brownie served on a smoking hot iron plate drenched in chocolate sauce',
        price: 190,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[6]._id,
        category: catMap['Desserts'],
        name: 'Red Velvet Pastry Slice',
        description: 'Soft layered red velvet sponge cake topped with light cream cheese frosting',
        price: 110,
        discountedPrice: 99,
        isVeg: true,
        isAvailable: true,
        preparationTime: 5,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[6]._id,
        category: catMap['Beverages'],
        name: 'Cold Belgian Chocolate Shake',
        description: 'Ultra thick milkshake blended with pure dark chocolate chunks',
        price: 140,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 8,
        spiceLevel: 'mild',
      },

      // 8. The Thali House (Gujarati Thali)
      {
        restaurant: restaurants[7]._id,
        category: catMap['Gujarati Thali'],
        name: 'Kathiyawadi Rajwadi Thali',
        description: 'Ringan Olo, Sev Tameta Nu Shaak, Lasaniya Bataka, 3 Bajra Rotla, Gol, Chhash',
        price: 230,
        discountedPrice: 200,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[7]._id,
        category: catMap['Gujarati Thali'],
        name: 'Sev Tameta Nu Shaak with Phulka Roti (4 pcs)',
        description: 'Sweet and tangy tomato curry topped with nylon sev, served with hot phulkas',
        price: 160,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[7]._id,
        category: catMap['Gujarati Thali'],
        name: 'Dal Dhokli Bowl with Steamed Rice',
        description: 'Spiced wheat flour strips simmered in sweet and spicy lentil broth with ghee',
        price: 140,
        discountedPrice: 125,
        isVeg: true,
        isAvailable: true,
        preparationTime: 18,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[7]._id,
        category: catMap['Desserts'],
        name: 'Gulab Jamun (2 pcs)',
        description: 'Soft melt-in-mouth milk solids soaked in rose cardamom sugar syrup',
        price: 60,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 5,
        spiceLevel: 'mild',
      },

      // 9. CG Bites (Fast food, Burgers, Shakes)
      {
        restaurant: restaurants[8]._id,
        category: catMap['Burger'],
        name: 'Mumbai Style Grilled Veg Club Sandwich',
        description: 'Triple layer sandwich loaded with potatoes, beetroot, cucumber, mint dip and cheese',
        price: 130,
        discountedPrice: 115,
        isVeg: true,
        isAvailable: true,
        preparationTime: 12,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[8]._id,
        category: catMap['Burger'],
        name: 'Paneer Makhani Kathi Roll',
        description: 'Flaky paratha wrap stuffed with charcoal grilled paneer, onions, and chutneys',
        price: 140,
        discountedPrice: 120,
        isVeg: true,
        isAvailable: true,
        preparationTime: 15,
        spiceLevel: 'medium',
      },
      {
        restaurant: restaurants[8]._id,
        category: catMap['Beverages'],
        name: 'Mango Mastani Shake',
        description: 'Rich Alphonso mango milkshake garnished with ice cream, nuts, and tutty fruity',
        price: 120,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 8,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[8]._id,
        category: catMap['Burger'],
        name: 'Cheesy Jalapeno Nachos Platter',
        description: 'Crunchy tortilla chips smothered in hot cheese sauce, salsa, and pickled jalapenos',
        price: 150,
        discountedPrice: 130,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10,
        spiceLevel: 'medium',
      },

      // 10. Drive-In Delights (Pizza, Shakes, Desserts)
      {
        restaurant: restaurants[9]._id,
        category: catMap['Pizza'],
        name: 'Four Cheese Margherita Extravaganza',
        description: 'Loaded with mozzarella, cheddar, gouda, and parmesan cheese on crispy crust',
        price: 380,
        discountedPrice: 329,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[9]._id,
        category: catMap['Pizza'],
        name: 'Spicy Peri Peri Paneer Thin Crust Pizza',
        description: 'Thin crispy crust with fiery peri-peri paneer chunks, roasted onions, and olives',
        price: 360,
        discountedPrice: 315,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20,
        spiceLevel: 'spicy',
      },
      {
        restaurant: restaurants[9]._id,
        category: catMap['Beverages'],
        name: 'Blue Curacao Mojito Cooler',
        description: 'Sparkling citrus mocktail with crushed ice, fresh mint, and lemon wedges',
        price: 90,
        discountedPrice: null,
        isVeg: true,
        isAvailable: true,
        preparationTime: 6,
        spiceLevel: 'mild',
      },
      {
        restaurant: restaurants[9]._id,
        category: catMap['Desserts'],
        name: 'Churros with Warm Nutella Dip (4 pcs)',
        description: 'Crispy fried Spanish dough pastries rolled in cinnamon sugar served with melted chocolate',
        price: 160,
        discountedPrice: 145,
        isVeg: true,
        isAvailable: true,
        preparationTime: 12,
        spiceLevel: 'mild',
      },
    ];

    // Assign a local demo photo based on the dish category.
    const categoryNameById = {};
    categories.forEach((cat) => {
      categoryNameById[cat._id.toString()] = cat.name;
    });
    const imageCounters = {};
    const pickDishImage = (categoryId) => {
      const tag = DISH_IMAGE_TAG_BY_CATEGORY[categoryNameById[String(categoryId)]] || 'streetfood';
      const pool = (DEMO_IMAGES[tag] || []).filter(Boolean);
      if (!pool.length) return '';
      const index = imageCounters[tag] || 0;
      imageCounters[tag] = index + 1;
      return pool[index % pool.length];
    };

    const dishes = await Promise.all(
      dishesData.map((d) => Dish.create({ ...d, image: d.image || pickDishImage(d.category) }))
    );
    console.log(`✅ Created ${dishes.length} Dishes across all 10 restaurants.`);

    // Step 7: Create 5 Coupons
    console.log('🏷️ Creating 5 Discount Coupons...');
    const now = Date.now();
    const couponsData = [
      {
        code: 'WELCOME20',
        title: 'Welcome Offer',
        description: 'Get 20% off on your first food order',
        discountType: 'percentage',
        discountValue: 20,
        minOrderAmount: 199,
        maxDiscount: 100,
        expiryDate: new Date(now + 365 * 24 * 60 * 60 * 1000), // 1 year
        isActive: true,
        createdBy: adminUser._id,
      },
      {
        code: 'BITERUSH50',
        title: 'BiteRush Special',
        description: 'Flat ₹50 discount on orders above ₹299',
        discountType: 'fixed',
        discountValue: 50,
        minOrderAmount: 299,
        expiryDate: new Date(now + 365 * 24 * 60 * 60 * 1000), // 1 year
        isActive: true,
        createdBy: adminUser._id,
      },
      {
        code: 'SAVE30',
        title: 'Save 30%',
        description: 'Save 30% up to ₹150 on your party order',
        discountType: 'percentage',
        discountValue: 30,
        minOrderAmount: 399,
        maxDiscount: 150,
        expiryDate: new Date(now + 180 * 24 * 60 * 60 * 1000), // 6 months
        isActive: true,
        createdBy: adminUser._id,
      },
      {
        code: 'FREEDELIVERY',
        title: 'Free Delivery',
        description: 'Enjoy free delivery on your meal order',
        discountType: 'fixed',
        discountValue: 30,
        minOrderAmount: 149,
        expiryDate: new Date(now + 90 * 24 * 60 * 60 * 1000), // 3 months
        isActive: true,
        createdBy: adminUser._id,
      },
      {
        code: 'FLAT100',
        title: 'Flat ₹100 Off',
        description: 'Mega savings of ₹100 on orders over ₹499',
        discountType: 'fixed',
        discountValue: 100,
        minOrderAmount: 499,
        expiryDate: new Date(now + 60 * 24 * 60 * 60 * 1000), // 2 months
        isActive: true,
        createdBy: adminUser._id,
      },
    ];

    const coupons = await Promise.all(couponsData.map((c) => Coupon.create(c)));
    console.log(`✅ Created ${coupons.length} Coupons.`);

    // Step 8: Create 10 Sample Orders in various statuses
    console.log('📦 Creating 10 Sample Orders in various statuses...');
    const sampleOrdersData = [
      {
        customer: customers[0]._id,
        restaurant: restaurants[0]._id,
        deliveryPartner: deliveryPartners[0]._id,
        items: [
          { dish: dishes[0]._id, name: dishes[0].name, price: 210, qty: 2 },
          { dish: dishes[3]._id, name: dishes[3].name, price: 40, qty: 2 },
        ],
        deliveryAddress: { line1: 'Flat 402, Shivalik Residency', area: 'Navrangpura', city: 'Ahmedabad', pincode: '380009' },
        payment: { method: 'online', status: 'paid', transactionId: 'SIM_TXN_001' },
        status: 'delivered',
        actualDeliveryTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        subtotal: 500,
        deliveryFee: 30,
        discount: 50,
        total: 480,
        coupon: { code: 'BITERUSH50', discount: 50 },
        isRated: true,
      },
      {
        customer: customers[1]._id,
        restaurant: restaurants[1]._id,
        deliveryPartner: deliveryPartners[1]._id,
        items: [
          { dish: dishes[5]._id, name: dishes[5].name, price: 290, qty: 1 },
          { dish: dishes[6]._id, name: dishes[6].name, price: 235, qty: 1 },
        ],
        deliveryAddress: { line1: 'B-12, Gala Arya', area: 'Bopal', city: 'Ahmedabad', pincode: '380058' },
        payment: { method: 'cod', status: 'paid' },
        status: 'delivered',
        actualDeliveryTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
        subtotal: 525,
        deliveryFee: 35,
        discount: 100,
        total: 460,
        coupon: { code: 'FLAT100', discount: 100 },
        isRated: true,
      },
      {
        customer: customers[2]._id,
        restaurant: restaurants[2]._id,
        deliveryPartner: deliveryPartners[0]._id,
        items: [
          { dish: dishes[10]._id, name: dishes[10].name, price: 229, qty: 1 },
          { dish: dishes[13]._id, name: dishes[13].name, price: 140, qty: 1 },
        ],
        deliveryAddress: { line1: '301, Sun Divine Heights', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
        payment: { method: 'online', status: 'paid', transactionId: 'SIM_TXN_003' },
        status: 'on_the_way',
        subtotal: 369,
        deliveryFee: 25,
        discount: 0,
        total: 394,
      },
      {
        customer: customers[3]._id,
        restaurant: restaurants[3]._id,
        deliveryPartner: deliveryPartners[1]._id,
        items: [
          { dish: dishes[15]._id, name: dishes[15].name, price: 159, qty: 2 },
          { dish: dishes[17]._id, name: dishes[17].name, price: 90, qty: 1 },
        ],
        deliveryAddress: { line1: '14, Pushpak Society', area: 'Maninagar', city: 'Ahmedabad', pincode: '380008' },
        payment: { method: 'cod', status: 'pending' },
        status: 'picked_up',
        subtotal: 408,
        deliveryFee: 20,
        discount: 30,
        total: 398,
        coupon: { code: 'FREEDELIVERY', discount: 30 },
      },
      {
        customer: customers[4]._id,
        restaurant: restaurants[4]._id,
        items: [
          { dish: dishes[18]._id, name: dishes[18].name, price: 125, qty: 2 },
          { dish: dishes[20]._id, name: dishes[20].name, price: 110, qty: 1 },
          { dish: dishes[22]._id, name: dishes[22].name, price: 50, qty: 2 },
        ],
        deliveryAddress: { line1: '702, Lake View Towers', area: 'Vastrapur', city: 'Ahmedabad', pincode: '380015' },
        payment: { method: 'online', status: 'paid', transactionId: 'SIM_TXN_005' },
        status: 'ready',
        subtotal: 460,
        deliveryFee: 25,
        discount: 0,
        total: 485,
      },
      {
        customer: customers[0]._id,
        restaurant: restaurants[5]._id,
        items: [
          { dish: dishes[23]._id, name: dishes[23].name, price: 189, qty: 1 },
          { dish: dishes[25]._id, name: dishes[25].name, price: 220, qty: 1 },
        ],
        deliveryAddress: { line1: 'Flat 402, Shivalik Residency', area: 'Navrangpura', city: 'Ahmedabad', pincode: '380009' },
        payment: { method: 'cod', status: 'pending' },
        status: 'preparing',
        subtotal: 409,
        deliveryFee: 30,
        discount: 81,
        total: 358,
        coupon: { code: 'WELCOME20', discount: 81 },
      },
      {
        customer: customers[1]._id,
        restaurant: restaurants[6]._id,
        items: [
          { dish: dishes[27]._id, name: dishes[27].name, price: 185, qty: 2 },
          { dish: dishes[29]._id, name: dishes[29].name, price: 99, qty: 1 },
        ],
        deliveryAddress: { line1: 'B-12, Gala Arya', area: 'Bopal', city: 'Ahmedabad', pincode: '380058' },
        payment: { method: 'online', status: 'paid', transactionId: 'SIM_TXN_007' },
        status: 'confirmed',
        subtotal: 469,
        deliveryFee: 20,
        discount: 50,
        total: 439,
        coupon: { code: 'BITERUSH50', discount: 50 },
      },
      {
        customer: customers[2]._id,
        restaurant: restaurants[7]._id,
        items: [
          { dish: dishes[31]._id, name: dishes[31].name, price: 200, qty: 2 },
          { dish: dishes[34]._id, name: dishes[34].name, price: 60, qty: 2 },
        ],
        deliveryAddress: { line1: '301, Sun Divine Heights', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
        payment: { method: 'cod', status: 'pending' },
        status: 'pending',
        subtotal: 520,
        deliveryFee: 30,
        discount: 0,
        total: 550,
      },
      {
        customer: customers[3]._id,
        restaurant: restaurants[8]._id,
        items: [
          { dish: dishes[35]._id, name: dishes[35].name, price: 115, qty: 2 },
          { dish: dishes[37]._id, name: dishes[37].name, price: 120, qty: 1 },
        ],
        deliveryAddress: { line1: '14, Pushpak Society', area: 'Maninagar', city: 'Ahmedabad', pincode: '380008' },
        payment: { method: 'cod', status: 'pending' },
        status: 'cancelled',
        cancellationReason: 'Customer requested cancellation due to incorrect address',
        subtotal: 350,
        deliveryFee: 25,
        discount: 0,
        total: 375,
      },
      {
        customer: customers[4]._id,
        restaurant: restaurants[9]._id,
        deliveryPartner: deliveryPartners[0]._id,
        items: [
          { dish: dishes[39]._id, name: dishes[39].name, price: 329, qty: 1 },
          { dish: dishes[41]._id, name: dishes[41].name, price: 90, qty: 2 },
        ],
        deliveryAddress: { line1: '702, Lake View Towers', area: 'Vastrapur', city: 'Ahmedabad', pincode: '380015' },
        payment: { method: 'online', status: 'paid', transactionId: 'SIM_TXN_010' },
        status: 'delivered',
        actualDeliveryTime: new Date(Date.now() - 8 * 60 * 60 * 1000),
        subtotal: 509,
        deliveryFee: 30,
        discount: 100,
        total: 439,
        coupon: { code: 'FLAT100', discount: 100 },
        isRated: true,
      },
    ];

    const createdOrders = [];
    for (let i = 0; i < sampleOrdersData.length; i++) {
      const orderDoc = await Order.create(sampleOrdersData[i]);
      createdOrders.push(orderDoc);
    }
    console.log(`✅ Created ${createdOrders.length} Sample Orders.`);

    // Step 9: Create Reviews for the delivered orders
    console.log('⭐ Creating sample reviews...');
    await Review.create({
      user: customers[0]._id,
      restaurant: restaurants[0]._id,
      order: createdOrders[0]._id,
      restaurantRating: 5,
      restaurantComment: 'Incredible authentic Gujarati thali! The khaman and shrikhand were phenomenal.',
      deliveryRating: 5,
      deliveryComment: 'Delivered piping hot on time!',
      isVerified: true,
    });
    await Review.create({
      user: customers[1]._id,
      restaurant: restaurants[1]._id,
      order: createdOrders[1]._id,
      restaurantRating: 5,
      restaurantComment: 'Best dum biryani in Bopal! Perfectly spiced with generous chicken pieces.',
      deliveryRating: 4,
      deliveryComment: 'Good delivery partner, very polite.',
      isVerified: true,
    });
    await Review.create({
      user: customers[4]._id,
      restaurant: restaurants[9]._id,
      order: createdOrders[9]._id,
      restaurantRating: 4,
      restaurantComment: 'Super cheesy pizza with crispy crust. Loved the Blue Curacao mocktail too.',
      deliveryRating: 5,
      deliveryComment: 'Very fast delivery!',
      isVerified: true,
    });
    console.log('✅ Created sample reviews.');

    // Step 10: Create 5 Food Donations
    console.log('🍲 Creating 5 Food Donations...');
    const donationsData = [
      {
        donor: owners[0]._id, // Restaurant owner donating extra thali portions
        foodName: 'Fresh Gujarati Dal, Rice and Phulka Roti',
        description: 'Freshly prepared surplus vegetarian meal packets from lunch catering. Packed hygienically.',
        quantity: 25,
        unit: 'packets',
        foodType: 'veg',
        pickupAddress: {
          line1: 'Spice Garden, University Plaza',
          area: 'Navrangpura',
          city: 'Ahmedabad',
          pincode: '380009',
        },
        availableFrom: new Date(Date.now() - 1 * 60 * 60 * 1000),
        availableTill: new Date(Date.now() + 6 * 60 * 60 * 1000),
        contactName: 'Rajesh Patel',
        contactPhone: '9825011111',
        status: 'available',
      },
      {
        donor: customers[0]._id, // Generous customer
        foodName: 'Nutritious Khichdi and Kadhi Bowls',
        description: 'Steaming hot moong dal khichdi prepared for charity event. Rich in protein and fresh.',
        quantity: 30,
        unit: 'plates',
        foodType: 'veg',
        pickupAddress: {
          line1: 'Near Navrangpura Bus Stand',
          area: 'Navrangpura',
          city: 'Ahmedabad',
          pincode: '380009',
        },
        availableFrom: new Date(Date.now() - 30 * 60 * 1000),
        availableTill: new Date(Date.now() + 5 * 60 * 60 * 1000),
        contactName: 'Priya Desai',
        contactPhone: '9898011111',
        status: 'available',
      },
      {
        donor: owners[1]._id,
        foodName: 'Veg Biryani and Raita Handi',
        description: 'Large handi of flavorful veg dum biryani, fresh and untouched from evening banquet.',
        quantity: 15,
        unit: 'kg',
        foodType: 'veg',
        pickupAddress: {
          line1: 'Biryani House, South Bopal',
          area: 'Bopal',
          city: 'Ahmedabad',
          pincode: '380058',
        },
        availableFrom: new Date(Date.now() - 2 * 60 * 60 * 1000),
        availableTill: new Date(Date.now() + 4 * 60 * 60 * 1000),
        contactName: 'Vikram Mehta',
        contactPhone: '9825022222',
        status: 'claimed',
        claimedBy: customers[3]._id,
        claimedAt: new Date(Date.now() - 30 * 60 * 1000),
      },
      {
        donor: owners[2]._id,
        foodName: 'Paneer Sabzi, Pulao and Roti Meal Boxes',
        description: 'Nutritious full meal boxes with Shahi Paneer, Jeera Rice, and Rotis.',
        quantity: 40,
        unit: 'plates',
        foodType: 'veg',
        pickupAddress: {
          line1: 'Pizza Paradise Back Kitchen, Satellite Road',
          area: 'Satellite',
          city: 'Ahmedabad',
          pincode: '380015',
        },
        availableFrom: new Date(Date.now() - 24 * 60 * 60 * 1000),
        availableTill: new Date(Date.now() - 18 * 60 * 60 * 1000),
        contactName: 'Anjali Sharma',
        contactPhone: '9825033333',
        status: 'completed',
        claimedBy: customers[2]._id,
        claimedAt: new Date(Date.now() - 22 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 19 * 60 * 60 * 1000),
        rewardIssued: true,
      },
      {
        donor: customers[1]._id,
        foodName: 'Mixed Vegetable Pulao and Sweet Halwa',
        description: 'Surplus food from family celebration. Kept under refrigeration and high hygiene.',
        quantity: 18,
        unit: 'packets',
        foodType: 'veg',
        pickupAddress: {
          line1: '14, Pushpak Society',
          area: 'Maninagar',
          city: 'Ahmedabad',
          pincode: '380008',
        },
        availableFrom: new Date(Date.now() + 1 * 60 * 60 * 1000),
        availableTill: new Date(Date.now() + 8 * 60 * 60 * 1000),
        contactName: 'Rahul Verma',
        contactPhone: '9898022222',
        status: 'pending',
      },
    ];

    const createdDonations = await Promise.all(donationsData.map((d) => Donation.create(d)));
    console.log(`✅ Created ${createdDonations.length} Food Donations (2 available, 1 claimed, 1 completed, 1 pending).`);

    // Create Donation Claim record for the claimed one
    await DonationClaim.create({
      donation: createdDonations[2]._id,
      claimant: customers[3]._id,
      status: 'confirmed',
      confirmedAt: createdDonations[2].claimedAt,
      message: 'NGO volunteer picking up for distribution near Bopal community center',
    });

    // Create Donation Claim and RewardTransaction for completed donation
    await DonationClaim.create({
      donation: createdDonations[3]._id,
      claimant: customers[2]._id,
      status: 'completed',
      confirmedAt: createdDonations[3].claimedAt,
      completedAt: createdDonations[3].completedAt,
      message: 'Distributed to evening shelter home',
    });

    await RewardTransaction.create({
      user: owners[2]._id,
      type: 'earn',
      points: 50,
      reason: `Reward for completed food donation: ${createdDonations[3].foodName}`,
      donation: createdDonations[3]._id,
    });

    // Update donor reward points
    await User.findByIdAndUpdate(owners[2]._id, { $inc: { rewardPoints: 50 } });

    // Step 11: Add Default Delivery Addresses for Customers
    console.log('📍 Adding delivery addresses for customers...');
    await Address.create({
      user: customers[0]._id,
      label: 'Home',
      line1: 'Flat 402, Shivalik Residency',
      area: 'Navrangpura',
      city: 'Ahmedabad',
      pincode: '380009',
      isDefault: true,
    });
    await Address.create({
      user: customers[1]._id,
      label: 'Home',
      line1: 'B-12, Gala Arya',
      area: 'Bopal',
      city: 'Ahmedabad',
      pincode: '380058',
      isDefault: true,
    });
    await Address.create({
      user: customers[2]._id,
      label: 'Work',
      line1: '301, Sun Divine Heights',
      area: 'Satellite',
      city: 'Ahmedabad',
      pincode: '380015',
      isDefault: true,
    });

    console.log('\n✅ Seed data inserted successfully!');
    console.log('\n📋 Admin Login:');
    console.log('   Email: admin@biterush.com');
    console.log('   Password: Admin@123');
    console.log('\n🍕 Server is ready. Run: npm run dev');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  }
};

seedDB();
