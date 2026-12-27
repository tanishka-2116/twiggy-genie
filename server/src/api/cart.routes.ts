
import { Router } from "express";

import {
  getCart,
  addToCart,
  removeFromCart,
  getCartTotal,
} from "../services/cart.service";

import {
  authenticateToken,
  AuthRequest,
} from "../middleware/auth.middleware";

const router = Router();

// All cart endpoints require authentication
router.use(authenticateToken);

// Safely read route parameters
function getParam(value: string | string[]): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (
    Array.isArray(value) &&
    typeof value[0] === "string" &&
    value[0].trim()
  ) {
    return value[0].trim();
  }

  return null;
}

// GET /api/cart
router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const cart = await getCart(userId);
    const total = await getCartTotal(userId);

    return res.status(200).json({
      success: true,
      cart,
      total,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to retrieve cart",
    });
  }
});

// POST /api/cart/items
router.post("/items", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { dishId, quantity } = req.body;

    if (
      typeof dishId !== "string" ||
      !dishId.trim() ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid dish ID and quantity between 1 and 50",
      });
    }

    const cart = await addToCart(
      userId,
      dishId.trim(),
      quantity
    );

    const total = await getCartTotal(userId);

    return res.status(200).json({
      success: true,
      message: "Item added to cart",
      cart,
      total,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to add item",
    });
  }
});

// DELETE /api/cart/items/:dishId
router.delete("/items/:dishId", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const dishId = getParam(req.params.dishId);

    if (!dishId) {
      return res.status(400).json({
        success: false,
        message: "Invalid dish ID",
      });
    }

    const cart = await removeFromCart(userId, dishId);
    const total = await getCartTotal(userId);

    return res.status(200).json({
      success: true,
      message: "Item removed from cart",
      cart,
      total,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to remove item",
    });
  }
});

export default router;
