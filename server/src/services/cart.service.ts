
import { prisma } from "../utils/prisma";
import { getDishById, type Dish } from "./catalog.service";
import { validateUserDish } from "./safety.service";

export interface CartItem {
  dish: Dish;
  quantity: number;
}

export interface Cart {
  userId: string;
  items: CartItem[];
}

// Get the user's cart
export async function getCart(userId: string): Promise<Cart> {
  const cart = await prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: { items: true },
  });

  return {
    userId,
    items: cart.items.map((item) => {
      const dish = getDishById(item.dishId);

      if (!dish) {
        throw new Error(`Dish ${item.dishId} not found`);
      }

      return {
        dish,
        quantity: item.quantity,
      };
    }),
  };
}

// Add an item only after checking the user's dietary profile
export async function addToCart(
  userId: string,
  dishId: string,
  quantity: number
): Promise<Cart> {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 50
  ) {
    throw new Error("Quantity must be between 1 and 50");
  }

  const dish = getDishById(dishId);

  if (!dish) {
    throw new Error("Dish not found");
  }

  // Backend-enforced dietary and allergen validation
  await validateUserDish(userId, dishId);

  const cart = await prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_dishId: {
        cartId: cart.id,
        dishId,
      },
    },
  });

  if (existingItem && existingItem.quantity + quantity > 50) {
    throw new Error("Maximum quantity of 50 per dish exceeded");
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_dishId: {
        cartId: cart.id,
        dishId,
      },
    },
    create: {
      cartId: cart.id,
      dishId,
      quantity,
    },
    update: {
      quantity: {
        increment: quantity,
      },
    },
  });

  return getCart(userId);
}

// Calculate cart total
export async function getCartTotal(userId: string): Promise<number> {
  const cart = await getCart(userId);

  return cart.items.reduce(
    (total, item) => total + item.dish.price * item.quantity,
    0
  );
}

// Remove an item from the cart
export async function removeFromCart(
  userId: string,
  dishId: string
): Promise<Cart> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
  });

  if (cart) {
    await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        dishId,
      },
    });
  }

  return getCart(userId);
}
