# Twiggy Genie — System Architecture

## 1. Architecture Overview

Twiggy Genie uses a layered architecture consisting of a Next.js frontend, Express backend, service layer, PostgreSQL database and MCP server.

```mermaid
flowchart TD
    U[User] --> W[Next.js Web Application]
    W -->|HTTP /api| A[Express REST API]
    A --> AUTH[Authentication Middleware]
    A --> C[Catalog Service]
    A --> CART[Cart Service]
    A --> O[Order Service]
    A --> AI[Assistant Route]
    C --> DATA[Restaurant and Dish Dataset]
    CART --> DB[(PostgreSQL)]
    O --> DB
    AUTH --> DB
    MCP[MCP Server] --> C
    MCP --> CART
    MCP --> O
    AI -. Gemini SDK dependency .-> G[Google Gemini]
```

**Important:** The current assistant discovery flow is catalog-backed. The diagram shows the Gemini dependency and MCP server as separate integration components; it does not imply that complete Gemini-to-MCP orchestration is already working.

## 2. Main Components

### Frontend
- Built using Next.js, React and TypeScript.
- Provides the user-facing assistant interface.
- Communicates with the backend through `/api` routes.
- Uses a Next.js rewrite to proxy API requests to the backend.

### Backend
- Express application written in TypeScript.
- Handles authentication, catalog, cart, order and assistant routes.
- Uses middleware for authenticated requests.
- Delegates business operations to service modules.

### Catalog Service
- Searches restaurants by city.
- Retrieves restaurant information.
- Retrieves menus and dish information.
- Uses the supplied restaurant and dish dataset.

### Cart Service
- Adds dishes to a user's cart.
- Retrieves cart contents.
- Calculates cart totals.
- Removes dishes from the cart.

### Order Service
- Generates order previews.
- Calculates delivery estimates.
- Places orders using confirmation IDs.
- Tracks and cancels eligible orders.

### MCP Server
Uses the Model Context Protocol SDK and Zod input validation. Each MCP server instance is associated with an authenticated user ID.

Registered tools:
- `search_restaurants`
- `get_menu`
- `add_to_cart`
- `view_cart`
- `preview_order`
- `place_order`
- `track_order`
- `cancel_order`

## 3. Data Model

The PostgreSQL database is managed through Prisma.

```mermaid
erDiagram
    User ||--o| Cart : owns
    Cart ||--o{ CartItem : contains
    User ||--o{ Order : places
    Order ||--o{ OrderItem : contains

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        string phone
        string city
        string address
        enum diet
        string[] allergens
        int defaultBudget
    }

    Cart {
        string id PK
        string userId FK
    }

    CartItem {
        string id PK
        string cartId FK
        string dishId
        int quantity
    }

    Order {
        string id PK
        string userId FK
        string restaurantId
        enum status
        float total
        int etaMinutes
        string confirmationId UK
    }

    OrderItem {
        string id PK
        string orderId FK
        string dishId
        string dishName
        int quantity
        float price
    }
```

### Relationships
- A user can have one cart.
- A cart can contain multiple cart items.
- A user can place multiple orders.
- An order can contain multiple order items.
- Cart items are unique by cart and dish.
- Order confirmation IDs are unique.

### Enumerations

**DietType**
- `VEG`
- `JAIN`
- `EGGETARIAN`
- `NONVEG`

**OrderStatus**
- `PLACED`
- `ACCEPTED`
- `PREPARING`
- `OUT_FOR_DELIVERY`
- `DELIVERED`
- `CANCELLED`

## 4. API Design

REST API groups:

| Base route | Responsibility |
|---|---|
| `/api/auth` | Registration and login |
| `/api/catalog` | Restaurant and menu discovery |
| `/api/cart` | Cart operations |
| `/api/orders` | Order lifecycle |
| `/api/assistant` | Assistant interaction |

## 5. Security and Validation

- Passwords are hashed using bcryptjs.
- JWT is used for authentication.
- MCP inputs are validated using Zod.
- Cart and order operations use the authenticated user's ID.
- Order placement requires a valid confirmation ID.
- Order preview is intended to be reviewed before placement.
- Delivery latitude and longitude have geographic range validation.

## 6. Design Trade-offs

| Decision | Reason / Trade-off |
|---|---|
| Next.js frontend | Provides a modern React application structure. |
| Express backend | Keeps API and business logic separate from the frontend. |
| PostgreSQL | Supports relational user, cart and order data. |
| Prisma ORM | Provides typed database access and schema management. |
| Dataset-backed catalog | Enables predictable restaurant and menu discovery without depending on an external restaurant API. |
| MCP tools | Exposes structured capabilities to compatible AI clients. |
| Zod validation | Validates tool inputs before service operations. |
| Separate services | Keeps catalog, cart and order logic modular. |

## 7. Current Limitations

- Full conversational Gemini-to-MCP orchestration is not yet verified.
- Restaurant discovery in the current live assistant is catalog-backed.
- Production deployment and persistent public backend availability need further validation.
- Automated end-to-end evaluation is a future improvement.

## 8. Future Scope

- Complete MCP tool orchestration through the assistant.
- Add conversational checkout and order tracking.
- Improve personalized recommendations.
- Expand automated tests and evaluation coverage.
- Deploy scalable production infrastructure.
