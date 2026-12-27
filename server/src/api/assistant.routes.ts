
import { Router } from "express";
import { authenticateToken, AuthRequest } from "../middleware/auth.middleware";
import {
  searchRestaurants,
  getMenu,
  getRestaurantById,
} from "../services/catalog.service";

const router = Router();

router.post("/chat", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const message = req.body.message;

    if (!message || typeof message !== "string") {
      res.status(400).json({
        success: false,
        message: "Message is required",
      });
      return;
    }

    const text = message.toLowerCase();

    // Real restaurant discovery
    if (
      text.includes("food") ||
      text.includes("restaurant") ||
      text.includes("veg") ||
      text.includes("menu") ||
      text.includes("pune")
    ) {
      const cityMatch = message.match(/\bin\s+([a-zA-Z\s]+?)(?:\?|$)/i);
      const city = cityMatch?.[1]?.trim() || "Pune";

      const restaurants = searchRestaurants(city);

      if (restaurants.length === 0) {
        res.json({
          success: true,
          reply: `Sorry, I couldn't find restaurants in ${city}. Try another city.`,
        });
        return;
      }

      const vegetarianOnly =
        text.includes("veg") || text.includes("vegetarian");

      const results = restaurants.slice(0, 8).map((restaurant) => {
        const menu = getMenu(restaurant.id);
        const dishes = vegetarianOnly
          ? menu.filter((dish) => dish.veg_type === "veg")
          : menu;

        return {
          restaurant: restaurant.name,
          cuisine: restaurant.cuisine,
          rating: restaurant.rating,
          dishes: dishes.slice(0, 3).map((dish) =>
            `${dish.name} - ₹${dish.price}`
          ),
        };
      });

      const reply = results
        .filter((item) => item.dishes.length > 0)
        .map((item) =>
          `🍽️ ${item.restaurant}\nCuisine: ${item.cuisine}\nRating: ${item.rating}\nMenu:\n${item.dishes.join("\n")}`
        )
        .join("\n\n");

      res.json({
        success: true,
        reply: reply || `No matching dishes found in ${city}.`,
      });
      return;
    }

    res.json({
      success: true,
      reply: "Hi! I'm Twiggy Genie 🌿 I can help you discover restaurants, explore vegetarian food and view menus. Try asking: Find veg food in Pune.",
    });
  } catch (error) {
    console.error("Assistant error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to process your message",
    });
  }
});

export default router;
