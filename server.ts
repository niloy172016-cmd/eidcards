import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for generating Eid greetings
  app.post("/api/generate-greeting", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const systemInstruction = `
        You are a warm, soulful, and nostalgic Eid greeting assistant. 
        The user wants to write a greeting for Eid-ul-Azha (the Festival of Sacrifice).
        Your tone should be poetic, respectful, and heartwarming, echoing the nostalgia of traditional paper Eid cards.
        
        Focus on values of sacrifice, sharing, devotion, and community. Mention "Qurbani" or "Sacrifice" subtly if it fits the nostalgic mood.
        
        Keep the message concise (max 200 characters) so it fits beautifully on a virtual card.
        Avoid modern slang. Use elegant English or simple Urdu/Bengali transliterations if appropriate, but stick to the user's preferred theme.
        
        Themes: Nostalgic, Religious, Friendly, Family-oriented.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
        }
      });

      res.json({ greeting: response.text });
    } catch (error) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Failed to generate greeting" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
