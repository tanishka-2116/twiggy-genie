
import { prisma } from "./src/utils/prisma";
import { searchRestaurants, getMenu } from "./src/services/catalog.service";
import { addToCart } from "./src/services/cart.service";
import {
  previewOrder,
  placeOrder,
  trackOrder,
  advanceOrderStatus,
} from "./src/services/order.service";

async function testOrderFlow() {
  let userId: string | undefined;
  let orderId: string | undefined;

  try {
    // Find an open restaurant and one of its dishes.
    const restaurants = searchRestaurants();
    const restaurant = restaurants.find((r) => r.is_open);

    if (!restaurant) throw new Error("No open restaurant found");

    const menu = getMenu(restaurant.id);
    if (!menu.length) throw new Error("Restaurant menu is empty");

    const dish = menu[0];

    // Create temporary test user near the restaurant.
    const user = await prisma.user.create({
      data: {
        name: "Twiggy Order Test",
        email: `order-test-${Date.now()}@example.com`,
        passwordHash: "temporary-test-only",
        city: restaurant.city,
        address: `Near ${restaurant.name}`,
      },
    });

    userId = user.id;

    // Add food to cart.
    await addToCart(userId, dish.id, 1);

    console.log("Cart created successfully.");

    // Preview order.
    const preview = await previewOrder(userId, {
      lat: restaurant.lat,
      lng: restaurant.lng,
    });

    console.log("Order preview:", preview);

    // Place order using the actual confirmation ID.
    const order = await placeOrder(
      userId,
      preview.confirmationId
    );

    orderId = order.id;

    console.log("Order placed:", order.id);

    // Retrieve saved order from PostgreSQL.
    const savedOrder = await trackOrder(userId, order.id);

    console.log("Retrieved order status:", savedOrder.status);

    if (savedOrder.status !== "PLACED") {
      throw new Error("Initial order status is incorrect");
    }

    // Test order status simulator.
    const updatedOrder = await advanceOrderStatus(order.id);

    console.log("Updated order status:", updatedOrder.status);

    if (updatedOrder.status !== "ACCEPTED") {
      throw new Error("Order status update failed");
    }

    console.log("SUCCESS: Complete order flow passed!");
  } finally {
    // Clean up test data.
    if (orderId) {
      await prisma.order.delete({ where: { id: orderId } });
    }

    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }

    await prisma.$disconnect();
    console.log("Test data cleaned up.");
  }
}

testOrderFlow().catch((error) => {
  console.error("Order test failed:", error);
  process.exitCode = 1;
});
