
import { prisma } from "../utils/prisma";
import { getDishById, type Dish } from "./catalog.service";

export type UserDiet =
  | "VEG"
  | "JAIN"
  | "EGGETARIAN"
  | "NONVEG";

export interface SafetyProfile {
  diet: UserDiet;
  allergens: string[];
}

export interface SafetyResult {
  safe: boolean;
  violations: string[];
}

// Normalize text before comparing allergen names
function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Check whether a dish matches the user's diet
function checkDiet(dish: Dish, diet: UserDiet): string[] {
  const violations: string[] = [];

  switch (diet) {
    case "VEG":
      if (dish.veg_type !== "veg") {
        violations.push("This dish does not meet your vegetarian preference.");
      }
      break;

    case "JAIN":
      if (dish.veg_type !== "veg" || !dish.jain_friendly) {
        violations.push("This dish is not marked as Jain-friendly.");
      }
      break;

    case "EGGETARIAN":
      if (dish.veg_type === "nonveg") {
        violations.push("This dish does not meet your eggetarian preference.");
      }
      break;

    case "NONVEG":
      // Non-vegetarian users may choose any dish category.
      break;
  }

  return violations;
}

// Check allergens against the dish's dataset information
function checkAllergens(
  dish: Dish,
  allergens: string[]
): string[] {
  const violations: string[] = [];

  const dishAllergens = dish.allergens.map(normalize);

  for (const allergen of allergens) {
    const normalizedAllergen = normalize(allergen);

    if (!normalizedAllergen) continue;

    const matched = dishAllergens.some(
      (dishAllergen) =>
        dishAllergen === normalizedAllergen ||
        dishAllergen.includes(normalizedAllergen) ||
        normalizedAllergen.includes(dishAllergen)
    );

    if (matched) {
      violations.push(
        `This dish contains or may contain your declared allergen: ${allergen}.`
      );
    }
  }

  return violations;
}

// Validate a dish against a supplied profile
export function validateDishSafety(
  dish: Dish,
  profile: SafetyProfile
): SafetyResult {
  const violations = [
    ...checkDiet(dish, profile.diet),
    ...checkAllergens(dish, profile.allergens),
  ];

  return {
    safe: violations.length === 0,
    violations,
  };
}

// Load the user's saved profile and validate a dish
export async function validateUserDish(
  userId: string,
  dishId: string
): Promise<SafetyResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      diet: true,
      allergens: true,
    },
  });

  if (!user) {
    throw new Error("User profile not found.");
  }

  const dish = getDishById(dishId);

  if (!dish) {
    throw new Error("Dish not found.");
  }

  const result = validateDishSafety(dish, {
    diet: user.diet as UserDiet,
    allergens: user.allergens,
  });

  if (!result.safe) {
    throw new Error(result.violations.join(" "));
  }

  return result;
}

// Validate every dish before order placement
export async function validateCartSafety(
  userId: string,
  items: Array<{ dishId: string }>
): Promise<void> {
  for (const item of items) {
    await validateUserDish(userId, item.dishId);
  }
}
