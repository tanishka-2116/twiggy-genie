
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Extended Express request containing the authenticated user's ID
export interface AuthRequest extends Request {
  userId?: string;
}

// JWT authentication middleware
export function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const secret = process.env.JWT_SECRET;

  // Check server configuration
  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Server authentication configuration error",
    });
  }

  // Read authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is required",
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is empty",
    });
  }

  try {
    // Verify JWT token
    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      !decoded.userId
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    // Attach authenticated user ID to request
    req.userId = decoded.userId;

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
}
