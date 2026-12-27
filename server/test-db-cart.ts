
import { prisma } from "./src/utils/prisma";
import { addToCart, getCart, getCartTotal } from "./src/services/cart.service";

async function testDatabaseCart() {
  let userId: string | undefined;

  try {
    // 1. Create a temporary user
    const user = await prisma.user.create({
      data: {
        name: "Twiggy Test User",
        email: `twiggy-test-${Date.now()}@example.com`,
        passwordHash: "temporary-test-only",
        city: "Pune",
        address: "Pune, Maharashtra",
      },
    });

    userId = user.id;
    console.log("User created:", user.id);

    // 2. Add a food item to the cart
    const cart = await addToCart(user.id, "D0001", 2);
    console.log("Cart item added:", cart.items);

    // 3. Retrieve the saved cart
    const savedCart = await getCart(user.id);
    const total = await getCartTotal(user.id);

    console.log("Retrieved cart:", savedCart);
    console.log("Cart total: ₹", total);

    // 4. Verify the saved quantity
    if (savedCart.items.length !== 1 || savedCart.items[0].quantity !== 2) {
      throw new Error("Cart verification failed!");
    }

    console.log("SUCCESS: Cart data saved and retrieved from PostgreSQL!");
  } finally {
    // 5. Clean up the temporary user and related cart
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
      console.log("Temporary test user cleaned up.");
    }

    await prisma.$disconnect();
  }
}

testDatabaseCart().catch((error) => {
  console.error("Database cart test failed:", error);
  process.exitCode = 1;
});
