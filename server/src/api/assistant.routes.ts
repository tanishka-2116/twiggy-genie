
import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { authenticateToken, AuthRequest } from "../middleware/auth.middleware";

const router = Router();

router.post("/chat", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const message = req.body.message;

    if (!message || typeof message !== "string") {
      res.status(400).json({ success: false, message: "Message is required" });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      res.status(500).json({ success: false, message: "Gemini API key is not configured" });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: message }],
        },
      ],
      config: {
        systemInstruction: `
You are Twiggy Genie, a friendly AI food ordering assistant.
Help users discover restaurants, explore menus and manage food orders.
Ask clarifying questions when details are missing.
Never claim an order has been placed unless the backend confirms it.
Never place an order without the user's explicit approval.
For now, do not invent restaurant, menu, price or order information.
        `,
      },
    });

    res.json({
      success: true,
      reply: response.text || "Sorry, I couldn't generate a response.",
    });
  } catch (error) {
    console.error("Gemini chat error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to process your message",
    });
  }
});

export default router;
