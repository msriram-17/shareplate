import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Claim } from '../models/Claim.js';
import { FoodListing } from '../models/FoodListing.js';
import { User } from '../models/User.js';
import { generatePickupCode } from '../utils/pickupCode.js';

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);
const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000);

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([Claim.deleteMany({}), FoodListing.deleteMany({}), User.deleteMany({})]);
  }

  const demoPasswordHash = await User.hashPassword('SharePlate123');

  const seedUsers = [
    {
      name: 'Meera Nair',
      email: 'donor@shareplate.demo',
      passwordHash: demoPasswordHash,
      role: 'donor',
      organization: 'GreenFork Campus Kitchen',
      phone: '+91 98400 11223',
      neighborhood: 'Indiranagar',
    },
    {
      name: 'Kabir Rao',
      email: 'bakery@shareplate.demo',
      passwordHash: demoPasswordHash,
      role: 'donor',
      organization: 'Crust & Crumb Artisan Bakery',
      phone: '+91 98400 44556',
      neighborhood: 'Koramangala',
    },
    {
      name: 'Ananya Verma',
      email: 'recipient@shareplate.demo',
      passwordHash: demoPasswordHash,
      role: 'recipient',
      organization: 'HopeBridge Shelter Collective',
      phone: '+91 98400 77889',
      neighborhood: 'HSR Layout',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'volunteer@shareplate.demo',
      passwordHash: demoPasswordHash,
      role: 'both',
      organization: 'Campus Zero-Waste Volunteers',
      phone: '+91 98400 99001',
      neighborhood: 'BTM Layout',
    },
  ];

  const users = {};
  for (const data of seedUsers) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create(data);
    }
    users[data.email] = user;
  }

  const existingListingsCount = await FoodListing.countDocuments();
  if (existingListingsCount > 0 && !reset) {
    return { skipped: true, reason: 'Listings already exist' };
  }

  const donorA = users['donor@shareplate.demo'];
  const donorB = users['bakery@shareplate.demo'];
  const recipientA = users['recipient@shareplate.demo'];
  const volunteer = users['volunteer@shareplate.demo'];

  const listingsData = [
    {
      title: 'Fresh Veg Pulao & Raita Trays',
      description:
        'Leftover untouched trays from our afternoon faculty seminar. Sealed in stainless food-grade containers and kept warm. Bring clean carrier boxes if possible.',
      category: 'Cooked Meals',
      dietaryTags: ['Veg', 'Nut-Free'],
      quantity: 24,
      unit: 'servings',
      totalServings: 24,
      availableServings: 16,
      estimatedWeightKg: 10.1,
      pickupAddress: '12th Main, GreenFork Kitchen Back Gate',
      neighborhood: 'Indiranagar',
      pickupInstructions: 'Call Meera at the loading bay gate and mention SharePlate pickup.',
      pickupWindowStart: hoursFromNow(0.5),
      pickupWindowEnd: hoursFromNow(3.5),
      expiresAt: hoursFromNow(4.5),
      imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorA._id,
    },
    {
      title: 'Artisan Sourdough & Multigrain Loaves',
      description:
        'Same-day baked sourdough boules, seeded multigrain loaves, and a tray of cinnamon rolls remaining before closing. Best enjoyed within 24 hours.',
      category: 'Bakery',
      dietaryTags: ['Veg'],
      quantity: 14,
      unit: 'loaves',
      totalServings: 14,
      availableServings: 14,
      estimatedWeightKg: 7.0,
      pickupAddress: '80 Feet Road, 4th Block Corner Storefront',
      neighborhood: 'Koramangala',
      pickupInstructions: 'Ask at the pickup counter next to the bread rack.',
      pickupWindowStart: hoursFromNow(1),
      pickupWindowEnd: hoursFromNow(5),
      expiresAt: hoursFromNow(12),
      imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorB._id,
    },
    {
      title: 'Seasonal Fruit & Leafy Greens Crates',
      description:
        'Surplus bananas, apples, tomatoes, and fresh spinach from our weekly farm delivery. Slightly ripe produce ideal for community kitchens and smoothies.',
      category: 'Produce',
      dietaryTags: ['Vegan', 'Gluten-Free', 'Dairy-Free', 'Nut-Free'],
      quantity: 12,
      unit: 'kg',
      totalServings: 30,
      availableServings: 30,
      estimatedWeightKg: 12.0,
      pickupAddress: 'GreenFork Pantry, Block C Annex',
      neighborhood: 'Indiranagar',
      pickupInstructions: 'Bring sturdy tote bags; crates stay with the kitchen.',
      pickupWindowStart: hoursFromNow(0.25),
      pickupWindowEnd: hoursFromNow(6),
      expiresAt: hoursFromNow(20),
      imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorA._id,
    },
    {
      title: 'Whole Wheat Veg Wraps & Hummus',
      description:
        'Individually wrapped lunch boxes prepared for a canceled workshop. Chilled properly since noon and labeled with prep time.',
      category: 'Cooked Meals',
      dietaryTags: ['Vegan', 'Dairy-Free'],
      quantity: 18,
      unit: 'boxes',
      totalServings: 18,
      availableServings: 10,
      estimatedWeightKg: 7.5,
      pickupAddress: '27th Main, Tech Park Cafeteria Gate 2',
      neighborhood: 'HSR Layout',
      pickupInstructions: 'Security desk has the insulated box list under SharePlate.',
      pickupWindowStart: hoursFromNow(0.25),
      pickupWindowEnd: hoursFromNow(2.5),
      expiresAt: hoursFromNow(3),
      imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorB._id,
    },
    {
      title: 'Sealed Yogurt Cups & Oat Milk Packs',
      description:
        'Unopened chilled dairy cups and barista oat milk cartons nearing their best-before date in 3 days. Stored strictly at 4°C.',
      category: 'Dairy',
      dietaryTags: ['Veg', 'Gluten-Free'],
      quantity: 20,
      unit: 'packs',
      totalServings: 20,
      availableServings: 20,
      estimatedWeightKg: 6.4,
      pickupAddress: '16th Main, Campus Co-op Store',
      neighborhood: 'BTM Layout',
      pickupInstructions: 'Bring an insulated cooler bag if travelling over 20 minutes.',
      pickupWindowStart: hoursFromNow(2),
      pickupWindowEnd: hoursFromNow(8),
      expiresAt: hoursFromNow(36),
      imageUrl: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: volunteer._id,
    },
    {
      title: 'Dry Pantry Pasta & Lentil Kits',
      description:
        'Surplus unopened pantry staples assembled after our hostel kitchen inventory audit. Great for family ration packs.',
      category: 'Packaged',
      dietaryTags: ['Vegan', 'Dairy-Free', 'Halal'],
      quantity: 15,
      unit: 'packs',
      totalServings: 45,
      availableServings: 45,
      estimatedWeightKg: 15.0,
      pickupAddress: '100 Feet Road, Community Storage Room B',
      neighborhood: 'Indiranagar',
      pickupInstructions: 'Weekday pickups preferred before 8 PM.',
      pickupWindowStart: hoursFromNow(1),
      pickupWindowEnd: hoursFromNow(24),
      expiresAt: hoursFromNow(72),
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorA._id,
    },
    {
      title: 'Cold-Pressed Citrus Juice Bottles',
      description:
        'Fresh orange and sweet lime bottles from morning brunch service. Sealed glass bottles kept refrigerated.',
      category: 'Beverages',
      dietaryTags: ['Vegan', 'Gluten-Free', 'Dairy-Free', 'Nut-Free'],
      quantity: 10,
      unit: 'liters',
      totalServings: 20,
      availableServings: 20,
      estimatedWeightKg: 10.0,
      pickupAddress: '80 Feet Road, 4th Block Corner Storefront',
      neighborhood: 'Koramangala',
      pickupInstructions: 'Glass crates need to be transferred to your containers on pickup.',
      pickupWindowStart: hoursFromNow(0.5),
      pickupWindowEnd: hoursFromNow(4),
      expiresAt: hoursFromNow(14),
      imageUrl: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=900&q=80',
      status: 'available',
      donor: donorB._id,
    },
    {
      title: 'Evening Dal Khichdi & Salad Batch',
      description:
        'Comforting warm dal khichdi prepared for community evening distribution. Completed and picked up cleanly yesterday.',
      category: 'Cooked Meals',
      dietaryTags: ['Veg', 'Gluten-Free', 'Nut-Free'],
      quantity: 28,
      unit: 'servings',
      totalServings: 28,
      availableServings: 0,
      estimatedWeightKg: 11.8,
      pickupAddress: '12th Main, GreenFork Kitchen Back Gate',
      neighborhood: 'Indiranagar',
      pickupInstructions: 'Completed handover.',
      pickupWindowStart: hoursAgo(26),
      pickupWindowEnd: hoursAgo(22),
      expiresAt: hoursAgo(20),
      imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      status: 'completed',
      donor: donorA._id,
    },
    {
      title: 'Morning Croissant & Muffin Assortment',
      description:
        'Boxes of assorted pastries donated to local student volunteers earlier this week.',
      category: 'Bakery',
      dietaryTags: ['Veg'],
      quantity: 22,
      unit: 'servings',
      totalServings: 22,
      availableServings: 0,
      estimatedWeightKg: 6.8,
      pickupAddress: '80 Feet Road, 4th Block Corner Storefront',
      neighborhood: 'Koramangala',
      pickupInstructions: 'Completed handover.',
      pickupWindowStart: hoursAgo(48),
      pickupWindowEnd: hoursAgo(44),
      expiresAt: hoursAgo(40),
      imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80',
      status: 'completed',
      donor: donorB._id,
    },
  ];

  const createdListings = await FoodListing.insertMany(listingsData);

  const [pulao, , , wraps, , , , khichdi, pastries] = createdListings;

  await Claim.insertMany([
    {
      listing: pulao._id,
      donor: donorA._id,
      recipient: recipientA._id,
      servingsClaimed: 8,
      estimatedWeightKg: 3.36,
      pickupNote: 'Bringing insulated steel carriers by bike.',
      pickupEta: hoursFromNow(1.5),
      pickupCode: generatePickupCode(),
      status: 'confirmed',
      statusHistory: [
        { status: 'pending', changedBy: recipientA._id, changedAt: hoursAgo(1), note: 'Requested 8 servings' },
        { status: 'confirmed', changedBy: donorA._id, changedAt: hoursAgo(0.5), note: 'Packed and ready at back gate' },
      ],
    },
    {
      listing: wraps._id,
      donor: donorB._id,
      recipient: volunteer._id,
      servingsClaimed: 8,
      estimatedWeightKg: 3.33,
      pickupNote: 'Picking up for evening hostel study group.',
      pickupEta: hoursFromNow(1),
      pickupCode: generatePickupCode(),
      status: 'pending',
      statusHistory: [
        { status: 'pending', changedBy: volunteer._id, changedAt: hoursAgo(0.25), note: 'Claim requested' },
      ],
    },
    {
      listing: khichdi._id,
      donor: donorA._id,
      recipient: recipientA._id,
      servingsClaimed: 28,
      estimatedWeightKg: 11.8,
      pickupNote: 'Community dinner distribution.',
      pickupEta: hoursAgo(24),
      pickupCode: 'SP-KHD28X',
      status: 'picked_up',
      completedAt: hoursAgo(23),
      statusHistory: [
        { status: 'pending', changedBy: recipientA._id, changedAt: hoursAgo(27), note: 'Requested full batch' },
        { status: 'confirmed', changedBy: donorA._id, changedAt: hoursAgo(26), note: 'Confirmed' },
        { status: 'picked_up', changedBy: donorA._id, changedAt: hoursAgo(23), note: 'Verified pickup code' },
      ],
    },
    {
      listing: pastries._id,
      donor: donorB._id,
      recipient: volunteer._id,
      servingsClaimed: 22,
      estimatedWeightKg: 6.8,
      pickupNote: 'Morning drive handover.',
      pickupEta: hoursAgo(46),
      pickupCode: 'SP-PST22M',
      status: 'picked_up',
      completedAt: hoursAgo(45),
      statusHistory: [
        { status: 'pending', changedBy: volunteer._id, changedAt: hoursAgo(49), note: 'Claim requested' },
        { status: 'confirmed', changedBy: donorB._id, changedAt: hoursAgo(48), note: 'Confirmed' },
        { status: 'picked_up', changedBy: donorB._id, changedAt: hoursAgo(45), note: 'Completed handover' },
      ],
    },
  ]);

  return {
    skipped: false,
    users: Object.keys(users).length,
    listings: createdListings.length,
    claims: 4,
  };
}

// Run directly when executed from CLI: `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const shouldReset = process.argv.includes('--reset');
  connectDB(env.mongodbUri)
    .then(async () => {
      const result = await seedDatabase({ reset: shouldReset });
      console.log('[SharePlate Seed]', result);
    })
    .catch((err) => {
      console.error('[SharePlate Seed Error]', err.message);
      process.exitCode = 1;
    })
    .finally(() => disconnectDB());
}
