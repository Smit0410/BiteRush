/**
 * BiteRush demo seeder.
 *
 * Creates 15 approved & active demo restaurants in Ahmedabad, one demo owner
 * account per restaurant (password Demo@123, hashed by the User model), and
 * 10 dishes per restaurant. Every restaurant and dish is stored in MongoDB and
 * served through the normal APIs - nothing is hardcoded in React.
 *
 * Safe to re-run: owners/restaurants are matched by email and dishes by name,
 * so re-seeding refreshes the data instead of duplicating it.
 *
 * Usage: npm run seed:demo
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const Dish = require('../models/Dish');

const DEMO_PASSWORD = 'Demo@123';
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'demo');
const LOGO_DIR = path.join(UPLOAD_DIR, 'logos');
const MANIFEST_PATH = path.join(__dirname, 'demo-images.json');
const CREDENTIALS_PATH = path.join(__dirname, '..', '..', 'DEMO_CREDENTIALS.md');

// dish tuple: [name, description, price, discountedPrice, category, isVeg, prepMins, isPopular, imageTag]
const RESTAURANTS = [
  {
    name: 'Ahmedabad Pizza House',
    ownerName: 'Kunal Trivedi',
    email: 'owner.ahmedabadpizza@biterush.com',
    phone: '9825012341',
    cuisines: ['Pizza', 'Italian', 'Fast Food'],
    line1: 'Shop 4, Sahjanand Complex, University Road',
    area: 'Navrangpura',
    pincode: '380009',
    description:
      'Wood-fired pizzas with hand-stretched dough, generous Amul cheese and house-made tomato sauce. A Navrangpura student favourite since 2014.',
    open: '11:00',
    close: '23:30',
    minOrder: 149,
    deliveryFee: 25,
    deliveryTime: '25-35 mins',
    rating: 4.5,
    reviews: 312,
    tags: ['Wood Fired', 'Cheesy', 'Student Favourite'],
    dishes: [
      ['Margherita Classica', 'San Marzano style tomato sauce, mozzarella and fresh basil on a thin crust', 249, 199, 'Pizza', true, 18, true, 'pizza'],
      ['Paneer Tikka Pizza', 'Tandoori paneer, capsicum, onion and a swirl of makhani sauce', 329, 289, 'Pizza', true, 20, true, 'pizza'],
      ['Farmhouse Veggie Pizza', 'Loaded with capsicum, corn, olives, tomato and mushroom', 299, null, 'Pizza', true, 20, false, 'pizza'],
      ['Peri Peri Chicken Pizza', 'Spicy peri peri chicken chunks with jalapeno and red onion', 399, 349, 'Pizza', false, 22, false, 'pizza'],
      ['Cheese Garlic Bread', 'Freshly baked garlic butter bread topped with mozzarella', 149, null, 'Pizza', true, 12, false, 'pizza'],
      ['Stuffed Garlic Breadsticks', 'Pull-apart breadsticks stuffed with cheese and herbs', 189, null, 'Pizza', true, 14, false, 'pizza'],
      ['Creamy Alfredo Pasta', 'Penne tossed in white sauce with herbs and parmesan', 259, null, 'Pizza', true, 18, false, 'pasta'],
      ['Veggie Calzone', 'Folded pizza pocket with spiced veggies and molten cheese', 239, null, 'Pizza', true, 20, false, 'pasta'],
      ['Choco Lava Cake', 'Warm chocolate cake with a gooey molten centre', 99, null, 'Desserts', true, 10, false, 'dessert'],
      ['Cold Coffee with Ice Cream', 'Thick cold coffee blended with vanilla ice cream', 129, null, 'Beverages', true, 8, false, 'beverage'],
    ],
  },
  {
    name: 'Urban Burger Kitchen',
    ownerName: 'Aditya Chauhan',
    email: 'owner.urbanburger@biterush.com',
    phone: '9825012342',
    cuisines: ['Burger', 'Fast Food', 'American'],
    line1: '12, Shivam Arcade, Ramdev Nagar Cross Road',
    area: 'Satellite',
    pincode: '380015',
    description:
      'Smash-style burgers, loaded fries and thick shakes. Everything is grilled to order and served in toasted brioche buns.',
    open: '12:00',
    close: '01:00',
    minOrder: 129,
    deliveryFee: 20,
    deliveryTime: '20-30 mins',
    rating: 4.4,
    reviews: 268,
    tags: ['Smash Burger', 'Late Night', 'Loaded Fries'],
    dishes: [
      ['Aloo Tikki Crunch Burger', 'Crispy spiced potato patty, mint mayo, lettuce and tomato', 119, 99, 'Burger', true, 12, true, 'burger'],
      ['Double Cheese Paneer Burger', 'Golden paneer patty stuffed with molten cheese and chipotle sauce', 189, 169, 'Burger', true, 15, true, 'burger'],
      ['Crispy Chicken Zinger Burger', 'Buttermilk fried chicken fillet with garlic herb mayo', 219, 199, 'Burger', false, 15, false, 'burger'],
      ['Smoky BBQ Chicken Burger', 'Grilled chicken patty, bbq glaze, caramelised onion and cheddar', 249, null, 'Burger', false, 16, false, 'burger'],
      ['Peri Peri Masala Fries', 'Skin-on fries tossed in fiery peri peri seasoning', 109, null, 'Burger', true, 8, false, 'streetfood'],
      ['Loaded Cheese Fries', 'Fries smothered in cheese sauce, jalapeno and herbs', 159, null, 'Burger', true, 10, false, 'streetfood'],
      ['Veggie Cheese Nuggets (6)', 'Crunchy nuggets with a gooey cheese centre', 139, null, 'Burger', true, 10, false, 'burger'],
      ['Chicken Popcorn Bucket', 'Bite-sized crispy chicken tossed in house seasoning', 229, null, 'Burger', false, 14, false, 'burger'],
      ['Classic Chocolate Thick Shake', 'Dense chocolate shake topped with whipped cream', 149, null, 'Beverages', true, 7, false, 'beverage'],
      ['Salted Caramel Shake', 'Caramel milkshake with a pinch of Himalayan salt', 159, null, 'Beverages', true, 7, false, 'beverage'],
    ],
  },
  {
    name: 'Royal Punjabi Dhaba',
    ownerName: 'Harpreet Singh',
    email: 'owner.royalpunjabi@biterush.com',
    phone: '9825012343',
    cuisines: ['Punjabi', 'North Indian'],
    line1: 'Shreeji Complex, Kankaria Road',
    area: 'Maninagar',
    pincode: '380008',
    description:
      'Highway-style dhaba food right in Maninagar. Slow-cooked gravies, tandoori rotis and lassi served in traditional kulhads.',
    open: '11:30',
    close: '23:00',
    minOrder: 199,
    deliveryFee: 30,
    deliveryTime: '30-45 mins',
    rating: 4.6,
    reviews: 421,
    tags: ['Dhaba Style', 'Tandoor', 'Kulhad Lassi'],
    dishes: [
      ['Butter Chicken', 'Tandoori chicken simmered in rich tomato and cashew gravy with butter', 349, 319, 'Punjabi', false, 25, true, 'punjabi'],
      ['Dal Makhani', 'Black lentils slow cooked overnight with butter and cream', 249, null, 'Punjabi', true, 22, true, 'punjabi'],
      ['Paneer Butter Masala', 'Cottage cheese cubes in creamy makhani gravy', 289, 259, 'Punjabi', true, 20, false, 'punjabi'],
      ['Kadai Paneer', 'Paneer tossed with capsicum, onion and freshly pounded kadai masala', 279, null, 'Punjabi', true, 20, false, 'punjabi'],
      ['Chicken Tikka Masala', 'Charcoal grilled chicken tikka in a spiced onion tomato gravy', 339, null, 'Punjabi', false, 24, false, 'punjabi'],
      ['Sarson Ka Saag with Makki Roti', 'Punjabi winter classic with white butter and jaggery', 229, null, 'Punjabi', true, 20, false, 'punjabi'],
      ['Amritsari Kulcha with Chole', 'Stuffed crisp kulcha served with spicy chickpea curry', 219, null, 'Punjabi', true, 18, false, 'streetfood'],
      ['Jeera Rice', 'Basmati rice tempered with cumin and ghee', 149, null, 'North Indian', true, 12, false, 'biryani'],
      ['Tandoori Roti (2 pcs)', 'Whole wheat rotis baked in the clay tandoor', 59, null, 'North Indian', true, 8, false, 'punjabi'],
      ['Sweet Lassi', 'Thick curd lassi served chilled in a kulhad', 89, null, 'Beverages', true, 6, false, 'beverage'],
    ],
  },
  {
    name: 'The South Indian Kitchen',
    ownerName: 'Lakshmi Iyer',
    email: 'owner.southindiankitchen@biterush.com',
    phone: '9825012344',
    cuisines: ['South Indian', 'Breakfast'],
    line1: '3, Lake View Complex, Vastrapur Lake Road',
    area: 'Vastrapur',
    pincode: '380015',
    description:
      'Crisp dosas, fluffy idlis and coconut chutney ground fresh every morning. Batter fermented for 12 hours for that perfect texture.',
    open: '08:00',
    close: '22:30',
    minOrder: 99,
    deliveryFee: 20,
    deliveryTime: '20-30 mins',
    rating: 4.7,
    reviews: 508,
    tags: ['Fresh Batter', 'Pure Veg', 'Filter Coffee'],
    dishes: [
      ['Mysore Masala Dosa', 'Crispy dosa smeared with red garlic chutney and potato masala', 149, 129, 'South Indian', true, 15, true, 'southindian'],
      ['Cheese Chilli Dosa', 'Dosa stuffed with mozzarella, green chilli and spring onion', 179, null, 'South Indian', true, 16, false, 'southindian'],
      ['Ghee Podi Idli (4 pcs)', 'Soft idlis tossed in gunpowder and desi ghee', 119, null, 'South Indian', true, 10, true, 'southindian'],
      ['Medu Vada Sambar (2 pcs)', 'Crisp lentil doughnuts with drumstick sambar and chutney', 99, null, 'South Indian', true, 10, false, 'southindian'],
      ['Rava Masala Dosa', 'Semolina dosa with a crisp lace texture and potato filling', 159, null, 'South Indian', true, 15, false, 'southindian'],
      ['Onion Uttapam', 'Thick savoury pancake topped with onion and green chilli', 139, null, 'South Indian', true, 15, false, 'southindian'],
      ['Mini Idli Sambar Bowl', 'Button idlis soaked in piping hot sambar', 129, null, 'South Indian', true, 10, false, 'southindian'],
      ['Traditional Filter Coffee', 'Frothy chicory blend served in a steel tumbler', 49, null, 'Beverages', true, 5, false, 'beverage'],
      ['Curd Rice with Pickle', 'Comforting curd rice tempered with curry leaves and mustard', 119, null, 'South Indian', true, 10, false, 'southindian'],
      ['Rava Kesari', 'Semolina sweet with ghee, cashew and saffron', 99, null, 'Desserts', true, 10, false, 'dessert'],
    ],
  },
  {
    name: 'Gujarati Thali House',
    ownerName: 'Bhavna Patel',
    email: 'owner.gujaratithali@biterush.com',
    phone: '9825012345',
    cuisines: ['Gujarati Thali', 'Gujarati'],
    line1: '1st Floor, Shivalik Business Hub, CG Road',
    area: 'CG Road',
    pincode: '380006',
    description:
      'Unlimited authentic Gujarati thalis with seasonal shaak, farsan, dal, rice, rotli and a sweet dish. Pure vegetarian kitchen with no onion or garlic options.',
    open: '11:00',
    close: '22:30',
    minOrder: 199,
    deliveryFee: 25,
    deliveryTime: '30-40 mins',
    rating: 4.6,
    reviews: 389,
    tags: ['Unlimited Thali', 'Pure Veg', 'Jain Available'],
    dishes: [
      ['Special Gujarati Thali', '4 rotli, 2 shaak, dal, rice, kadhi, 2 farsan, sweet, chaas', 279, 249, 'Gujarati Thali', true, 20, true, 'gujarati'],
      ['Kathiyawadi Thali', 'Ringan no olo, sev tameta, lasaniya bataka, bajra rotlo and chhaas', 299, null, 'Gujarati Thali', true, 22, true, 'gujarati'],
      ['Sev Tameta Nu Shaak', 'Sweet tangy tomato curry topped with nylon sev', 169, null, 'Gujarati Thali', true, 15, false, 'gujarati'],
      ['Dal Dhokli Bowl', 'Wheat dumplings simmered in sweet and spicy dal', 159, null, 'Gujarati Thali', true, 18, false, 'gujarati'],
      ['Undhiyu with Puri', 'Winter special mixed vegetable medley with muthiya', 219, null, 'Gujarati Thali', true, 22, false, 'gujarati'],
      ['Ringan No Olo with Bajra Rotlo', 'Smoky roasted eggplant mash with jaggery and white butter', 189, null, 'Gujarati Thali', true, 20, false, 'gujarati'],
      ['Khaman Dhokla', 'Steamed gram flour cake with mustard tempering and sev', 89, null, 'Street Food', true, 10, false, 'streetfood'],
      ['Fafda Jalebi Combo', 'Crisp fafda with papaya sambharo and warm jalebi', 129, null, 'Street Food', true, 10, false, 'streetfood'],
      ['Kesar Shrikhand', 'Saffron cardamom hung curd dessert', 99, null, 'Desserts', true, 8, false, 'dessert'],
      ['Masala Chaas', 'Chilled spiced buttermilk with roasted cumin and mint', 49, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Spice Route Restaurant',
    ownerName: 'Mehul Desai',
    email: 'owner.spiceroute@biterush.com',
    phone: '9825012346',
    cuisines: ['North Indian', 'Mughlai', 'Chinese'],
    line1: 'Ground Floor, Iscon Emporio, Judges Bungalow Road',
    area: 'Bodakdev',
    pincode: '380054',
    description:
      'A multicuisine family restaurant blending Mughlai richness with Indo-Chinese favourites. Live tandoor and a well-stocked dessert counter.',
    open: '11:30',
    close: '23:30',
    minOrder: 249,
    deliveryFee: 35,
    deliveryTime: '35-45 mins',
    rating: 4.4,
    reviews: 246,
    tags: ['Family Dining', 'Live Tandoor', 'Multicuisine'],
    dishes: [
      ['Paneer Lababdar', 'Cottage cheese in a creamy tomato gravy with grated paneer', 309, 279, 'North Indian', true, 20, true, 'punjabi'],
      ['Murgh Handi Lazeez', 'Chicken cooked in a sealed handi with cashew and cream', 389, null, 'North Indian', false, 25, true, 'punjabi'],
      ['Mutton Rogan Josh', 'Kashmiri style slow-cooked mutton curry with aromatic spices', 449, null, 'North Indian', false, 30, false, 'punjabi'],
      ['Veg Hakka Noodles', 'Wok tossed noodles with julienned vegetables', 199, null, 'Chinese', true, 16, false, 'chinese'],
      ['Chilli Paneer Dry', 'Crisp paneer tossed in spicy soy chilli sauce', 249, null, 'Chinese', true, 16, false, 'chinese'],
      ['Chicken Dum Biryani', 'Fragrant basmati layered with marinated chicken and mint', 329, null, 'Biryani', false, 28, true, 'biryani'],
      ['Butter Naan (2 pcs)', 'Soft tandoori naan brushed with butter', 79, null, 'North Indian', true, 8, false, 'punjabi'],
      ['Veg Pulao', 'Mildly spiced rice with garden vegetables', 189, null, 'North Indian', true, 15, false, 'biryani'],
      ['Gulab Jamun (2 pcs)', 'Warm milk dumplings soaked in rose syrup', 79, null, 'Desserts', true, 6, false, 'dessert'],
      ['Sweet Lime Soda', 'Fresh lime soda with a hint of black salt', 79, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Chinese Wok Express',
    ownerName: 'Jenny Lin',
    email: 'owner.chinesewok@biterush.com',
    phone: '9825012347',
    cuisines: ['Chinese', 'Asian'],
    line1: '27, Dev Arcade, Prahladnagar Garden Road',
    area: 'Prahladnagar',
    pincode: '380015',
    description:
      'Fast wok-tossed Indo-Chinese food with house-made schezwan sauce. Noodles and fried rice ready in minutes.',
    open: '12:00',
    close: '23:00',
    minOrder: 149,
    deliveryFee: 25,
    deliveryTime: '25-35 mins',
    rating: 4.3,
    reviews: 214,
    tags: ['Wok Tossed', 'Schezwan', 'Quick Bites'],
    dishes: [
      ['Veg Hakka Noodles', 'Classic street-style noodles with crunchy vegetables', 189, 169, 'Chinese', true, 16, true, 'chinese'],
      ['Schezwan Fried Rice', 'Rice wok fried with fiery house schezwan paste', 199, null, 'Chinese', true, 16, true, 'chinese'],
      ['Chilli Chicken Gravy', 'Batter fried chicken in ginger chilli soy gravy', 279, 249, 'Chinese', false, 20, false, 'chinese'],
      ['Veg Manchurian Dry', 'Crisp vegetable balls in a sticky manchurian sauce', 219, null, 'Chinese', true, 18, false, 'chinese'],
      ['Steamed Chicken Momos (6)', 'Minced chicken dumplings with fiery red chutney', 169, null, 'Chinese', false, 15, false, 'momo'],
      ['Paneer Chilli Dry', 'Paneer cubes tossed with onion, capsicum and chilli', 239, null, 'Chinese', true, 16, false, 'chinese'],
      ['Wok Tossed Vegetables', 'Seasonal vegetables in garlic butter soy glaze', 189, null, 'Chinese', true, 14, false, 'chinese'],
      ['Chicken Lollipop (4)', 'Frenched chicken wings fried and tossed in schezwan', 249, null, 'Chinese', false, 18, false, 'chinese'],
      ['Veg Spring Rolls (2)', 'Crisp rolls stuffed with cabbage and noodles', 149, null, 'Chinese', true, 14, false, 'streetfood'],
      ['Iced Lemon Tea', 'Chilled lemon tea with mint', 89, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'The Biryani Junction',
    ownerName: 'Imran Sheikh',
    email: 'owner.biryanijunction@biterush.com',
    phone: '9825012348',
    cuisines: ['Biryani', 'Mughlai'],
    line1: 'B-14, South Bopal Cross Road',
    area: 'Bopal',
    pincode: '380058',
    description:
      'Dum biryani cooked in sealed handis with long grain basmati, saffron and fried onions. Served with salan and raita.',
    open: '11:30',
    close: '23:30',
    minOrder: 199,
    deliveryFee: 30,
    deliveryTime: '30-45 mins',
    rating: 4.7,
    reviews: 462,
    tags: ['Dum Biryani', 'Handi', 'Slow Cooked'],
    dishes: [
      ['Hyderabadi Chicken Dum Biryani', 'Marinated chicken slow cooked with saffron basmati and mint', 329, 299, 'Biryani', false, 25, true, 'biryani'],
      ['Mutton Handi Biryani', 'Tender mutton layered with caramelised onions and kewra', 449, null, 'Biryani', false, 30, true, 'biryani'],
      ['Veg Dum Biryani', 'Garden vegetables and paneer in fragrant biryani masala', 249, 219, 'Biryani', true, 22, false, 'biryani'],
      ['Paneer Tikka Biryani', 'Charcoal grilled paneer in spiced saffron rice', 289, null, 'Biryani', true, 22, false, 'biryani'],
      ['Egg Dum Biryani', 'Boiled eggs simmered in biryani gravy and layered rice', 259, null, 'Biryani', false, 20, false, 'biryani'],
      ['Chicken 65', 'Spicy deep fried chicken with curry leaf and yoghurt', 269, null, 'Biryani', false, 18, false, 'punjabi'],
      ['Mirchi Ka Salan', 'Peanut and sesame chilli curry served with biryani', 99, null, 'Biryani', true, 15, false, 'punjabi'],
      ['Onion Raita', 'Chilled curd with onion, cucumber and roasted cumin', 69, null, 'Biryani', true, 5, false, 'salad'],
      ['Double Ka Meetha', 'Hyderabadi bread pudding with milk and dry fruits', 119, null, 'Desserts', true, 10, false, 'dessert'],
      ['Rose Sherbet', 'Chilled rose cooler with basil seeds', 79, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Healthy Bowl Cafe',
    ownerName: 'Riya Kapoor',
    email: 'owner.healthybowl@biterush.com',
    phone: '9825012349',
    cuisines: ['Healthy', 'Salads', 'Beverages'],
    line1: '208, Titanium Square, Thaltej Cross Road',
    area: 'Thaltej',
    pincode: '380059',
    description:
      'Macro-balanced bowls, cold pressed juices and salads built for Ahmedabad workdays. No refined sugar, no deep frying.',
    open: '09:00',
    close: '21:00',
    minOrder: 199,
    deliveryFee: 30,
    deliveryTime: '25-35 mins',
    rating: 4.5,
    reviews: 178,
    tags: ['High Protein', 'Cold Pressed', 'No Refined Sugar'],
    dishes: [
      ['Grilled Paneer Power Bowl', 'Brown rice, grilled paneer, chickpeas and mint yoghurt', 289, null, 'Healthy', true, 18, true, 'salad'],
      ['Quinoa Veggie Bowl', 'Quinoa with roasted vegetables, hummus and lemon dressing', 269, null, 'Healthy', true, 18, true, 'salad'],
      ['Chicken Protein Bowl', 'Herb grilled chicken with brown rice and sauteed greens', 319, null, 'Healthy', false, 20, false, 'salad'],
      ['Mediterranean Salad', 'Lettuce, olives, feta, cucumber and olive oil dressing', 249, null, 'Healthy', true, 12, false, 'salad'],
      ['Sprouts Chaat Bowl', 'Mixed sprouts with onion, tomato and tangy tamarind', 159, null, 'Healthy', true, 10, false, 'streetfood'],
      ['Peanut Butter Smoothie', 'Banana, peanut butter and milk blended thick', 169, null, 'Beverages', true, 7, false, 'beverage'],
      ['Cold Pressed Orange Juice', 'Freshly pressed oranges with no added sugar', 129, null, 'Beverages', true, 5, false, 'beverage'],
      ['Avocado Toast', 'Sourdough toast with smashed avocado and chilli flakes', 219, null, 'Healthy', true, 10, false, 'breakfast'],
      ['Oats and Fruit Bowl', 'Rolled oats, seasonal fruit, honey and nuts', 179, null, 'Healthy', true, 8, false, 'breakfast'],
      ['Green Detox Juice', 'Spinach, cucumber, apple and ginger cold pressed', 139, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Sweet Cravings',
    ownerName: 'Nisha Shah',
    email: 'owner.sweetcravings@biterush.com',
    phone: '9825012350',
    cuisines: ['Desserts', 'Bakery'],
    line1: '9, HR College Lane, Off CG Road',
    area: 'Navrangpura',
    pincode: '380009',
    description:
      'Artisan cakes, pastries and Indian fusion desserts baked fresh every morning. Order whole cakes or single slices.',
    open: '10:00',
    close: '23:30',
    minOrder: 99,
    deliveryFee: 20,
    deliveryTime: '20-30 mins',
    rating: 4.6,
    reviews: 297,
    tags: ['Fresh Bakes', 'Eggless', 'Celebration Cakes'],
    dishes: [
      ['Death by Chocolate Sundae', 'Brownie, chocolate gelato, whipped cream and hot fudge', 219, 189, 'Desserts', true, 10, true, 'dessert'],
      ['Sizzling Brownie with Ice Cream', 'Walnut brownie on a hot sizzler plate with chocolate sauce', 199, null, 'Desserts', true, 10, true, 'dessert'],
      ['Red Velvet Pastry', 'Red velvet sponge with cream cheese frosting', 129, 109, 'Desserts', true, 5, false, 'dessert'],
      ['Belgian Chocolate Truffle Cake 500g', 'Dense chocolate sponge layered with Belgian truffle', 549, null, 'Desserts', true, 15, false, 'dessert'],
      ['New York Cheesecake Slice', 'Baked cream cheese cheesecake with berry compote', 189, null, 'Desserts', true, 5, false, 'dessert'],
      ['Gulab Jamun Cheesecake', 'Fusion cheesecake with gulab jamun and rose syrup', 219, null, 'Desserts', true, 8, false, 'dessert'],
      ['Chocolate Chip Cookies (4)', 'Crunchy edge, chewy centre chocolate chip cookies', 119, null, 'Desserts', true, 5, false, 'dessert'],
      ['Vanilla Milkshake', 'Classic vanilla bean milkshake', 149, null, 'Beverages', true, 7, false, 'beverage'],
      ['Hot Chocolate', 'Rich Belgian hot chocolate with marshmallow', 139, null, 'Beverages', true, 6, false, 'beverage'],
      ['Mango Kulfi', 'Traditional slow-cooked mango kulfi', 99, null, 'Desserts', true, 5, false, 'dessert'],
    ],
  },
  {
    name: 'Sandwich Street',
    ownerName: 'Parth Modi',
    email: 'owner.sandwichstreet@biterush.com',
    phone: '9825012351',
    cuisines: ['Sandwich', 'Fast Food'],
    line1: '7, Ellisbridge Shopping Centre, Ashram Road',
    area: 'Ellisbridge',
    pincode: '380006',
    description:
      'Mumbai-style grilled sandwiches, cheese toasts and quick evening snacks. Everything grilled in Amul butter.',
    open: '09:00',
    close: '23:00',
    minOrder: 99,
    deliveryFee: 20,
    deliveryTime: '15-25 mins',
    rating: 4.2,
    reviews: 143,
    tags: ['Grilled', 'Butter Loaded', 'Quick Bites'],
    dishes: [
      ['Mumbai Grilled Veg Club Sandwich', 'Triple layer sandwich with potato, beetroot, cucumber and cheese', 149, 129, 'Sandwich', true, 12, true, 'sandwich'],
      ['Paneer Tikka Sandwich', 'Spiced paneer bhurji stuffed in grilled bread', 159, null, 'Sandwich', true, 12, true, 'sandwich'],
      ['Cheese Corn Grilled Sandwich', 'Sweet corn and mozzarella in butter grilled bread', 139, null, 'Sandwich', true, 10, false, 'sandwich'],
      ['Chicken Mayo Sandwich', 'Shredded chicken with creamy mayo and pepper', 179, null, 'Sandwich', false, 12, false, 'sandwich'],
      ['Chocolate Sandwich', 'Sweet chocolate spread sandwich grilled with butter', 119, null, 'Sandwich', true, 8, false, 'sandwich'],
      ['Cheese Garlic Toast', 'Thick bread toast with garlic butter and cheese', 109, null, 'Sandwich', true, 8, false, 'sandwich'],
      ['Masala Fries', 'Fries tossed in tangy chaat masala', 99, null, 'Sandwich', true, 8, false, 'streetfood'],
      ['Cold Coffee', 'Creamy iced coffee shake', 119, null, 'Beverages', true, 7, false, 'beverage'],
      ['Veg Cheese Maggi', 'Masala noodles with melted cheese', 129, null, 'Sandwich', true, 10, false, 'streetfood'],
      ['Fresh Lime Water', 'Sweet and salted lime cooler', 59, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Tandoori Nights',
    ownerName: 'Vikram Rathod',
    email: 'owner.tandoorinights@biterush.com',
    phone: '9825012352',
    cuisines: ['Punjabi', 'Tandoori', 'North Indian'],
    line1: 'Block C, One42, SG Highway',
    area: 'SG Highway',
    pincode: '380054',
    description:
      'Open-air tandoor kitchen serving smoky kebabs and rich curries after sunset. Chicken marinated for 12 hours.',
    open: '17:00',
    close: '01:00',
    minOrder: 249,
    deliveryFee: 35,
    deliveryTime: '35-50 mins',
    rating: 4.5,
    reviews: 231,
    tags: ['Live Tandoor', 'Kebabs', 'Late Night'],
    dishes: [
      ['Tandoori Chicken (Half)', 'Charcoal grilled chicken with hung curd marinade', 299, 269, 'Punjabi', false, 25, true, 'punjabi'],
      ['Paneer Tikka Angara', 'Smoky paneer cubes with bell peppers and mint chutney', 289, null, 'Punjabi', true, 22, true, 'punjabi'],
      ['Chicken Malai Tikka', 'Creamy cheese marinated chicken kebab', 329, null, 'Punjabi', false, 24, false, 'punjabi'],
      ['Hara Bhara Kebab', 'Spinach and green pea patties with cashew', 219, null, 'Punjabi', true, 18, false, 'punjabi'],
      ['Mutton Seekh Kebab', 'Minced mutton skewers with mint chutney', 349, null, 'Punjabi', false, 26, false, 'punjabi'],
      ['Tandoori Mushroom', 'Button mushrooms marinated in yoghurt and spices', 239, null, 'Punjabi', true, 18, false, 'punjabi'],
      ['Butter Chicken', 'Rich makhani gravy with tandoor grilled chicken', 359, null, 'Punjabi', false, 25, false, 'punjabi'],
      ['Laccha Paratha', 'Layered flaky paratha from the tandoor', 69, null, 'North Indian', true, 8, false, 'punjabi'],
      ['Veg Biryani', 'Fragrant rice with vegetables and whole spices', 249, null, 'Biryani', true, 22, false, 'biryani'],
      ['Kesar Phirni', 'Saffron rice pudding chilled in clay bowls', 109, null, 'Desserts', true, 10, false, 'dessert'],
    ],
  },
  {
    name: 'Dosa Factory',
    ownerName: 'Sundar Raman',
    email: 'owner.dosafactory@biterush.com',
    phone: '9825012353',
    cuisines: ['South Indian', 'Breakfast'],
    line1: '11, Gurukul Mall, Gurukul Road',
    area: 'Gurukul',
    pincode: '380052',
    description:
      'Over 30 dosa varieties on a single griddle. Batter ground in-house and fermented overnight, served with three chutneys.',
    open: '08:30',
    close: '22:00',
    minOrder: 99,
    deliveryFee: 20,
    deliveryTime: '20-30 mins',
    rating: 4.5,
    reviews: 326,
    tags: ['30+ Dosas', 'Three Chutneys', 'Pure Veg'],
    dishes: [
      ['Butter Paper Dosa', 'Extra thin dosa smeared with Amul butter', 129, null, 'South Indian', true, 14, true, 'southindian'],
      ['Schezwan Cheese Dosa', 'Spicy schezwan spread with a cheese pull', 189, null, 'South Indian', true, 16, true, 'southindian'],
      ['Set Dosa (3 pcs)', 'Soft fluffy dosas served with vegetable saagu', 119, null, 'South Indian', true, 14, false, 'southindian'],
      ['Idli Vada Combo', 'Two idlis and one medu vada with sambar', 109, null, 'South Indian', true, 10, false, 'southindian'],
      ['Tomato Onion Chutney Dosa', 'Dosa with house tomato onion chutney', 149, null, 'South Indian', true, 15, false, 'southindian'],
      ['Paneer Bhurji Dosa', 'Masala paneer bhurji folded inside a crisp dosa', 179, null, 'South Indian', true, 16, false, 'southindian'],
      ['Rava Upma', 'Semolina upma with cashew and curry leaves', 99, null, 'South Indian', true, 10, false, 'breakfast'],
      ['Filter Coffee', 'Strong decoction coffee with frothy milk', 49, null, 'Beverages', true, 5, false, 'beverage'],
      ['Sweet Pongal', 'Rice and moong dal sweet with ghee and jaggery', 109, null, 'Desserts', true, 12, false, 'dessert'],
      ['Spiced Buttermilk', 'Curry leaf tempered buttermilk', 49, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Momo Mania',
    ownerName: 'Sanjay Gurung',
    email: 'owner.momomania@biterush.com',
    phone: '9825012354',
    cuisines: ['Chinese', 'Tibetan', 'Street Food'],
    line1: 'Kiosk 3, Vastrapur Lake Promenade',
    area: 'Vastrapur',
    pincode: '380015',
    description:
      'Hand-pleated momos steamed to order with a fiery house chutney. Also serves quick wok noodles and soups.',
    open: '12:00',
    close: '23:00',
    minOrder: 119,
    deliveryFee: 20,
    deliveryTime: '20-30 mins',
    rating: 4.4,
    reviews: 205,
    tags: ['Hand Pleated', 'Steamed Fresh', 'Spicy Chutney'],
    dishes: [
      ['Steamed Veg Momos (8)', 'Cabbage and carrot momos with fiery red chutney', 149, null, 'Street Food', true, 12, true, 'momo'],
      ['Fried Chicken Momos (6)', 'Crisp fried chicken momos with schezwan dip', 189, null, 'Street Food', false, 14, true, 'momo'],
      ['Tandoori Paneer Momos (6)', 'Momos tossed in tandoori masala and butter', 199, null, 'Street Food', true, 15, false, 'momo'],
      ['Chilli Garlic Noodles', 'Noodles wok tossed with chilli garlic oil', 179, null, 'Chinese', true, 15, false, 'chinese'],
      ['Momo Thali', 'Steamed momos, noodles, soup and chutney', 249, null, 'Street Food', true, 18, false, 'momo'],
      ['Cheese Corn Momos (6)', 'Momos stuffed with cheese and sweet corn', 179, null, 'Street Food', true, 14, false, 'momo'],
      ['Schezwan Momos (6)', 'Momos tossed in hot schezwan sauce', 189, null, 'Street Food', false, 14, false, 'momo'],
      ['Hot and Sour Soup', 'Peppery soup with vegetables and vinegar', 119, null, 'Chinese', true, 10, false, 'chinese'],
      ['Chicken Winglets (4)', 'Crispy wings glazed in spicy sauce', 219, null, 'Street Food', false, 16, false, 'chinese'],
      ['Masala Lemonade', 'Tangy lemonade with chaat masala', 79, null, 'Beverages', true, 5, false, 'beverage'],
    ],
  },
  {
    name: 'Chai & Snacks Corner',
    ownerName: 'Jignesh Bhatt',
    email: 'owner.chaisnacks@biterush.com',
    phone: '9825012355',
    cuisines: ['Beverages', 'Street Food', 'Snacks'],
    line1: 'Near Law Garden Night Market, Netaji Road',
    area: 'Law Garden',
    pincode: '380006',
    description:
      'Cutting chai, pav bhaji and classic Ahmedabad street snacks served hot through the evening rush.',
    open: '08:00',
    close: '00:00',
    minOrder: 79,
    deliveryFee: 15,
    deliveryTime: '15-25 mins',
    rating: 4.3,
    reviews: 264,
    tags: ['Cutting Chai', 'Street Food', 'Budget Friendly'],
    dishes: [
      ['Masala Chai', 'Strong milk tea with ginger and cardamom', 30, null, 'Beverages', true, 5, true, 'beverage'],
      ['Adrak Elaichi Chai', 'Ginger cardamom tea brewed fresh', 40, null, 'Beverages', true, 5, true, 'beverage'],
      ['Cheese Grilled Sandwich', 'Butter grilled sandwich with cheese and green chutney', 129, null, 'Sandwich', true, 10, false, 'sandwich'],
      ['Vada Pav (2 pcs)', 'Mumbai style batata vada in pav with dry garlic chutney', 60, null, 'Street Food', true, 8, false, 'streetfood'],
      ['Pav Bhaji', 'Buttery mashed vegetable bhaji with toasted pav', 159, null, 'Street Food', true, 14, false, 'streetfood'],
      ['Sev Puri', 'Crisp puris topped with potato, chutneys and sev', 89, null, 'Street Food', true, 8, false, 'streetfood'],
      ['Pani Puri (6 pcs)', 'Puris with spicy tangy mint water', 70, null, 'Street Food', true, 8, false, 'streetfood'],
      ['Samosa (2 pcs)', 'Deep fried potato samosas with chutney', 50, null, 'Street Food', true, 7, false, 'streetfood'],
      ['Cold Coffee', 'Chilled coffee with a creamy top', 119, null, 'Beverages', true, 7, false, 'beverage'],
      ['Chocolate Brownie Shake', 'Brownie blended into a thick chocolate shake', 149, null, 'Beverages', true, 8, false, 'beverage'],
    ],
  },
];

// Extra dishes used to top up older sample restaurants (from seed.js) so every
// restaurant in the catalogue has a complete menu.
// shape: [name, description, price, category, isVeg, prepMins, imageTag]
const TOP_UP_MENU = {
  'North Indian': [
    ['Shahi Paneer', 'Paneer cubes in a rich cashew and tomato gravy', 299, 'North Indian', true, 20, 'punjabi'],
    ['Dal Tadka', 'Yellow lentils tempered with cumin, garlic and ghee', 199, 'North Indian', true, 16, 'punjabi'],
    ['Butter Naan (2 pcs)', 'Soft tandoori naan brushed with butter', 79, 'North Indian', true, 8, 'punjabi'],
    ['Tandoori Roti (2 pcs)', 'Whole wheat rotis baked in the tandoor', 59, 'North Indian', true, 8, 'punjabi'],
    ['Jeera Rice', 'Basmati rice tempered with cumin and ghee', 149, 'North Indian', true, 12, 'biryani'],
    ['Veg Pulao', 'Mildly spiced rice with garden vegetables', 189, 'North Indian', true, 15, 'biryani'],
    ['Gulab Jamun (2 pcs)', 'Warm milk dumplings soaked in rose syrup', 79, 'Desserts', true, 6, 'dessert'],
    ['Masala Chaas', 'Chilled spiced buttermilk with roasted cumin', 49, 'Beverages', true, 5, 'beverage'],
  ],
  'Gujarati Thali': [
    ['Gujarati Thali Special', 'Rotli, two shaak, dal, rice, farsan, sweet and chaas', 279, 'Gujarati Thali', true, 20, 'gujarati'],
    ['Sev Tameta Nu Shaak', 'Sweet tangy tomato curry topped with nylon sev', 169, 'Gujarati Thali', true, 15, 'gujarati'],
    ['Dal Dhokli Bowl', 'Wheat dumplings simmered in sweet and spicy dal', 159, 'Gujarati Thali', true, 18, 'gujarati'],
    ['Khaman Dhokla', 'Steamed gram flour cake with mustard tempering', 89, 'Street Food', true, 10, 'streetfood'],
    ['Kesar Shrikhand', 'Saffron cardamom hung curd dessert', 99, 'Desserts', true, 8, 'dessert'],
    ['Undhiyu with Puri', 'Winter mixed vegetable medley with muthiya', 219, 'Gujarati Thali', true, 22, 'gujarati'],
    ['Masala Chaas', 'Chilled spiced buttermilk with mint', 49, 'Beverages', true, 5, 'beverage'],
  ],
  Biryani: [
    ['Veg Dum Biryani', 'Vegetables and paneer layered with fragrant basmati', 249, 'Biryani', true, 22, 'biryani'],
    ['Chicken Dum Biryani', 'Marinated chicken slow cooked with saffron rice', 329, 'Biryani', false, 25, 'biryani'],
    ['Egg Biryani', 'Boiled eggs simmered in biryani gravy and rice', 259, 'Biryani', false, 20, 'biryani'],
    ['Paneer Tikka Biryani', 'Charcoal grilled paneer in spiced saffron rice', 289, 'Biryani', true, 22, 'biryani'],
    ['Onion Raita', 'Chilled curd with onion, cucumber and cumin', 69, 'Biryani', true, 5, 'salad'],
    ['Mirchi Ka Salan', 'Peanut and sesame chilli curry', 99, 'Biryani', true, 15, 'punjabi'],
    ['Double Ka Meetha', 'Bread pudding with milk and dry fruits', 119, 'Desserts', true, 10, 'dessert'],
    ['Rose Sherbet', 'Chilled rose cooler with basil seeds', 79, 'Beverages', true, 5, 'beverage'],
  ],
  Mughlai: [
    ['Mutton Korma', 'Slow cooked mutton in a nutty yogurt gravy', 429, 'Punjabi', false, 30, 'punjabi'],
    ['Chicken Korma', 'Chicken simmered in cashew and poppy seed gravy', 349, 'Punjabi', false, 26, 'punjabi'],
    ['Shami Kebab (4 pcs)', 'Minced mutton and lentil patties', 289, 'Punjabi', false, 20, 'punjabi'],
    ['Rumali Roti (2 pcs)', 'Paper thin handkerchief rotis', 59, 'North Indian', true, 8, 'punjabi'],
    ['Sheermal', 'Saffron infused sweet flatbread', 79, 'North Indian', true, 10, 'punjabi'],
    ['Kesar Phirni', 'Saffron rice pudding chilled in clay bowls', 109, 'Desserts', true, 10, 'dessert'],
  ],
  Pizza: [
    ['Margherita Pizza', 'Tomato sauce, mozzarella and fresh basil', 249, 'Pizza', true, 18, 'pizza'],
    ['Farmhouse Veggie Pizza', 'Capsicum, corn, olives, tomato and mushroom', 299, 'Pizza', true, 20, 'pizza'],
    ['Paneer Tikka Pizza', 'Tandoori paneer, onion and makhani sauce', 329, 'Pizza', true, 20, 'pizza'],
    ['Cheese Garlic Bread', 'Garlic butter bread topped with mozzarella', 149, 'Pizza', true, 12, 'pizza'],
    ['Cheesy Nachos', 'Tortilla chips with cheese sauce and salsa', 179, 'Street Food', true, 10, 'streetfood'],
    ['Creamy Alfredo Pasta', 'Penne in white sauce with herbs and parmesan', 259, 'Pizza', true, 18, 'pasta'],
    ['Choco Lava Cake', 'Warm chocolate cake with a molten centre', 99, 'Desserts', true, 10, 'dessert'],
    ['Cold Coffee', 'Thick cold coffee blended with ice cream', 129, 'Beverages', true, 8, 'beverage'],
  ],
  Italian: [
    ['Pasta Arrabbiata', 'Penne in spicy tomato and garlic sauce', 249, 'Pizza', true, 18, 'pasta'],
    ['Veg Lasagna', 'Layered pasta bake with vegetables and cheese', 299, 'Pizza', true, 22, 'pasta'],
    ['Bruschetta (4 pcs)', 'Toasted bread with tomato, basil and olive oil', 179, 'Pizza', true, 12, 'breakfast'],
    ['Garlic Bread', 'Toasted baguette with garlic butter', 149, 'Pizza', true, 10, 'pizza'],
    ['Tiramisu', 'Coffee soaked sponge with mascarpone cream', 199, 'Desserts', true, 10, 'dessert'],
    ['Iced Lemon Tea', 'Chilled lemon tea with mint', 89, 'Beverages', true, 5, 'beverage'],
  ],
  Burger: [
    ['Aloo Tikki Burger', 'Crispy potato patty with mint mayo and lettuce', 119, 'Burger', true, 12, 'burger'],
    ['Paneer Cheese Burger', 'Paneer patty stuffed with molten cheese', 179, 'Burger', true, 15, 'burger'],
    ['Chicken Zinger Burger', 'Crispy fried chicken fillet with garlic mayo', 219, 'Burger', false, 15, 'burger'],
    ['Loaded Cheese Fries', 'Fries with cheese sauce, jalapeno and herbs', 149, 'Burger', true, 10, 'streetfood'],
    ['Peri Peri Fries', 'Skin-on fries with peri peri seasoning', 109, 'Burger', true, 8, 'streetfood'],
    ['Veggie Cheese Nuggets (6)', 'Crunchy nuggets with a cheese centre', 139, 'Burger', true, 10, 'burger'],
    ['Chocolate Thick Shake', 'Dense chocolate shake with whipped cream', 149, 'Beverages', true, 7, 'beverage'],
  ],
  'Fast Food': [
    ['Veg Frankie Roll', 'Flaky paratha wrap with spiced vegetables', 129, 'Street Food', true, 14, 'roll'],
    ['Paneer Frankie Roll', 'Paratha wrap with grilled paneer and chutney', 149, 'Street Food', true, 14, 'roll'],
    ['Cheese Grilled Sandwich', 'Butter grilled sandwich with cheese and chutney', 129, 'Sandwich', true, 10, 'sandwich'],
    ['Masala Fries', 'Fries tossed in tangy chaat masala', 99, 'Street Food', true, 8, 'streetfood'],
    ['Veg Cheese Maggi', 'Masala noodles with melted cheese', 129, 'Street Food', true, 10, 'streetfood'],
    ['Cold Coffee', 'Chilled coffee with a creamy top', 119, 'Beverages', true, 7, 'beverage'],
  ],
  'South Indian': [
    ['Masala Dosa', 'Crisp dosa with spiced potato filling and chutneys', 139, 'South Indian', true, 15, 'southindian'],
    ['Mysore Masala Dosa', 'Dosa with red garlic chutney and potato masala', 149, 'South Indian', true, 15, 'southindian'],
    ['Idli Sambar (3 pcs)', 'Steamed idlis in piping hot sambar', 109, 'South Indian', true, 10, 'southindian'],
    ['Medu Vada (2 pcs)', 'Crisp lentil doughnuts with coconut chutney', 99, 'South Indian', true, 10, 'southindian'],
    ['Onion Uttapam', 'Thick savoury pancake with onion and chilli', 139, 'South Indian', true, 15, 'southindian'],
    ['Filter Coffee', 'Frothy chicory blend in a steel tumbler', 49, 'Beverages', true, 5, 'beverage'],
    ['Rava Kesari', 'Semolina sweet with ghee, cashew and saffron', 99, 'Desserts', true, 10, 'dessert'],
    ['Curd Rice', 'Curd rice tempered with curry leaves and mustard', 119, 'South Indian', true, 10, 'southindian'],
  ],
  Chinese: [
    ['Veg Hakka Noodles', 'Classic street-style noodles with vegetables', 189, 'Chinese', true, 16, 'chinese'],
    ['Schezwan Fried Rice', 'Rice wok fried with fiery schezwan paste', 199, 'Chinese', true, 16, 'chinese'],
    ['Chilli Paneer Dry', 'Crisp paneer in spicy soy chilli sauce', 249, 'Chinese', true, 16, 'chinese'],
    ['Veg Manchurian Dry', 'Vegetable balls in sticky manchurian sauce', 219, 'Chinese', true, 18, 'chinese'],
    ['Veg Spring Rolls (2)', 'Crisp rolls with cabbage and noodles', 149, 'Chinese', true, 14, 'streetfood'],
    ['Hot and Sour Soup', 'Peppery soup with vegetables and vinegar', 119, 'Chinese', true, 10, 'chinese'],
    ['Chicken Momos (6)', 'Steamed chicken dumplings with red chutney', 169, 'Street Food', false, 15, 'momo'],
    ['Iced Lemon Tea', 'Chilled lemon tea with mint', 89, 'Beverages', true, 5, 'beverage'],
  ],
  Asian: [
    ['Thai Green Curry', 'Coconut curry with vegetables and basil', 299, 'Chinese', true, 20, 'chinese'],
    ['Pad Thai Noodles', 'Rice noodles with peanuts and tamarind', 259, 'Chinese', true, 18, 'chinese'],
    ['Dim Sum (6 pcs)', 'Steamed dumplings with soy dipping sauce', 219, 'Chinese', true, 16, 'momo'],
    ['Korean Spicy Fried Rice', 'Fried rice with gochujang and vegetables', 239, 'Chinese', true, 16, 'chinese'],
    ['Vietnamese Spring Rolls', 'Rice paper rolls with herbs and dipping sauce', 199, 'Chinese', true, 14, 'streetfood'],
    ['Jasmine Green Tea', 'Fragrant hot green tea', 79, 'Beverages', true, 5, 'beverage'],
  ],
  Desserts: [
    ['Chocolate Brownie', 'Fudgy walnut brownie with chocolate sauce', 149, 'Desserts', true, 8, 'dessert'],
    ['Red Velvet Pastry', 'Red velvet sponge with cream cheese frosting', 129, 'Desserts', true, 5, 'dessert'],
    ['New York Cheesecake Slice', 'Baked cheesecake with berry compote', 189, 'Desserts', true, 5, 'dessert'],
    ['Gulab Jamun (2 pcs)', 'Milk dumplings in rose cardamom syrup', 79, 'Desserts', true, 5, 'dessert'],
    ['Mango Kulfi', 'Traditional slow-cooked mango kulfi', 99, 'Desserts', true, 5, 'dessert'],
    ['Vanilla Milkshake', 'Classic vanilla bean milkshake', 149, 'Beverages', true, 7, 'beverage'],
    ['Hot Chocolate', 'Rich Belgian hot chocolate with marshmallow', 139, 'Beverages', true, 6, 'beverage'],
  ],
  Bakery: [
    ['Butter Croissant', 'Flaky all-butter croissant', 99, 'Desserts', true, 5, 'breakfast'],
    ['Chocolate Chip Cookies (4)', 'Crisp edges with a chewy centre', 119, 'Desserts', true, 5, 'dessert'],
    ['Blueberry Muffin', 'Soft muffin loaded with blueberries', 109, 'Desserts', true, 5, 'breakfast'],
    ['Garlic Bread Loaf', 'Baked bread with garlic butter and herbs', 129, 'Sandwich', true, 8, 'pizza'],
    ['Banana Bread Slice', 'Moist banana and walnut loaf slice', 119, 'Desserts', true, 5, 'breakfast'],
    ['Cinnamon Roll', 'Soft roll with cinnamon sugar glaze', 129, 'Desserts', true, 5, 'dessert'],
  ],
  Beverages: [
    ['Masala Chai', 'Strong milk tea with ginger and cardamom', 40, 'Beverages', true, 5, 'beverage'],
    ['Cold Coffee', 'Chilled coffee with a creamy top', 119, 'Beverages', true, 7, 'beverage'],
    ['Fresh Lime Soda', 'Sweet and salted lime cooler', 79, 'Beverages', true, 5, 'beverage'],
    ['Mango Mastani Shake', 'Alphonso mango shake with ice cream and nuts', 149, 'Beverages', true, 8, 'beverage'],
    ['Masala Chaas', 'Chilled spiced buttermilk with mint', 49, 'Beverages', true, 5, 'beverage'],
    ['Iced Lemon Tea', 'Chilled lemon tea with mint', 89, 'Beverages', true, 5, 'beverage'],
    ['Hot Chocolate', 'Rich hot chocolate with marshmallow', 139, 'Beverages', true, 6, 'beverage'],
    ['Fresh Orange Juice', 'Cold pressed oranges, no added sugar', 129, 'Beverages', true, 5, 'beverage'],
  ],
  Sandwich: [
    ['Veg Club Sandwich', 'Triple layer sandwich with vegetables and cheese', 149, 'Sandwich', true, 12, 'sandwich'],
    ['Paneer Tikka Sandwich', 'Spiced paneer bhurji in grilled bread', 159, 'Sandwich', true, 12, 'sandwich'],
    ['Cheese Corn Sandwich', 'Sweet corn and mozzarella in grilled bread', 139, 'Sandwich', true, 10, 'sandwich'],
    ['Chocolate Sandwich', 'Sweet chocolate spread grilled with butter', 119, 'Sandwich', true, 8, 'sandwich'],
    ['Cheese Garlic Toast', 'Thick toast with garlic butter and cheese', 109, 'Sandwich', true, 8, 'sandwich'],
  ],
  'Street Food': [
    ['Vada Pav (2 pcs)', 'Batata vada in pav with dry garlic chutney', 60, 'Street Food', true, 8, 'streetfood'],
    ['Pav Bhaji', 'Buttery mashed vegetable bhaji with toasted pav', 159, 'Street Food', true, 14, 'streetfood'],
    ['Sev Puri', 'Crisp puris with potato, chutneys and sev', 89, 'Street Food', true, 8, 'streetfood'],
    ['Pani Puri (6 pcs)', 'Puris with spicy tangy mint water', 69, 'Street Food', true, 8, 'streetfood'],
    ['Samosa (2 pcs)', 'Deep fried potato samosas with chutney', 50, 'Street Food', true, 7, 'streetfood'],
    ['Dabeli (2 pcs)', 'Kutchi dabeli with sweet chutney and pomegranate', 70, 'Street Food', true, 8, 'streetfood'],
    ['Bhel Puri', 'Puffed rice chaat with chutneys and sev', 79, 'Street Food', true, 8, 'streetfood'],
  ],
};

// Legacy dishes were seeded without photos; map their category to a photo pool.
const IMAGE_TAG_BY_CATEGORY = {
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
};

const slugifyEmail = (email) => email.split('@')[0].replace(/[^a-z0-9]+/gi, '-').toLowerCase();

const initialsOf = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

const LOGO_COLORS = [
  ['#172554', '#FF7A35'],
  ['#7C2D12', '#FDBA74'],
  ['#14532D', '#86EFAC'],
  ['#3B0764', '#E9D5FF'],
  ['#0C4A6E', '#7DD3FC'],
  ['#881337', '#FDA4AF'],
  ['#365314', '#D9F99D'],
  ['#4C1D95', '#C4B5FD'],
];

const buildLogo = (restaurantName, index) => {
  const [from, to] = LOGO_COLORS[index % LOGO_COLORS.length];
  const initials = initialsOf(restaurantName);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}" />
      <stop offset="100%" stop-color="${to}" />
    </linearGradient>
  </defs>
  <rect width="240" height="240" rx="52" fill="url(#g)" />
  <text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="92" font-weight="800" fill="#FFFFFF">${initials}</text>
  <text x="50%" y="82%" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="600" fill="rgba(255,255,255,0.85)">BiteRush</text>
</svg>`;

  const fileName = `${slugifyEmail(restaurantName)}.svg`;
  fs.writeFileSync(path.join(LOGO_DIR, fileName), svg);
  return `/uploads/demo/logos/${fileName}`;
};

const loadImageManifest = () => {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.warn('⚠️  demo-images.json not found. Run: npm run fetch:images');
    return {};
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
};

const ensureCategories = async (names, existing) => {
  const map = { ...existing };
  let sortOrder = Object.keys(map).length + 1;

  for (const name of names) {
    if (map[name]) continue;
    const category = await Category.create({
      name,
      description: `${name} dishes on BiteRush`,
      sortOrder: sortOrder++,
      isActive: true,
    });
    map[name] = category._id;
    console.log(`   + category "${name}"`);
  }
  return map;
};

async function seedDemo() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/biterush';
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB');

  fs.mkdirSync(LOGO_DIR, { recursive: true });
  const images = loadImageManifest();
  const usedImages = [];
  const allImages = Object.values(images).flat().filter(Boolean);
  const usedCovers = new Set();
  let menuImages = new Set();

  const firstUnused = (pool, seen) => pool.find((file) => file && !seen.has(file));

  // Every dish in a menu gets its own photo: no picture repeats inside the same
  // restaurant, and the photo comes from the dish's cuisine pool whenever that
  // pool still has an unused image.
  const pickMenuImage = (tag) => {
    const tagged = (images[tag] || []).filter(Boolean);
    const file = firstUnused(tagged, menuImages) || firstUnused(allImages, menuImages);
    if (file) {
      menuImages.add(file);
      usedImages.push(file);
      return file;
    }
    const fallback = allImages[usedImages.length % allImages.length] || '';
    if (fallback) usedImages.push(fallback);
    return fallback;
  };

  // Cover photos stay unique across the catalogue and never reuse a photo that
  // already appears inside the same restaurant's menu.
  const pickCoverImage = (tag, avoid = new Set()) => {
    const tagged = (images[tag] || []).filter(Boolean);
    const usable = (pool) => pool.find((file) => file && !usedCovers.has(file) && !avoid.has(file));
    const file = usable(tagged) || usable(allImages) || tagged[0] || allImages[0] || '';
    if (file) {
      usedCovers.add(file);
      usedImages.push(file);
    }
    return file;
  };

  const categories = await Category.find();
  const categoryMap = {};
  categories.forEach((category) => {
    categoryMap[category.name] = category._id;
  });

  const neededCategories = [
    ...new Set(RESTAURANTS.flatMap((r) => r.dishes.map((dish) => dish[4]))),
  ];
  const resolvedCategories = await ensureCategories(neededCategories, categoryMap);

  const credentials = [];
  let dishCount = 0;

  for (let i = 0; i < RESTAURANTS.length; i += 1) {
    const data = RESTAURANTS[i];
    menuImages = new Set();

    // ---- Owner account (hashed password via User pre-save hook) ----
    let owner = await User.findOne({ email: data.email }).select('+password');
    if (!owner) {
      owner = await User.create({
        name: data.ownerName,
        email: data.email,
        password: DEMO_PASSWORD,
        phone: data.phone,
        role: 'restaurant_owner',
      });
    } else {
      owner.name = data.ownerName;
      owner.phone = data.phone;
      owner.role = 'restaurant_owner';
      owner.password = DEMO_PASSWORD; // re-hashed by the pre-save hook
      await owner.save();
    }

    // ---- Restaurant ----
    let restaurant = await Restaurant.findOne({ owner: owner._id });
    const logo = buildLogo(data.name, i);

    const restaurantFields = {
      name: data.name,
      description: data.description,
      cuisineType: data.cuisines,
      address: {
        line1: data.line1,
        line2: '',
        area: data.area,
        city: 'Ahmedabad',
        pincode: data.pincode,
      },
      phone: data.phone,
      email: data.email,
      logo,
      coverImage: pickCoverImage(data.dishes[0][8]),
      isApproved: true,
      isActive: true,
      rejectionReason: '',
      avgRating: data.rating,
      totalReviews: data.reviews,
      minOrder: data.minOrder,
      deliveryFee: data.deliveryFee,
      deliveryTime: data.deliveryTime,
      openingHours: {
        open: data.open,
        close: data.close,
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      tags: data.tags,
    };

    if (!restaurant) {
      restaurant = await Restaurant.create({ ...restaurantFields, owner: owner._id });
    } else {
      Object.assign(restaurant, restaurantFields);
      await restaurant.save();
    }

    // ---- Dishes (idempotent by name) ----
    for (const [name, description, price, discounted, categoryName, isVeg, prep, popular, tag] of data.dishes) {
      const dishFields = {
        name,
        description,
        price,
        discountedPrice: discounted || null,
        category: resolvedCategories[categoryName] || null,
        image: pickMenuImage(tag),
        isVeg,
        isAvailable: true,
        isPopular: popular,
        preparationTime: prep,
        spiceLevel: isVeg ? 'medium' : 'spicy',
      };

      await Dish.findOneAndUpdate(
        { restaurant: restaurant._id, name },
        { $set: dishFields, $setOnInsert: { restaurant: restaurant._id } },
        { upsert: true, new: true, runValidators: true }
      );
      dishCount += 1;
    }

    // If the banner ended up reusing one of this menu's dish photos, swap it.
    if (menuImages.has(restaurant.coverImage)) {
      const altCover = pickCoverImage(data.dishes[0][8], menuImages);
      if (altCover) {
        restaurant.coverImage = altCover;
        await restaurant.save();
      }
    }

    credentials.push({
      restaurant: data.name,
      owner: data.ownerName,
      email: data.email,
      password: DEMO_PASSWORD,
      restaurantId: restaurant._id.toString(),
      dishes: data.dishes.length,
      area: data.area,
    });

    console.log(`🏪 ${data.name} — ${data.dishes.length} dishes — owner ${data.email}`);
  }

  // Remove dishes that are no longer in the demo definition for demo restaurants
  for (const entry of credentials) {
    const names = RESTAURANTS.find((r) => r.name === entry.restaurant).dishes.map((d) => d[0]);
    await Dish.deleteMany({ restaurant: entry.restaurantId, name: { $nin: names } });
  }

  // ---- Normalise ownership so every restaurant has exactly one owner ----
  // The original sample seeder gave some owners two restaurants, which left the
  // second one unmanageable in the owner panel (it resolves a single restaurant).
  const duplicateOwners = await Restaurant.aggregate([
    { $group: { _id: '$owner', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  const reassigned = [];
  let legacyIndex = 1;
  for (const group of duplicateOwners) {
    const owned = await Restaurant.find({ owner: group._id }).sort({ createdAt: 1 });
    for (const extra of owned.slice(1)) {
      const email = `owner.legacy${String(legacyIndex).padStart(2, '0')}@biterush.com`;
      let legacyOwner = await User.findOne({ email }).select('+password');
      if (!legacyOwner) {
        legacyOwner = await User.create({
          name: `${extra.name} Manager`,
          email,
          password: DEMO_PASSWORD,
          role: 'restaurant_owner',
        });
      } else {
        legacyOwner.password = DEMO_PASSWORD;
        await legacyOwner.save();
      }

      extra.owner = legacyOwner._id;
      await extra.save();
      reassigned.push({
        restaurant: extra.name,
        owner: legacyOwner.name,
        email,
        restaurantId: extra._id.toString(),
      });
      legacyIndex += 1;
    }
  }

  if (reassigned.length) {
    console.log(`🔁 Reassigned ${reassigned.length} restaurant(s) so every owner has one kitchen`);
  }

  // ---- Top up the older sample restaurants so every menu is complete ----
  const demoIds = credentials.map((c) => new mongoose.Types.ObjectId(c.restaurantId));
  const topUpCategories = await ensureCategories(
    [...new Set(Object.values(TOP_UP_MENU).flat().map((dish) => dish[3]))],
    resolvedCategories
  );

  const legacyRestaurants = await Restaurant.find({
    _id: { $nin: demoIds },
    isApproved: true,
  }).sort({ createdAt: 1 });

  const toppedUp = [];

  for (const restaurant of legacyRestaurants) {
    menuImages = new Set();
    const existing = await Dish.find({ restaurant: restaurant._id }).populate('category', 'name');

    // Give every older dish its own photo so no two dishes in a menu repeat.
    for (const dish of existing) {
      const tag = IMAGE_TAG_BY_CATEGORY[dish.category?.name] || 'streetfood';
      const nextImage = pickMenuImage(tag);
      if (nextImage && dish.image !== nextImage) {
        dish.image = nextImage;
        await dish.save();
      }
    }

    // A unique cover per kitchen instead of the shared sample banner.
    const coverTag = IMAGE_TAG_BY_CATEGORY[existing[0]?.category?.name] || 'streetfood';
    const cover = pickCoverImage(coverTag, menuImages);
    if (cover && restaurant.coverImage !== cover) {
      await Restaurant.updateOne({ _id: restaurant._id }, { $set: { coverImage: cover } });
    }

    if (existing.length >= 10) continue;

    const names = new Set(existing.map((dish) => dish.name));
    const pool = [];
    for (const cuisine of restaurant.cuisineType || []) {
      if (TOP_UP_MENU[cuisine]) pool.push(...TOP_UP_MENU[cuisine]);
    }
    if (!pool.length) pool.push(...TOP_UP_MENU['North Indian']);

    let added = 0;
    for (const [name, description, price, categoryName, isVeg, prep, tag] of pool) {
      if (existing.length + added >= 10) break;
      if (names.has(name)) continue;

      await Dish.create({
        restaurant: restaurant._id,
        name,
        description,
        price,
        category: topUpCategories[categoryName] || null,
        image: pickMenuImage(tag),
        isVeg,
        isAvailable: true,
        preparationTime: prep,
        spiceLevel: isVeg ? 'medium' : 'spicy',
      });
      names.add(name);
      added += 1;
    }

    toppedUp.push({ name: restaurant.name, added, total: existing.length + added });
    console.log(`➕ ${restaurant.name} — added ${added} dish(es), now ${existing.length + added}`);
  }

  if (toppedUp.length) {
    console.log(`✅ Topped up ${toppedUp.length} older restaurant(s) to 10 dishes each`);
  }

  // ---- Credentials document ----
  const rows = credentials
    .map(
      (c) =>
        `| ${c.restaurant} | ${c.owner} | ${c.email} | ${c.password} | \`${c.restaurantId}\` | ${c.dishes} |`
    )
    .join('\n');

  const markdown = `# BiteRush – Demo Credentials

> ⚠️ **Development / demonstration data only.** These accounts are created by
> \`server/seeders/seedDemo.js\` (\`npm run seed:demo\`) for college project demos.
> Never ship these credentials to production.

## Platform accounts

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@biterush.com | Admin@123 |
| Customer | customer1@biterush.com | Password@123 |
| Delivery Partner | delivery1@biterush.com | Password@123 |

## Demo restaurant owners

All 15 demo restaurants have their own owner account. Every password below is
stored in MongoDB as a bcrypt hash – never in plain text.

| Restaurant | Owner name | Login email | Login password | Restaurant ID | Dishes |
|---|---|---|---|---|---|
${rows}

${reassigned.length ? `## Additional demo owners (previous sample data)\n\n| Restaurant | Owner name | Login email | Login password | Restaurant ID |\n|---|---|---|---|---|\n${reassigned.map((r) => `| ${r.restaurant} | ${r.owner} | ${r.email} | ${DEMO_PASSWORD} | \`${r.restaurantId}\` |`).join('\n')}\n` : ''}

## How to use

1. Start MongoDB, then \`cd server && npm run seed:demo\` (idempotent – safe to re-run).
2. \`npm run dev\` in \`server/\` and \`client/\`.
3. Open http://localhost:5173, log in with any owner email above to manage only
   that restaurant and its menu.
4. Log in as \`admin@biterush.com\` to review pending registrations in
   **Admin → Restaurant Approvals**.

Restaurant seeding date: ${new Date().toISOString().slice(0, 10)}
`;

  fs.writeFileSync(CREDENTIALS_PATH, markdown);

  console.log('\n============================');
  console.log(`✅ Demo seeding complete`);
  console.log(`   Restaurants: ${credentials.length}`);
  console.log(`   Dishes:      ${dishCount}`);
  console.log(`   Categories:  ${neededCategories.length} checked`);
  console.log(`   Images used: ${new Set(usedImages).size} unique file(s)`);
  console.log(`   Older restaurants topped up: ${toppedUp.length}`);
  console.log(`   Credentials: DEMO_CREDENTIALS.md`);
  console.log('============================\n');

  await mongoose.disconnect();
  process.exit(0);
}

seedDemo().catch(async (error) => {
  console.error('❌ Demo seeding failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
