
import "dotenv/config";
import express from "express";
import cors from "cors";

import { authenticateToken, AuthRequest } from "./middleware/auth.middleware";
import { handleMcpRequest } from "./mcp/server";

import assistantRouter from "./api/assistant.routes";
import catalogRouter from "./api/catalog.routes";
import cartRouter from "./api/cart.routes";
import orderRouter from "./api/order.routes";
import authRouter from "./api/auth.routes";

const app = express();
const PORT = 4000;

app.use(
  cors({
    origin: "https://jubilant-succotash-x576xg649g472p7x9-3000.app.github.dev",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Twiggy Genie backend is running!",
    service: "Twiggy Genie API",
    status: "healthy",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/catalog", catalogRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", orderRouter);
app.use("/api/assistant", assistantRouter);

app.post("/mcp", authenticateToken, async (req: AuthRequest, res) => {
  try {
    await handleMcpRequest(req, res, req.userId!);
  } catch (error) {
    console.error("MCP request failed:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "MCP request failed",
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Twiggy Genie API running on port ${PORT}`);
});
