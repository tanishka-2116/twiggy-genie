
import { Router } from "express";

import {
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
  advanceOrderStatus,
} from "../services/order.service";

import {
  authenticateToken,
  AuthRequest,
} from "../middleware/auth.middleware";

const router = Router();

// All order routes require JWT authentication
router.use(authenticateToken);

// Safely read Express route parameters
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

// 1. Preview an order
// POST /api/orders/preview
router.post("/preview", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { lat, lng } = req.body;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    const preview = await previewOrder(userId, { lat, lng });

    return res.status(200).json({
      ...preview,
      success: true,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to preview order",
    });
  }
});

// 2. Place an order using confirmation ID
// POST /api/orders/place
router.post("/place", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { confirmationId } = req.body;

    if (
      typeof confirmationId !== "string" ||
      !confirmationId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Confirmation ID is required",
      });
    }

    const order = await placeOrder(
      userId,
      confirmationId.trim()
    );

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to place order",
    });
  }
});

// 3. Track an order
// GET /api/orders/:orderId
router.get("/:orderId", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const orderId = getParam(req.params.orderId);

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Valid order ID is required",
      });
    }

    const order = await trackOrder(userId, orderId);

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Order not found",
    });
  }
});

// 4. Cancel an order
// PATCH /api/orders/:orderId/cancel
router.patch("/:orderId/cancel", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const orderId = getParam(req.params.orderId);

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Valid order ID is required",
      });
    }

    await trackOrder(userId, orderId);

    const order = await cancelOrder(userId, orderId);

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to cancel order",
    });
  }
});

// 5. Advance order status (development simulator)
// PATCH /api/orders/:orderId/advance
router.patch("/:orderId/advance", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const orderId = getParam(req.params.orderId);

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Valid order ID is required",
      });
    }

    await trackOrder(userId, orderId);

    const order = await advanceOrderStatus(orderId);

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to update order status",
    });
  }
});

export default router;

