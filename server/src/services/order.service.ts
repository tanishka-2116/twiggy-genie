
import { randomUUID } from "node:crypto";
import { prisma } from "../utils/prisma";
import { getRestaurantById } from "./catalog.service";
import { getCart, getCartTotal } from "./cart.service";
import { validateCartSafety } from "./safety.service";

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface DeliveryLocation {
  lat: number;
  lng: number;
}

export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  items: {
    dishId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  total: number;
  etaMinutes: number;
  deliveryLocation: DeliveryLocation;
  status: OrderStatus;
  createdAt: string;
}

interface OrderConfirmation {
  userId: string;
  expiresAt: number;
  deliveryLocation: DeliveryLocation;
  cartSnapshot: string;
  total: number;
}

// Temporary confirmation storage.
// Orders themselves are stored permanently in PostgreSQL.
const confirmations = new Map<string, OrderConfirmation>();

function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}

function calculateETA(
  restaurantId: string,
  location: DeliveryLocation,
  preparationMinutes: number
): number {
  const restaurant = getRestaurantById(restaurantId);

  if (!restaurant) {
    throw new Error("Restaurant not found");
  }

  const distance = calculateDistance(
    restaurant.lat,
    restaurant.lng,
    location.lat,
    location.lng
  );

  const travelMinutes = (distance / 25) * 60;

  return Math.ceil(preparationMinutes + travelMinutes);
}

function validateDeliveryLocation(location: DeliveryLocation): void {
  if (
    !location ||
    !Number.isFinite(location.lat) ||
    !Number.isFinite(location.lng) ||
    Math.abs(location.lat) > 90 ||
    Math.abs(location.lng) > 180
  ) {
    throw new Error("Valid delivery coordinates are required");
  }
}

async function createCartSnapshot(userId: string): Promise<string> {
  const cart = await getCart(userId);

  return JSON.stringify(
    cart.items
      .map((item) => ({
        dishId: item.dish.id,
        quantity: item.quantity,
        price: item.dish.price,
      }))
      .sort((a, b) => a.dishId.localeCompare(b.dishId))
  );
}

// Validate cart, restaurant availability and dietary safety.
async function validateCart(userId: string): Promise<string> {
  const cart = await getCart(userId);

  if (cart.items.length === 0) {
    throw new Error("Your cart is empty");
  }

  const restaurantId = cart.items[0].dish.restaurant_id;

  if (
    cart.items.some(
      (item) => item.dish.restaurant_id !== restaurantId
    )
  ) {
    throw new Error("Please order from one restaurant at a time");
  }

  const restaurant = getRestaurantById(restaurantId);

  if (!restaurant) {
    throw new Error("Restaurant not found");
  }

  if (!restaurant.is_open) {
    throw new Error("This restaurant is currently closed");
  }

  // Enforce dietary and allergen safety.
  await validateCartSafety(
    userId,
    cart.items.map((item) => ({
      dishId: item.dish.id,
    }))
  );

  return restaurantId;
}

function mapOrder(order: {
  id: string;
  userId: string;
  restaurantId: string;
  total: number;
  etaMinutes: number;
  deliveryLat: number | null;
  deliveryLng: number | null;
  status: string;
  createdAt: Date;
  items: {
    dishId: string;
    dishName: string;
    price: number;
    quantity: number;
  }[];
}): Order {
  return {
    id: order.id,
    userId: order.userId,
    restaurantId: order.restaurantId,
    items: order.items.map((item) => ({
      dishId: item.dishId,
      name: item.dishName,
      price: item.price,
      quantity: item.quantity,
    })),
    total: order.total,
    etaMinutes: order.etaMinutes,
    deliveryLocation: {
      lat: order.deliveryLat ?? 0,
      lng: order.deliveryLng ?? 0,
    },
    status: order.status as OrderStatus,
    createdAt: order.createdAt.toISOString(),
  };
}

// PREVIEW ORDER
export async function previewOrder(
  userId: string,
  deliveryLocation: DeliveryLocation
) {
  validateDeliveryLocation(deliveryLocation);

  const restaurantId = await validateCart(userId);
  const cart = await getCart(userId);
  const total = await getCartTotal(userId);

  const preparationMinutes = Math.max(
    ...cart.items.map((item) => item.dish.prep_minutes)
  );

  const etaMinutes = calculateETA(
    restaurantId,
    deliveryLocation,
    preparationMinutes
  );

  const confirmationId = randomUUID();

  confirmations.set(confirmationId, {
    userId,
    expiresAt: Date.now() + 5 * 60 * 1000,
    deliveryLocation: { ...deliveryLocation },
    cartSnapshot: await createCartSnapshot(userId),
    total,
  });

  return {
    success: true,
    confirmationId,
    restaurant: getRestaurantById(restaurantId)!.name,
    items: cart.items.map((item) => ({
      dishId: item.dish.id,
      name: item.dish.name,
      price: item.dish.price,
      quantity: item.quantity,
    })),
    total,
    etaMinutes,
    expiresInMinutes: 5,
    message: "Review your order and confirm before placing it.",
  };
}

// PLACE ORDER
export async function placeOrder(
  userId: string,
  confirmationId: string
): Promise<Order> {
  if (
    typeof confirmationId !== "string" ||
    !confirmationId.trim()
  ) {
    throw new Error("A valid confirmation ID is required");
  }

  const confirmation = confirmations.get(confirmationId);

  if (!confirmation || confirmation.userId !== userId) {
    throw new Error("Invalid order confirmation");
  }

  if (Date.now() > confirmation.expiresAt) {
    confirmations.delete(confirmationId);
    throw new Error("Order confirmation has expired. Preview again.");
  }

  // Revalidate restaurant, cart and dietary safety.
  const restaurantId = await validateCart(userId);
  const cart = await getCart(userId);

  // Check that the cart has not changed since preview.
  const currentSnapshot = await createCartSnapshot(userId);
  const currentTotal = await getCartTotal(userId);

  if (
    currentSnapshot !== confirmation.cartSnapshot ||
    currentTotal !== confirmation.total
  ) {
    confirmations.delete(confirmationId);
    throw new Error("Cart changed. Please preview your order again.");
  }

  // Final safety check immediately before placement.
  await validateCartSafety(
    userId,
    cart.items.map((item) => ({
      dishId: item.dish.id,
    }))
  );

  const preparationMinutes = Math.max(
    ...cart.items.map((item) => item.dish.prep_minutes)
  );

  const etaMinutes = calculateETA(
    restaurantId,
    confirmation.deliveryLocation,
    preparationMinutes
  );

  const orderId = randomUUID();

  const createdOrder = await prisma.$transaction(async (tx) => {
    const dbCart = await tx.cart.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!dbCart) {
      throw new Error("Cart not found");
    }

    const created = await tx.order.create({
      data: {
        id: orderId,
        userId,
        restaurantId,
        total: confirmation.total,
        etaMinutes,
        deliveryLat: confirmation.deliveryLocation.lat,
        deliveryLng: confirmation.deliveryLocation.lng,
        deliveryAddress:
          `Coordinates: ${confirmation.deliveryLocation.lat}, ${confirmation.deliveryLocation.lng}`,
        confirmationId,
        items: {
          create: cart.items.map((item) => ({
            dishId: item.dish.id,
            dishName: item.dish.name,
            quantity: item.quantity,
            price: item.dish.price,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    await tx.cartItem.deleteMany({
      where: {
        cartId: dbCart.id,
      },
    });

    return created;
  });

  // Consume confirmation after successful order creation.
  confirmations.delete(confirmationId);

  return mapOrder(createdOrder);
}

// TRACK ORDER
export async function trackOrder(
  userId: string,
  orderId: string
): Promise<Order> {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId,
    },
    include: {
      items: true,
    },
  });

  if (!order) {
    throw new Error("Order not found");
  }

  return mapOrder(order);
}

// CANCEL ORDER
export async function cancelOrder(
  userId: string,
  orderId: string
): Promise<Order> {
  const order = await trackOrder(userId, orderId);

  if (
    order.status === "OUT_FOR_DELIVERY" ||
    order.status === "DELIVERED" ||
    order.status === "CANCELLED"
  ) {
    throw new Error("This order cannot be cancelled");
  }

  const updated = await prisma.order.update({
    where: {
      id: orderId,
    },
    data: {
      status: "CANCELLED",
    },
    include: {
      items: true,
    },
  });

  return mapOrder(updated);
}

// ADVANCE ORDER STATUS
export async function advanceOrderStatus(
  orderId: string
): Promise<Order> {
  const order = await prisma.order.findUnique({
    where: {
      id: orderId,
    },
    include: {
      items: true,
    },
  });

  if (!order) {
    throw new Error("Order not found");
  }

  const statusFlow: OrderStatus[] = [
    "PLACED",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ];

  const currentIndex = statusFlow.indexOf(
    order.status as OrderStatus
  );

  if (currentIndex === -1 || currentIndex === statusFlow.length - 1) {
    throw new Error("Order cannot advance further");
  }

  const updated = await prisma.order.update({
    where: {
      id: orderId,
    },
    data: {
      status: statusFlow[currentIndex + 1],
    },
    include: {
      items: true,
    },
  });

  return mapOrder(updated);
}

// GET USER ORDER HISTORY
export async function getUserOrders(
  userId: string
): Promise<Order[]> {
  const orders = await prisma.order.findMany({
    where: {
      userId,
    },
    include: {
      items: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return orders.map(mapOrder);
}
