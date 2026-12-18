/** The foods the phone recognises on its own, per default portion: kcal, then protein, carbs and fat in grams. */
export interface KnownFoodRule {
  keywords: string[];
  baseName: string;
  defaultPortion: string;
  cal: number;
  p: number;
  c: number;
  f: number;
}

const food = (
  keywords: string[],
  baseName: string,
  defaultPortion: string,
  cal: number,
  p: number,
  c: number,
  f: number,
): KnownFoodRule => ({ keywords, baseName, defaultPortion, cal, p, c, f });

export const FOOD_DATABASE: KnownFoodRule[] = [
  // Proteins & Eggs
  food(["egg", "eggs", "scrambled egg", "boiled egg", "fried egg"], "Whole Egg", "1 large (50g)", 72, 6.3, 0.4, 4.8),
  food(["egg white", "egg whites"], "Liquid Egg Whites", "100g (approx 3 whites)", 52, 11, 0.7, 0.2),
  food(
    ["chicken breast", "chicken breasts", "grilled chicken"],
    "Grilled Chicken Breast",
    "100g cooked",
    165,
    31,
    0,
    3.6,
  ),
  food(["chicken thigh", "chicken leg"], "Roasted Chicken Thigh", "1 thigh (110g)", 210, 26, 0, 11),
  food(["ground beef", "beef mince"], "Lean Ground Beef (90/10)", "100g cooked", 215, 26, 0, 12),
  food(["steak", "beef steak", "sirloin", "ribeye"], "Grass-Fed Beef Steak", "150g grilled", 290, 38, 0, 14),
  food(["salmon", "salmon fillet"], "Atlantic Salmon Fillet", "150g baked", 310, 34, 0, 18),
  food(["tuna", "canned tuna"], "Chunk Light Tuna in Water", "1 can drained (120g)", 130, 29, 0, 1),
  food(
    ["whey", "protein powder", "whey isolate", "protein shake"],
    "Whey Protein Isolate",
    "1 scoop (32g)",
    120,
    25,
    2,
    1,
  ),
  food(["tofu", "firm tofu"], "Firm Organic Tofu", "100g", 83, 10, 2, 5),
  // Carbohydrates & Grains
  food(
    ["white rice", "jasmine rice", "steamed rice", "rice"],
    "Steamed Jasmine Rice",
    "1 cup cooked (158g)",
    206,
    4.3,
    45,
    0.4,
  ),
  food(["brown rice"], "Steamed Brown Rice", "1 cup cooked (195g)", 216, 5, 45, 1.8),
  food(["garlic rice", "sinangag"], "Filipino Garlic Fried Rice", "1 cup (160g)", 240, 4.5, 46, 4.5),
  food(["bread", "toast", "sourdough", "whole wheat bread"], "Toasted Bread", "1 slice (38g)", 95, 3.5, 18, 1.2),
  food(["bagel"], "Plain Bakery Bagel", "1 whole (100g)", 275, 11, 53, 1.7),
  food(["oat", "oats", "oatmeal", "rolled oats"], "Rolled Whole Oats", "1/2 cup dry (40g)", 150, 5, 27, 2.5),
  food(["sweet potato", "kamote"], "Baked Sweet Potato", "1 medium (130g)", 112, 2, 26, 0.1),
  food(["potato", "boiled potato", "mashed potato"], "Baked Idaho Potato", "1 medium (173g)", 161, 4.3, 37, 0.2),
  food(["pasta", "spaghetti", "penne"], "Cooked Semolina Pasta", "1 cup (140g)", 220, 8, 43, 1.3),
  // Healthy Fats & Dairy
  food(["avocado"], "Fresh Hass Avocado", "1/2 avocado (100g)", 160, 2, 8.5, 14.7),
  food(["peanut butter"], "Natural Peanut Butter", "2 tbsp (32g)", 188, 8, 7, 16),
  food(["almond", "almonds"], "Whole Roasted Almonds", "1 oz / 23 nuts (28g)", 164, 6, 6, 14),
  food(["olive oil", "oil"], "Extra Virgin Olive Oil", "1 tbsp (14g)", 119, 0, 0, 13.5),
  food(["butter"], "Dairy Butter", "1 tbsp (14g)", 102, 0.1, 0, 11.5),
  food(["greek yogurt", "yogurt"], "Plain Greek Yogurt 0%", "1 cup (170g)", 100, 17, 6, 0.7),
  food(["cheese", "cheddar"], "Cheddar Cheese Slice", "1 slice (28g)", 113, 7, 0.4, 9.3),
  // Fruits & Vegetables
  food(["banana", "bananas"], "Fresh Yellow Banana", "1 medium (118g)", 105, 1.3, 27, 0.3),
  food(["apple", "apples"], "Crisp Red Apple", "1 medium (182g)", 95, 0.5, 25, 0.3),
  food(["blueberry", "blueberries", "berries"], "Fresh Blueberries", "1 cup (148g)", 84, 1.1, 21, 0.5),
  food(["broccoli"], "Steamed Fresh Broccoli", "1 cup florets (91g)", 31, 2.6, 6, 0.3),
  food(["spinach"], "Baby Spinach Leaves", "2 cups raw (60g)", 14, 1.8, 2.2, 0.2),
  // Drinks & Cafe
  food(["latte", "flat white", "cappuccino"], "Café Latte (Whole Milk)", "1 cup (350ml)", 170, 9, 14, 9),
  food(["black coffee", "americano", "espresso"], "Espresso / Americano", "1 cup", 5, 0.5, 0, 0),
  food(["whole milk", "milk"], "Fresh Whole Milk", "1 cup (240ml)", 149, 7.7, 11.7, 8),
  food(["almond milk"], "Unsweetened Almond Milk", "1 cup (240ml)", 30, 1, 1, 2.5),
  food(["orange juice"], "100% Orange Juice", "1 glass (240ml)", 112, 1.7, 26, 0.5),
  // Dishes & Popular Meals
  food(["adobo", "chicken adobo", "pork adobo"], "Filipino Style Adobo", "1 cup bowl (220g)", 380, 36, 8, 22),
  food(["sinigang"], "Pork & Veg Sinigang", "1 bowl with soup", 320, 28, 12, 18),
  food(["inasal", "chicken inasal"], "Grilled Chicken Inasal Quarter", "1 leg quarter (180g)", 290, 34, 2, 16),
  food(["pizza", "pepperoni pizza"], "Pepperoni Pizza Slice", "1 slice (107g)", 298, 12, 32, 13),
  food(["burger", "cheeseburger"], "Classic Beef Cheeseburger", "1 burger (180g)", 535, 30, 40, 28),
  food(["french fries", "fries"], "Golden French Fries", "1 medium (117g)", 365, 4, 48, 17),
];
