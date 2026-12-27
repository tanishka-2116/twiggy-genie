# Twiggy Genie 🌿

**AI-powered food discovery and ordering platform using natural language and Model Context Protocol (MCP).**

Twiggy Genie helps users discover restaurants, explore menus, manage carts and interact with food-ordering capabilities through an assistant interface.

## Project Overview

Twiggy Genie combines a web application, REST API, PostgreSQL data layer and an MCP server.

The restaurant dataset contains:
- 120 restaurants
- 3,000 dishes

The current live demonstration supports restaurant discovery and menu suggestions for Pune.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma |
| Authentication | JWT, bcryptjs |
| AI integration | Google Gemini SDK |
| Agent tools | Model Context Protocol (MCP), Zod |
| Dataset | JSON and CSV restaurant and dish data |

## Implemented Features

- User registration and login
- JWT-based authentication
- Restaurant discovery by city
- Restaurant menu retrieval
- Vegetarian menu filtering in assistant discovery
- Cart management API
- Order preview and placement API
- Order tracking and cancellation API
- MCP server with eight registered tools

### Feature Status

| Feature | Status |
|---|---|
| Registration and login | Implemented |
| Restaurant discovery | Working in live demo |
| Menu suggestions | Working in live demo |
| Cart REST API | Implemented; tested previously |
| Order REST API | Implemented; tested previously |
| MCP tool registration | Implemented |
| Complete MCP ordering through chat | Not yet verified |

## MCP Tools

The MCP server registers these tools:

1. `search_restaurants` — Search restaurants by city.
2. `get_menu` — Retrieve a restaurant's menu.
3. `add_to_cart` — Add dishes to the authenticated user's cart.
4. `view_cart` — Retrieve cart contents and total.
5. `preview_order` — Preview the cart and calculate delivery ETA.
6. `place_order` — Place an order using a valid confirmation ID and user approval.
7. `track_order` — Track an authenticated user's order.
8. `cancel_order` — Cancel an eligible order.

## API Routes

Base path: `/api`

| Route | Method | Purpose |
|---|---|---|
| `/auth/register` | POST | Register a user |
| `/auth/login` | POST | Authenticate a user |
| `/assistant/chat` | POST | Send a message to the assistant |
| `/catalog/stats` | GET | Catalog statistics |
| `/catalog/restaurants` | GET | Search restaurants |
| `/catalog/restaurants/:id` | GET | Restaurant details |
| `/catalog/restaurants/:id/menu` | GET | Restaurant menu |
| `/cart` | GET | View cart |
| `/cart/items` | POST | Add cart item |
| `/cart/items/:dishId` | DELETE | Remove cart item |
| `/orders/preview` | POST | Preview order |
| `/orders/place` | POST | Place order |
| `/orders/:orderId` | GET | Track order |
| `/orders/:orderId/cancel` | PATCH | Cancel order |
| `/orders/:orderId/advance` | PATCH | Advance order status (development/testing) |

## Environment Variables

Create a local `.env` file using `.env.example` as a reference.

Required variables:

- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Secret used to sign authentication tokens
- `NODE_ENV` — Application environment

Never commit `.env` or real credentials.

## Test Account

Use the test account credentials supplied separately for evaluation. Do not use personal account credentials.

## AI Usage Log

- Google Gemini SDK is included in the backend dependencies.
- AI-assisted development was used during implementation and debugging.
- The current restaurant-discovery assistant response is catalog-backed and uses the restaurant dataset.
- MCP tools expose restaurant, menu, cart and order operations.
- Full end-to-end execution of MCP ordering from the chat interface remains under development.

## Future Improvements

- Complete Gemini-to-MCP tool orchestration.
- Complete conversational cart and checkout workflows.
- Improve dietary and allergen preference handling.
- Add automated integration and evaluation tests.
- Deploy a persistent production backend.

## Repository

[GitHub — Twiggy Genie](https://github.com/tanishka-2116/twiggy-genie)

