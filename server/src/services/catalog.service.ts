import { readFileSync } from "node:fs";
import { join } from "node:path";

// Restaurant data structure
export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

// Dish data structure
export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: "veg" | "egg" | "nonveg";
  jain_friendly: boolean;
  spice_level: string;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

// Load restaurant and dish data
const restaurants: Restaurant[] = JSON.parse(
  readFileSync(
    join(process.cwd(), "../dataset/restaurants.json"),
    "utf-8"
  )
);

const dishes: Dish[] = JSON.parse(
  readFileSync(
    join(process.cwd(), "../dataset/dishes.json"),
    "utf-8"
  )
);

// Search restaurants by city
export function searchRestaurants(city?: string): Restaurant[] {
  if (!city) return restaurants;

  return restaurants.filter(
    (restaurant) =>
      restaurant.city.toLowerCase() === city.toLowerCase()
  );
}

// Find a restaurant by ID
export function getRestaurantById(
  id: string
): Restaurant | undefined {
  return restaurants.find(
    (restaurant) => restaurant.id === id
  );
}

// Get menu for a particular restaurant
export function getMenu(restaurantId: string): Dish[] {
  return dishes.filter(
    (dish) => dish.restaurant_id === restaurantId
  );
}
// Find a dish using its unique ID
export function getDishById(id: string): Dish | undefined {
  return dishes.find((dish) => dish.id === id);
} 
// Get catalogue statistics
export function getCatalogStats() {
  return {
    totalRestaurants: restaurants.length,
    totalDishes: dishes.length,
  };
}
