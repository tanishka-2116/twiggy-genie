
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

import {
  searchRestaurants,
  getMenu,
  getRestaurantById,
} from "../services/catalog.service";

import {
  addToCart,
  getCart,
  removeFromCart,
  getCartTotal,
} from "../services/cart.service";

import {
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
} from "../services/order.service";

function createMcpServer(userId: string) {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0",
  });

  server.registerTool(
    "search_restaurants",
    {
      description: "Search restaurants by city.",
      inputSchema: {
        city: z.string().optional(),
      },
    },
    async ({ city }) => {
      const restaurants = searchRestaurants(city);
      return {
        content: [{ type: "text", text: JSON.stringify(restaurants) }],
      };
    }
  );

  server.registerTool(
    "get_menu",
    {
      description: "Get the menu for a restaurant.",
      inputSchema: {
        restaurantId: z.string(),
      },
    },
    async ({ restaurantId }) => {
      const restaurant = getRestaurantById(restaurantId);
      if (!restaurant) {
        throw new Error("Restaurant not found");
      }

      const menu = getMenu(restaurantId);
      return {
        content: [{ type: "text", text: JSON.stringify(menu) }],
      };
    }
  );

  server.registerTool(
    "add_to_cart",
    {
      description: "Add a dish to the authenticated user's cart. Dietary and allergen restrictions are enforced.",
      inputSchema: {
        dishId: z.string(),
        quantity: z.number().int().min(1).max(50),
      },
    },
    async ({ dishId, quantity }) => {
      const cart = await addToCart(userId, dishId, quantity);
      return {
        content: [{ type: "text", text: JSON.stringify(cart) }],
      };
    }
  );

  server.registerTool(
    "view_cart",
    {
      description: "View the authenticated user's cart and total.",
      inputSchema: {},
    },
    async () => {
      const cart = await getCart(userId);
      const total = await getCartTotal(userId);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ ...cart, total }),
        }],
      };
    }
  );

  server.registerTool(
    "preview_order",
    {
      description: "Preview the cart and calculate delivery ETA. The user must review this preview before placing an order.",
      inputSchema: {
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      },
    },
    async ({ lat, lng }) => {
      const preview = await previewOrder(userId, { lat, lng });
      return {
        content: [{ type: "text", text: JSON.stringify(preview) }],
      };
    }
  );

  server.registerTool(
    "place_order",
    {
      description: "Place an order only with a valid confirmation ID from a recent preview and after explicit user approval.",
      inputSchema: {
        confirmationId: z.string().uuid(),
      },
    },
    async ({ confirmationId }) => {
      const order = await placeOrder(userId, confirmationId);
      return {
        content: [{ type: "text", text: JSON.stringify(order) }],
      };
    }
  );

  server.registerTool(
    "track_order",
    {
      description: "Track an order belonging to the authenticated user.",
      inputSchema: {
        orderId: z.string(),
      },
    },
    async ({ orderId }) => {
      const order = await trackOrder(userId, orderId);
      return {
        content: [{ type: "text", text: JSON.stringify(order) }],
      };
    }
  );

  server.registerTool(
    "cancel_order",
    {
      description: "Cancel an eligible order belonging to the authenticated user.",
      inputSchema: {
        orderId: z.string(),
      },
    },
    async ({ orderId }) => {
      const order = await cancelOrder(userId, orderId);
      return {
        content: [{ type: "text", text: JSON.stringify(order) }],
      };
    }
  );

  return server;
}

export async function handleMcpRequest(
  req: any,
  res: any,
  userId: string
) {
  const server = createMcpServer(userId);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
