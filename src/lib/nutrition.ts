export type QuantityUnit = 'g' | 'pcs' | 'cup' | 'scoop' | 'ml' | 'tbsp';

export interface FoodItem {
  name: string;
  aliases?: string[];
  // Nutrition per 100g/ml
  calPer100: number;
  proPer100: number;
  carbPer100: number;
  fatPer100: number;
  // Approximate grams/ml per single unit when unit !== 'g' and !== 'ml'
  gramsPerPiece?: number;
  gramsPerCup?: number;
  gramsPerScoop?: number;
  gramsPerTbsp?: number;
}

export const FOOD_DATABASE: FoodItem[] = [
  { name: 'Egg (Whole)', aliases: ['egg', 'eggs', 'boiled egg', 'omelette'], calPer100: 143, proPer100: 13, carbPer100: 1, fatPer100: 10, gramsPerPiece: 50 },
  { name: 'Egg White', aliases: ['egg whites'], calPer100: 52, proPer100: 11, carbPer100: 0.7, fatPer100: 0.2, gramsPerPiece: 33 },
  { name: 'Chicken Breast', aliases: ['chicken', 'grilled chicken'], calPer100: 165, proPer100: 31, carbPer100: 0, fatPer100: 3.6, gramsPerPiece: 150, gramsPerCup: 140 },
  { name: 'White Rice (Cooked)', aliases: ['rice', 'white rice', 'chawal'], calPer100: 130, proPer100: 2.7, carbPer100: 28, fatPer100: 0.3, gramsPerCup: 158 },
  { name: 'Brown Rice (Cooked)', aliases: ['brown rice'], calPer100: 112, proPer100: 2.6, carbPer100: 23.5, fatPer100: 0.9, gramsPerCup: 195 },
  { name: 'Oats (Rolled)', aliases: ['oats', 'oatmeal'], calPer100: 389, proPer100: 16.9, carbPer100: 66.3, fatPer100: 6.9, gramsPerCup: 80, gramsPerScoop: 40 },
  { name: 'Banana', aliases: ['bananas', 'kela'], calPer100: 89, proPer100: 1.1, carbPer100: 22.8, fatPer100: 0.3, gramsPerPiece: 118 },
  { name: 'Apple', aliases: ['apples', 'seb'], calPer100: 52, proPer100: 0.3, carbPer100: 13.8, fatPer100: 0.2, gramsPerPiece: 182 },
  { name: 'Whey Protein', aliases: ['whey', 'protein shake', 'protein powder'], calPer100: 390, proPer100: 78, carbPer100: 8, fatPer100: 5, gramsPerScoop: 32 },
  { name: 'Milk (Whole)', aliases: ['milk', 'doodh'], calPer100: 61, proPer100: 3.2, carbPer100: 4.8, fatPer100: 3.3, gramsPerCup: 244 },
  { name: 'Paneer', aliases: ['cottage cheese'], calPer100: 265, proPer100: 18.3, carbPer100: 1.2, fatPer100: 20.8, gramsPerCup: 150 },
  { name: 'Greek Yogurt / Curd', aliases: ['yogurt', 'curd', 'dahi'], calPer100: 59, proPer100: 10, carbPer100: 3.6, fatPer100: 0.4, gramsPerCup: 245 },
  { name: 'Roti / Chapati', aliases: ['roti', 'chapati', 'phulka'], calPer100: 297, proPer100: 9, carbPer100: 56, fatPer100: 4, gramsPerPiece: 40 },
  { name: 'Dal (Cooked Lentils)', aliases: ['dal', 'lentils'], calPer100: 116, proPer100: 9, carbPer100: 20, fatPer100: 0.4, gramsPerCup: 198 },
  { name: 'Bread Slice', aliases: ['bread', 'toast'], calPer100: 265, proPer100: 9, carbPer100: 49, fatPer100: 3.2, gramsPerPiece: 28 },
  { name: 'Peanut Butter', aliases: ['pb'], calPer100: 588, proPer100: 25, carbPer100: 20, fatPer100: 50, gramsPerTbsp: 16 },
  { name: 'Almonds', aliases: ['badam', 'almond'], calPer100: 579, proPer100: 21, carbPer100: 21.6, fatPer100: 49.9, gramsPerPiece: 1.2, gramsPerCup: 143 },
  { name: 'Salmon', aliases: ['fish'], calPer100: 208, proPer100: 20, carbPer100: 0, fatPer100: 13, gramsPerPiece: 150 },
  { name: 'Tuna (Canned)', aliases: ['tuna'], calPer100: 116, proPer100: 25.5, carbPer100: 0, fatPer100: 0.8, gramsPerCup: 154 },
  { name: 'Beef / Steak (Lean)', aliases: ['beef', 'steak', 'meat'], calPer100: 250, proPer100: 26, carbPer100: 0, fatPer100: 15, gramsPerPiece: 180 },
  { name: 'Sweet Potato', aliases: ['shakarkandi'], calPer100: 86, proPer100: 1.6, carbPer100: 20, fatPer100: 0.1, gramsPerPiece: 130, gramsPerCup: 200 },
  { name: 'Potato (Boiled)', aliases: ['potato', 'aloo'], calPer100: 87, proPer100: 1.9, carbPer100: 20, fatPer100: 0.1, gramsPerPiece: 150 },
  { name: 'Pasta (Cooked)', aliases: ['pasta', 'spaghetti'], calPer100: 131, proPer100: 5, carbPer100: 25, fatPer100: 1.1, gramsPerCup: 140 },
  { name: 'Avocado', aliases: ['avocados'], calPer100: 160, proPer100: 2, carbPer100: 8.5, fatPer100: 14.7, gramsPerPiece: 150 },
  { name: 'Tofu', aliases: ['soya'], calPer100: 76, proPer100: 8, carbPer100: 1.9, fatPer100: 4.8, gramsPerCup: 252 },
  { name: 'Olive Oil / Ghee', aliases: ['oil', 'olive oil', 'ghee', 'butter'], calPer100: 884, proPer100: 0, carbPer100: 0, fatPer100: 100, gramsPerTbsp: 14 },
  { name: 'Chickpeas (Cooked)', aliases: ['chana', 'chickpeas'], calPer100: 164, proPer100: 8.9, carbPer100: 27.4, fatPer100: 2.6, gramsPerCup: 164 },
  { name: 'Soy Chunks', aliases: ['soya chunks'], calPer100: 345, proPer100: 52, carbPer100: 33, fatPer100: 0.5, gramsPerCup: 50 },
  { name: 'Dates', aliases: ['khajoor', 'date'], calPer100: 277, proPer100: 1.8, carbPer100: 75, fatPer100: 0.2, gramsPerPiece: 8 },
  { name: 'Black Coffee', aliases: ['coffee', 'espresso'], calPer100: 2, proPer100: 0.3, carbPer100: 0, fatPer100: 0, gramsPerCup: 240 },
];

export interface CalculatedNutrition {
  matchedFood: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function findFoodMatch(query: string): FoodItem | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  // 1. Exact or starts-with match
  const exact = FOOD_DATABASE.find(
    (f) =>
      f.name.toLowerCase() === q ||
      f.aliases?.some((a) => a.toLowerCase() === q)
  );
  if (exact) return exact;

  // 2. Substring match
  return (
    FOOD_DATABASE.find(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        q.includes(f.name.toLowerCase().split(' ')[0]) ||
        f.aliases?.some((a) => a.includes(q) || q.includes(a))
    ) || null
  );
}

export function calculateFoodNutrition(
  foodName: string,
  qty: number,
  unit: QuantityUnit
): CalculatedNutrition | null {
  if (!foodName.trim() || !qty || qty <= 0) return null;
  const item = findFoodMatch(foodName);
  if (!item) return null;

  let grams = qty;
  if (unit === 'pcs') grams = qty * (item.gramsPerPiece ?? 100);
  else if (unit === 'cup') grams = qty * (item.gramsPerCup ?? 150);
  else if (unit === 'scoop') grams = qty * (item.gramsPerScoop ?? 32);
  else if (unit === 'tbsp') grams = qty * (item.gramsPerTbsp ?? 15);
  // 'g' and 'ml' map 1:1 to per-100 base

  const mult = grams / 100;
  return {
    matchedFood: item.name,
    calories: Math.round(item.calPer100 * mult),
    protein: Math.round(item.proPer100 * mult),
    carbs: Math.round(item.carbPer100 * mult),
    fat: Math.round(item.fatPer100 * mult),
  };
}
