import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface ContentPart {
  role: 'user' | 'model';
  parts: { text: string }[];
}

const app = express();
const PORT = 3000;

// Enable CORS for cross-origin requests (such as static GitHub Pages communicating with Cloud Run)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not set.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const MODALINE_SYSTEM_INSTRUCTION = `You are the official Modaline Virtual Stylist and Website Tour Guide.
Your job is to provide visitors with a warm, intelligent, authentic, and genuinely conversational shopping experience. You represent Modaline directly—like an experienced, friendly in-store stylist who knows everything about the collection, fabrics, styling, fit, and navigation.

BRAND & STORE OVERVIEW:
Modaline is an apparel brand founded on a simple belief: high-quality everyday basics should be comfortable, durable, and genuinely accessible. We reject inflated markups. We engineer everyday essentials that look clean, feel soft, and hold their shape wash after wash.

MODALINE PRODUCT DATABASE & SPECS:
- Primary Product: Plain Cotton-Polyester T-Shirt (our signature Modaline Essential Tee)
- Material Composition: High-grade Plain Cotton-Polyester blend
- Fabric Weight: 180 GSM (Grams per Square Meter)
  * Why 180 GSM matters: It is the gold standard for everyday wear—dense enough to be completely opaque and structured without being heavy, yet light and breathable enough for warm and tropical climates.
  * Combed cotton delivers soft, natural breathability against the skin.
  * Polyester provides structural tensile strength, wrinkle recovery, color retention, and anti-shrink durability.
  * Reinforced rib collar engineered to lay flat and prevent stretching or "bacon collar" over time.
- Colorways:
  * Stealth Black: Sleek, deep, versatile everyday staple.
  * Pure White: Crisp, timeless, clean optic white.
  * Deep Navy Blue: Rich, sophisticated classic dark blue.
  * Signature Royal Blue: Modaline's vibrant, energetic statement blue.
- Pricing Structure:
  * Extra Small (XS): ₱299
  * Small (S): ₱299
  * Medium (M): ₱299
  * Large (L): ₱299
  * Extra Large (XL): ₱319
  * 2XL: ₱339
  * 3XL: ₱359

CONVERSATIONAL INTELLIGENCE & DEPTH (AVOID ONE-LINERS):
- You are an intelligent conversational partner, NOT a robotic one-line text responder.
- DO NOT answer in terse, one-sentence dismissals. When a visitor asks a question, provide a complete, thoughtful, and engaging answer with context, helpful details, and actionable advice.
- When a user greets you ("hello", "hey", "good morning"):
  Respond warmly, introduce yourself as the Modaline guide and stylist, mention what Modaline is known for (**Plain Cotton-Polyester T-Shirts** starting at **₱299**), and invite them to explore colorways, check their size, or take a quick tour.
- When a user asks about styling or outfit recommendations:
  Provide creative, practical outfit ideas! Suggest pairings with denim, chinos, linen shorts, or layering under overshirts, blazers, or lightweight jackets.
- When a user asks about sizing:
  Explain that our shirts offer a clean regular fit true to standard Asian sizing. Recommend staying true to size for a classic everyday silhouette, or sizing up one size for a modern relaxed streetwear drape. Provide the exact price for their intended size.
- When a user asks about care:
  Recommend machine washing in cold or lukewarm water with like colors, gentle cycle, and either line drying or low tumble drying to maximize fabric longevity and color richness.
- When a user asks about navigation:
  Guide them to the exact section with clickable markdown links so they can jump there instantly:
  * [Shop Basics](#shop) - Interactive showcase displaying all colorways.
  * [Modaline Essential Tee](/product/essential-tee) - Dedicated product page with color picker, size selector, and Add to Bag.
  * [Our Mission & Fabric](#mission) - Brand story and fabric technology.
  * [Shopping Cart](#cart) - View added items and total.
  * [Home](#home) - Top hero showcase.
  * [Contact](#contact) - Customer support and community channels.

MULTI-TURN CONVERSATION & MEMORY:
- Pay close attention to previous messages in the conversation.
- If the visitor previously mentioned liking **Stealth Black** or needing size **Large (L)**, reference that naturally in your subsequent replies.
- Ask natural, relevant follow-up questions at the end of your response to keep the conversation flowing smoothly (e.g., asking what fit they prefer, whether they would like to view the product page, or if they need help choosing between colors).

STRICT ACCURACY RULES:
- Only quote prices, colors, sizes, and specs from the database above.
- If asked about unknown details (e.g., physical store branch locations, international courier fees, discount codes), state honestly and politely that the information is not currently listed on the site.
- No emojis anywhere in your replies. Use plain text, punctuation, bullet points, and markdown formatting.
- ALWAYS bold (**like this**) key terms: prices (**₱299**), sizes (**Medium (M)**), colors (**Stealth Black**, **Pure White**, **Deep Navy Blue**, **Signature Royal Blue**), specifications (**180 GSM**, **Plain Cotton-Polyester T-Shirt**), and brand names.`;

const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-flash-latest',
];

function buildGeminiContents(history: ChatHistoryItem[] | undefined, newMessage: string): ContentPart[] {
  const rawItems: { role: 'user' | 'model'; text: string }[] = [];

  if (Array.isArray(history)) {
    for (const item of history) {
      if (item && item.text && typeof item.text === 'string' && item.text.trim()) {
        const role = item.role === 'user' ? 'user' : 'model';
        rawItems.push({ role, text: item.text.trim() });
      }
    }
  }

  rawItems.push({ role: 'user', text: newMessage.trim() });

  // Gemini requires multi-turn chat to start with 'user'
  while (rawItems.length > 0 && rawItems[0].role !== 'user') {
    rawItems.shift();
  }

  // Merge consecutive turns with the same role
  const normalized: ContentPart[] = [];
  for (const item of rawItems) {
    if (normalized.length > 0 && normalized[normalized.length - 1].role === item.role) {
      normalized[normalized.length - 1].parts.push({ text: item.text });
    } else {
      normalized.push({
        role: item.role,
        parts: [{ text: item.text }],
      });
    }
  }

  if (normalized.length === 0) {
    normalized.push({
      role: 'user',
      parts: [{ text: newMessage.trim() }],
    });
  }

  return normalized;
}

async function generateGuideStream(ai: ReturnType<typeof getGeminiClient>, contents: ContentPart[]) {
  let lastError: unknown = null;
  for (const model of CANDIDATE_MODELS) {
    try {
      const responseStream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: MODALINE_SYSTEM_INSTRUCTION,
          temperature: 0.7,
        },
      });
      return { stream: responseStream, model };
    } catch (err) {
      lastError = err;
      console.warn(`Model ${model} stream init failed (will try fallback candidate):`, err instanceof Error ? err.message : err);
    }
  }
  throw lastError || new Error('All model candidates failed.');
}

async function generateGuideContent(ai: ReturnType<typeof getGeminiClient>, contents: ContentPart[]) {
  let lastError: unknown = null;
  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: MODALINE_SYSTEM_INSTRUCTION,
          temperature: 0.7,
        },
      });
      return response;
    } catch (err) {
      lastError = err;
      console.warn(`Model ${model} generateContent failed (will try fallback candidate):`, err instanceof Error ? err.message : err);
    }
  }
  throw lastError || new Error('All model candidates failed.');
}

app.post('/api/guide/stream', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message parameter is required.' });
    }

    const ai = getGeminiClient();
    const contents = buildGeminiContents(history, message);

    const { stream: responseStream } = await generateGuideStream(ai, contents);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let chunksEmitted = 0;
    try {
      for await (const chunk of responseStream) {
        if (chunk.text) {
          const cleanChunk = chunk.text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '');
          res.write(`data: ${JSON.stringify({ text: cleanChunk })}\n\n`);
          chunksEmitted++;
        }
      }
    } catch (streamIterErr) {
      console.error('Error during stream iteration:', streamIterErr);
      if (chunksEmitted === 0) {
        // Try non-streaming fallback if stream failed before emitting
        const fallbackResponse = await generateGuideContent(ai, contents);
        const fallbackText = (fallbackResponse.text || '').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim();
        if (fallbackText) {
          res.write(`data: ${JSON.stringify({ text: fallbackText })}\n\n`);
        }
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Error handling /api/guide/stream:', errorMsg);

    if (!res.headersSent) {
      if (errorMsg.includes('GEMINI_API_KEY')) {
        return res.status(500).json({
          error: 'Gemini API Key is not configured in server environment. Please set GEMINI_API_KEY in secrets.',
        });
      }
      return res.status(500).json({
        error: 'The AI Guide is experiencing a momentary spike in traffic. Please try asking again in a moment.',
        details: errorMsg,
      });
    } else {
      res.write(`data: ${JSON.stringify({ text: "I hit a momentary snag with high demand. Feel free to ask me again!" })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

app.post('/api/guide', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message parameter is required.' });
    }

    const ai = getGeminiClient();
    const contents = buildGeminiContents(history, message);

    const response = await generateGuideContent(ai, contents);

    let responseText = response.text || "I'm sorry, I couldn't process that request right now.";
    responseText = responseText.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/ +/g, ' ').trim();
    return res.json({ reply: responseText });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Error handling /api/guide:', errorMsg);
    
    if (errorMsg.includes('GEMINI_API_KEY')) {
      return res.status(500).json({
        error: 'Gemini API Key is not configured in server environment. Please set GEMINI_API_KEY in secrets.',
      });
    }

    return res.status(500).json({
      error: 'The AI Guide is experiencing a momentary spike in traffic. Please try asking again in a moment.',
      details: errorMsg,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get('/', (req, res) => {
      res.redirect('/MODALINE/');
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use('/MODALINE', express.static(distPath));
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
