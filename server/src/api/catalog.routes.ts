
import { Router } from "express";
import {
  searchRestaurants,
  getRestaurantById,
  getMenu,
  getCatalogStats,
} from "../services/catalog.service";

const router = Router();

// GET /api/catalog/stats
router.get("/stats", (_req, res) => {
  res.json(getCatalogStats());
});

// GET /api/catalog/restaurants?city=Pune
router.get("/restaurants", (req, res) => {
  const city =
    typeof req.query.city === "string"
      ? req.query.city
      : undefined;

  const results = searchRestaurants(city);

  res.json({
    success: true,
    count: results.length,
    restaurants: results,
  });
});

// GET /api/catalog/restaurants/:id
router.get("/restaurants/:id", (req, res) => {
  const restaurant = getRestaurantById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: "Restaurant not found",
    });
  }

  res.json(restaurant);
});

// GET /api/catalog/restaurants/:id/menu
router.get("/restaurants/:id/menu", (req, res) => {
  const restaurant = getRestaurantById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: "Restaurant not found",
    });
  }

  res.json(getMenu(req.params.id));
});

export default router;
