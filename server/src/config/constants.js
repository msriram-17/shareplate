export const USER_ROLES = ['donor', 'recipient', 'both'];

export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Bakery',
  'Produce',
  'Dairy',
  'Packaged',
  'Beverages',
];

export const DIETARY_TAGS = [
  'Veg',
  'Vegan',
  'Gluten-Free',
  'Nut-Free',
  'Halal',
  'Dairy-Free',
];

export const QUANTITY_UNITS = ['servings', 'kg', 'boxes', 'packs', 'loaves', 'liters'];

export const LISTING_STATUSES = ['available', 'reserved', 'completed', 'expired'];

export const CLAIM_STATUSES = ['pending', 'confirmed', 'picked_up', 'cancelled', 'rejected'];

// EPA / WRAP-informed rough conversion factor: ~0.42 kg food per meal, ~2.5 kg CO2e saved per kg rescued food
export const ESTIMATED_KG_PER_SERVING = 0.42;
export const ESTIMATED_CO2_KG_PER_KG_FOOD = 2.5;
