const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Footer, PageNumber,
  SectionType, VerticalAlign,
} = require('docx');

const FONT = 'Times New Roman';
const OUT_DOCX = path.join(__dirname, 'BiteRush-Database-Tables.docx');

/* ---------------------------------------------------------------- data ---- */

// Field rows: [field name, MongoDB data type, short description]
// Names and types are taken directly from the Mongoose schemas in server/models.
const COLLECTIONS = [
  {
    collection: 'users',
    model: 'User',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['name', 'String', 'Full name of the user'],
      ['email', 'String', 'Unique login email, stored in lowercase'],
      ['password', 'String', 'Bcrypt hashed password, hidden by default'],
      ['phone', 'String', 'Ten digit Indian mobile number'],
      ['role', 'String', 'customer, restaurant_owner, delivery_partner or admin'],
      ['avatar', 'String', 'Profile image URL'],
      ['rewardPoints', 'Number', 'Current BiteRush points balance'],
      ['referralCode', 'String', 'Unique code shared with friends'],
      ['referredBy', 'ObjectId', 'User who referred this account'],
      ['referralRewarded', 'Boolean', 'Referral bonus already issued'],
      ['dateOfBirth', 'Date', 'Birth date used for birthday reward'],
      ['birthdayRewardYear', 'Number', 'Year the birthday voucher was last issued'],
      ['isBlocked', 'Boolean', 'Account blocked by the admin'],
      ['favouriteRestaurants', 'Array (ObjectId)', 'Restaurants saved by the user'],
      ['resetPasswordToken', 'String', 'Token sent for password reset'],
      ['resetPasswordExpire', 'Date', 'Expiry date of the reset token'],
      ['createdAt', 'Date', 'Date and time of account creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'addresses',
    model: 'Address',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User who owns the address'],
      ['label', 'String', 'Home, Work, Office or Other'],
      ['line1', 'String', 'Flat or building number and street'],
      ['line2', 'String', 'Extra address detail'],
      ['area', 'String', 'Area or locality name'],
      ['city', 'String', 'City, default Ahmedabad'],
      ['pincode', 'String', 'Postal PIN code'],
      ['landmark', 'String', 'Nearby landmark for the driver'],
      ['isDefault', 'Boolean', 'Marks the default delivery address'],
      ['coordinates', 'Object', 'Line latitude and longitude of the place'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'carts',
    model: 'Cart',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'Cart owner, one cart per user'],
      ['restaurant', 'ObjectId', 'Restaurant of the added dishes'],
      ['items', 'Array (Object)', 'Dish lines: dish, name, price, image and qty'],
      ['coupon', 'Object', 'Applied coupon: code, discountType, discountValue, maxDiscount'],
      ['subtotal', 'Number', 'Item total before charges'],
      ['discount', 'Number', 'Coupon discount amount'],
      ['deliveryFee', 'Number', 'Delivery charge, default 30'],
      ['total', 'Number', 'Final payable amount'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'categories',
    model: 'Category',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['name', 'String', 'Unique category name'],
      ['slug', 'String', 'URL friendly form of the name'],
      ['description', 'String', 'Short description of the category'],
      ['image', 'String', 'Category image URL'],
      ['isActive', 'Boolean', 'Category shown to customers'],
      ['sortOrder', 'Number', 'Order of display on the menu page'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'coupons',
    model: 'Coupon',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['code', 'String', 'Unique coupon code in upper case'],
      ['title', 'String', 'Short offer title'],
      ['description', 'String', 'Terms of the offer'],
      ['discountType', 'String', 'percentage or fixed amount'],
      ['discountValue', 'Number', 'Value of the discount'],
      ['minOrderAmount', 'Number', 'Minimum cart value to apply the coupon'],
      ['maxDiscount', 'Number', 'Highest discount allowed'],
      ['usageLimit', 'Number', 'Total number of uses allowed'],
      ['usedCount', 'Number', 'Number of times the coupon was used'],
      ['usedBy', 'Array (ObjectId)', 'Users who already used the coupon'],
      ['expiryDate', 'Date', 'Date after which the coupon is invalid'],
      ['isActive', 'Boolean', 'Coupon can be applied at checkout'],
      ['applicableRestaurants', 'Array (ObjectId)', 'Restaurants where the coupon works'],
      ['createdBy', 'ObjectId', 'Admin who created the coupon'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'dailydeals',
    model: 'DailyDeal',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['title', 'String', 'Title of the daily deal'],
      ['description', 'String', 'Details of the deal'],
      ['restaurant', 'ObjectId', 'Restaurant that offers the deal'],
      ['dish', 'ObjectId', 'Dish sold in the deal'],
      ['originalPrice', 'Number', 'Normal price of the dish'],
      ['dealPrice', 'Number', 'Discounted price for the deal'],
      ['startDate', 'Date', 'Date and time the deal starts'],
      ['endDate', 'Date', 'Date and time the deal ends'],
      ['isActive', 'Boolean', 'Deal is open for ordering'],
      ['createdBy', 'ObjectId', 'Admin who created the deal'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'deliverypartners',
    model: 'DeliveryPartner',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User account of the delivery partner'],
      ['vehicleType', 'String', 'bike, cycle, scooter, motorcycle or bicycle'],
      ['vehicleNumber', 'String', 'Registration number of the vehicle'],
      ['isApproved', 'Boolean', 'Partner approved by the admin'],
      ['isOnline', 'Boolean', 'Partner is ready to take orders'],
      ['currentOrder', 'ObjectId', 'Order the partner is delivering now'],
      ['totalDeliveries', 'Number', 'Count of completed deliveries'],
      ['totalEarnings', 'Number', 'Total amount earned so far'],
      ['rating', 'Number', 'Average rating from 0 to 5'],
      ['documents', 'Object', 'License and idProof file URLs'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'dishes',
    model: 'Dish',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['restaurant', 'ObjectId', 'Restaurant that sells the dish'],
      ['category', 'ObjectId', 'Category the dish belongs to'],
      ['name', 'String', 'Name of the dish'],
      ['description', 'String', 'Ingredients and short details'],
      ['price', 'Number', 'Selling price of the dish'],
      ['discountedPrice', 'Number', 'Offer price, null when not on offer'],
      ['image', 'String', 'Dish image URL'],
      ['isVeg', 'Boolean', 'Marks a vegetarian dish'],
      ['isAvailable', 'Boolean', 'Dish can be ordered now'],
      ['isPopular', 'Boolean', 'Dish shown in the popular list'],
      ['preparationTime', 'Number', 'Minutes needed to prepare the dish'],
      ['spiceLevel', 'String', 'mild, medium or spicy'],
      ['tags', 'Array (String)', 'Search keywords for the dish'],
      ['totalOrders', 'Number', 'Number of times the dish was ordered'],
      ['avgRating', 'Number', 'Average rating of the dish'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'donationclaims',
    model: 'DonationClaim',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['donation', 'ObjectId', 'Donation being claimed'],
      ['claimant', 'ObjectId', 'User who claims the food'],
      ['status', 'String', 'pending, confirmed, completed or cancelled'],
      ['message', 'String', 'Message from the claimant'],
      ['confirmedAt', 'Date', 'Time the claim was confirmed'],
      ['completedAt', 'Date', 'Time the food was collected'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'donations',
    model: 'Donation',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['donor', 'ObjectId', 'User who donates the food'],
      ['foodName', 'String', 'Name of the donated food'],
      ['description', 'String', 'Details of the food packet'],
      ['quantity', 'Number', 'Amount of food donated'],
      ['unit', 'String', 'plates, kg, packets or litres'],
      ['foodType', 'String', 'veg, non-veg or both'],
      ['pickupAddress', 'Object', 'line1, area, city and pincode'],
      ['availableFrom', 'Date', 'Start of the pickup window'],
      ['availableTill', 'Date', 'End of the pickup window'],
      ['contactName', 'String', 'Name of the contact person'],
      ['contactPhone', 'String', 'Phone number for pickup'],
      ['images', 'Array (String)', 'Photos of the donated food'],
      ['status', 'String', 'pending, available, claimed, completed or expired'],
      ['claimedBy', 'ObjectId', 'User who claimed the donation'],
      ['claimedAt', 'Date', 'Time the donation was claimed'],
      ['completedAt', 'Date', 'Time the donation was completed'],
      ['rewardIssued', 'Boolean', 'Reward points already given to donor'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'loyaltysettings',
    model: 'LoyaltySettings',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['key', 'String', 'Settings key, default doc uses "default"'],
      ['loyaltyEnabled', 'Boolean', 'Rewards program is switched on'],
      ['programName', 'String', 'Display name, BiteRush Rewards'],
      ['tagline', 'String', 'Short line shown on the rewards page'],
      ['minOrderValue', 'Number', 'Minimum order value that earns a point'],
      ['weekStartsOn', 'String', 'First day of the reward week'],
      ['pointsPerHundred', 'Number', 'Points given for every 100 rupees'],
      ['firstOrderBonus', 'Number', 'Extra points on the first order'],
      ['streakCompleteBonus', 'Number', 'Bonus points for a full four week streak'],
      ['redeemPointsRequired', 'Number', 'Points needed for one redemption'],
      ['redeemValue', 'Number', 'Rupee value of one redemption'],
      ['voucherValidityDays', 'Number', 'Days a voucher stays valid'],
      ['milestones', 'Array (Object)', 'week, rewardType, label, points, value and freeDishValue'],
      ['referralEnabled', 'Boolean', 'Referral program is switched on'],
      ['referralBonus', 'Number', 'Points given on a successful referral'],
      ['referralVoucherValue', 'Number', 'Rupee value of the referral voucher'],
      ['donationRewardsEnabled', 'Boolean', 'Donations earn reward points'],
      ['donationPoints', 'Number', 'Points given for one donation'],
      ['birthdayEnabled', 'Boolean', 'Birthday reward is switched on'],
      ['birthdayRewardType', 'String', 'free_dish or discount'],
      ['birthdayRewardValue', 'Number', 'Value of the birthday discount'],
      ['birthdayDishValue', 'Number', 'Price limit of the free birthday dish'],
      ['birthdayVoucherDays', 'Number', 'Days the birthday voucher stays valid'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'milestonegrants',
    model: 'MilestoneGrant',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'Customer who receives the reward'],
      ['cycleStart', 'Date', 'Monday that started the four week cycle'],
      ['week', 'Number', 'Milestone week from 1 to 4'],
      ['rewardType', 'String', 'points, free_delivery, discount or choice'],
      ['pointsAwarded', 'Number', 'Points given with this grant'],
      ['voucher', 'ObjectId', 'Reward voucher issued for the milestone'],
      ['status', 'String', 'granted, claimed, choice_pending or expired'],
      ['chosenOption', 'String', 'free_dish, discount or null'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'notifications',
    model: 'Notification',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User who receives the notification'],
      ['title', 'String', 'Short heading of the message'],
      ['message', 'String', 'Body of the notification'],
      ['type', 'String', 'order, delivery, donation, system or reward'],
      ['isRead', 'Boolean', 'Notification already opened'],
      ['data', 'Object', 'Extra payload such as order id'],
      ['createdAt', 'Date', 'Date and time the message was sent'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'orders',
    model: 'Order',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['orderNumber', 'String', 'Unique order number such as BR000001'],
      ['customer', 'ObjectId', 'User who placed the order'],
      ['restaurant', 'ObjectId', 'Restaurant that prepares the order'],
      ['deliveryPartner', 'ObjectId', 'Partner assigned for delivery'],
      ['items', 'Array (Object)', 'dish, name, price, qty and image of each item'],
      ['deliveryAddress', 'Object', 'line1, line2, area, city, pincode and landmark'],
      ['payment', 'Object', 'method, status and transactionId'],
      ['status', 'String', 'pending, confirmed, preparing, ready, picked_up, on_the_way, delivered or cancelled'],
      ['statusHistory', 'Array (Object)', 'status, timestamp and note of each change'],
      ['coupon', 'Object', 'code and discount applied to the order'],
      ['subtotal', 'Number', 'Item total before charges'],
      ['deliveryFee', 'Number', 'Delivery charge for the order'],
      ['discount', 'Number', 'Total discount given'],
      ['total', 'Number', 'Final amount paid by the customer'],
      ['estimatedDeliveryTime', 'String', 'Expected time such as 30-45 mins'],
      ['actualDeliveryTime', 'Date', 'Time the order was delivered'],
      ['cancellationReason', 'String', 'Reason when the order is cancelled'],
      ['restaurantNotes', 'String', 'Special instruction for the kitchen'],
      ['deliveryNotes', 'String', 'Special instruction for the partner'],
      ['isRated', 'Boolean', 'Customer already rated the order'],
      ['createdAt', 'Date', 'Date and time the order was placed'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'referrals',
    model: 'Referral',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['referrer', 'ObjectId', 'User who shared the referral code'],
      ['referee', 'ObjectId', 'New user who joined with the code'],
      ['code', 'String', 'Referral code used at signup'],
      ['status', 'String', 'pending, completed or expired'],
      ['completedAt', 'Date', 'Time the referral was completed'],
      ['qualifyingOrder', 'ObjectId', 'Order that completed the referral'],
      ['rewardsIssuedAt', 'Date', 'Time the rewards were given'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'restaurants',
    model: 'Restaurant',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['owner', 'ObjectId', 'User account of the restaurant owner'],
      ['name', 'String', 'Name of the restaurant'],
      ['slug', 'String', 'Unique URL friendly name'],
      ['description', 'String', 'Short profile of the restaurant'],
      ['cuisineType', 'Array (String)', 'Cuisines served by the restaurant'],
      ['address', 'Object', 'line1, line2, area, city, pincode and coordinates'],
      ['phone', 'String', 'Contact phone number'],
      ['email', 'String', 'Contact email address'],
      ['logo', 'String', 'Logo image URL'],
      ['coverImage', 'String', 'Cover image URL'],
      ['isApproved', 'Boolean', 'Restaurant approved by the admin'],
      ['isActive', 'Boolean', 'Restaurant currently open for orders'],
      ['rejectionReason', 'String', 'Reason when approval is rejected'],
      ['avgRating', 'Number', 'Average rating from 0 to 5'],
      ['totalReviews', 'Number', 'Number of reviews received'],
      ['minOrder', 'Number', 'Minimum order value'],
      ['deliveryFee', 'Number', 'Delivery charge set by the restaurant'],
      ['deliveryTime', 'String', 'Expected delivery time'],
      ['openingHours', 'Object', 'open, close and days of the week'],
      ['tags', 'Array (String)', 'Search tags for the restaurant'],
      ['totalOrders', 'Number', 'Orders received so far'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'reviews',
    model: 'Review',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User who wrote the review'],
      ['restaurant', 'ObjectId', 'Restaurant being reviewed'],
      ['order', 'ObjectId', 'Order the review belongs to'],
      ['restaurantRating', 'Number', 'Rating for food from 1 to 5'],
      ['restaurantComment', 'String', 'Comment about the food'],
      ['deliveryRating', 'Number', 'Rating for delivery from 1 to 5'],
      ['deliveryComment', 'String', 'Comment about the delivery'],
      ['images', 'Array (String)', 'Photos attached to the review'],
      ['isVerified', 'Boolean', 'Review verified against a real order'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'rewardtransactions',
    model: 'RewardTransaction',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User whose points changed'],
      ['type', 'String', 'earn or redeem'],
      ['activityType', 'String', 'order, first_order, streak, referral, donation, redemption, admin or birthday'],
      ['points', 'Number', 'Points added or removed'],
      ['balanceAfter', 'Number', 'Point balance after the change'],
      ['reason', 'String', 'Text shown in the reward history'],
      ['order', 'ObjectId', 'Order linked to the transaction'],
      ['reference', 'String', 'Unique key that stops double credit'],
      ['donation', 'ObjectId', 'Donation linked to the transaction'],
      ['couponGenerated', 'ObjectId', 'Coupon created by the redemption'],
      ['createdAt', 'Date', 'Date and time of the change'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
  {
    collection: 'rewardvouchers',
    model: 'RewardVoucher',
    fields: [
      ['_id', 'ObjectId', 'Unique document identifier'],
      ['user', 'ObjectId', 'User who owns the voucher'],
      ['code', 'String', 'Unique voucher code'],
      ['source', 'String', 'milestone, referral, birthday, points or admin'],
      ['sourceKey', 'String', 'Key that prevents a duplicate voucher'],
      ['title', 'String', 'Title shown on the voucher card'],
      ['description', 'String', 'Short description of the reward'],
      ['voucherType', 'String', 'discount, free_delivery or free_dish'],
      ['value', 'Number', 'Rupee value of the voucher'],
      ['status', 'String', 'available, used, expired or choice_pending'],
      ['expiryDate', 'Date', 'Last date to use the voucher'],
      ['usedAt', 'Date', 'Time the voucher was used'],
      ['coupon', 'ObjectId', 'Coupon that can be typed at checkout'],
      ['cycleStart', 'Date', 'Cycle of the milestone voucher'],
      ['milestoneWeek', 'Number', 'Milestone week of the voucher'],
      ['restaurant', 'ObjectId', 'Restaurant linked to the free dish'],
      ['dishName', 'String', 'Dish offered by the voucher'],
      ['choiceOptions', 'Array (String)', 'free_dish or discount choices'],
      ['chosenOption', 'String', 'Option selected by the user'],
      ['createdAt', 'Date', 'Date and time of record creation'],
      ['updatedAt', 'Date', 'Date and time of last update'],
    ],
  },
];

/* --------------------------------------------------------------- layout ---- */

const PER_TABLE = 5;
const COL_W = 5062;
const INNER = [530, 1480, 1050, 2002];
const SIZE = 13; // 6.5 pt

const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const borders = {
  top: line, bottom: line, left: line, right: line,
  insideHorizontal: line, insideVertical: line,
};

const cell = (text, width, opts = {}) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 14, bottom: 14, left: 50, right: 50 },
    children: [
      new Paragraph({
        alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 200 },
        children: [new TextRun({ text, font: FONT, size: SIZE, bold: !!opts.bold })],
      }),
    ],
  });

// Split one collection into continuation tables of at most five rows.
const chunks = [];
COLLECTIONS.forEach((c) => {
  for (let i = 0; i < c.fields.length; i += PER_TABLE) {
    chunks.push({ collection: c.collection, fields: c.fields.slice(i, i + PER_TABLE), start: i });
  }
});

const totalTables = chunks.length;

const tableBlocks = chunks.map((chunk, idx) => {
  const cont = chunk.start > 0 ? ' (contd.)' : '';
  const label = new Paragraph({
    spacing: { before: 55, after: 16, line: 200 },
    keepNext: true,
    children: [
      new TextRun({ text: `Table 4.${idx + 1} : ${chunk.collection}${cont}`, font: FONT, size: SIZE + 1, bold: true }),
    ],
  });

  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      cell('Sr. No.', INNER[0], { bold: true, center: true }),
      cell('Field Name', INNER[1], { bold: true }),
      cell('Data Type', INNER[2], { bold: true }),
      cell('Description', INNER[3], { bold: true }),
    ],
  });

  const rows = chunk.fields.map(([f, t, d], i) =>
    new TableRow({
      cantSplit: true,
      children: [
        cell(String(chunk.start + i + 1), INNER[0], { center: true }),
        cell(f, INNER[1]),
        cell(t, INNER[2]),
        cell(d, INNER[3]),
      ],
    })
  );

  return [
    label,
    new Table({
      width: { size: COL_W, type: WidthType.DXA },
      columnWidths: INNER,
      borders,
      rows: [header, ...rows],
    }),
  ];
});

const heading = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 30, line: 260 },
    children: [new TextRun({ text: 'DATABASE DESIGN AND COLLECTION STRUCTURE', font: FONT, size: 26, bold: true })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 40, line: 260 },
    children: [new TextRun({ text: 'BiteRush – Online Food Ordering & Management System', font: FONT, size: 21, italics: true })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 120, line: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 4 } },
    children: [new TextRun({ text: 'MongoDB Database: biterush', font: FONT, size: 18 })],
  }),
  new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 40, after: 40, line: 230 },
    children: [
      new TextRun({
        text:
          `The BiteRush database is created in MongoDB and holds ${COLLECTIONS.length} collections, each built from a Mongoose schema in the server/models folder. ` +
          `Tables 4.1 to 4.${totalTables} list every stored field with its exact field name, MongoDB data type and purpose. ` +
          'ObjectId fields are references to documents of another collection. Each table holds a maximum of five fields; a collection with more fields continues in the next table of the same name.',
        font: FONT,
        size: 18,
      }),
    ],
  }),
];

const footerParagraph = new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [
    new TextRun({ text: 'Page ', font: FONT, size: 16 }),
    new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16 }),
  ],
});

const page = {
  size: { width: 11906, height: 16838 },
  margin: { top: 700, bottom: 700, left: 700, right: 700 },
};

const doc = new Document({
  creator: 'BiteRush Project Team',
  title: 'BiteRush – Database Design and Collection Structure',
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [
    {
      properties: { page, footers: { default: new Footer({ children: [footerParagraph] }) } },
      children: heading,
    },
    {
      properties: {
        type: SectionType.CONTINUOUS,
        page,
        column: { count: 2, space: 340, equalWidth: true },
        footers: { default: new Footer({ children: [footerParagraph] }) },
      },
      children: tableBlocks.flat(),
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT_DOCX, buf);
  console.log('wrote', path.basename(OUT_DOCX));
  console.log('collections:', COLLECTIONS.length);
  console.log('field rows:', COLLECTIONS.reduce((s, c) => s + c.fields.length, 0));
  console.log('tables:', totalTables);
});
