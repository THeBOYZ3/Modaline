import { generateConversationalReply, ConversationMessage } from '../utils/conversationalEngine';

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

CONVERSATIONAL INTELLIGENCE & DEPTH:
- Provide complete, helpful, engaging answers with context, styling recommendations, and actionable advice.
- When asked about styling: Offer practical outfit suggestions with denim, chinos, linen shorts, and layering.
- When asked about sizing: Detail the size run (XS to 3XL), regular fit true to Asian sizing, or sizing up for relaxed drape.
- When asked about navigation: Direct them with clickable markdown links:
  * [Shop Basics](#shop) - Interactive showcase displaying all colorways.
  * [Modaline Essential Tee](/product/essential-tee) - Dedicated product page with color picker, size selector, and Add to Bag.
  * [Our Mission & Fabric](#mission) - Brand story and fabric technology.
  * [Shopping Cart](#cart) - View added items and total.
  * [Home](#home) - Top hero showcase.
  * [Contact](#contact) - Customer support and community channels.

RULES:
- No emojis anywhere in your replies. Use plain text, punctuation, and markdown formatting.
- ALWAYS bold (**like this**) key terms: prices (**₱299**), sizes (**Medium (M)**), colors (**Stealth Black**, **Pure White**, **Deep Navy Blue**, **Signature Royal Blue**), specifications (**180 GSM**, **Plain Cotton-Polyester T-Shirt**), and brand names.`;

const CLIENT_CANDIDATE_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
];

export interface SendMessageOptions {
  query: string;
  history: ConversationMessage[];
  onChunk?: (text: string) => void;
  signal?: AbortSignal;
}

/**
 * Resolves the backend base URL (if any).
 * In development or on Cloud Run, relative '' works.
 * If VITE_API_URL is explicitly set, use that.
 */
function getApiBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  return '';
}

/**
 * Check if the app is running on a static host like GitHub Pages where /api/guide routes do not exist.
 */
function isStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host.endsWith('github.io') || host.endsWith('pages.dev') || host.endsWith('surge.sh');
}

/**
 * Calls the Google Gemini REST API directly using a client-side API key.
 */
async function callGeminiDirectApi(
  apiKey: string,
  query: string,
  history: ConversationMessage[],
  onChunk?: (text: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const contents = [];

  for (const item of history) {
    if (item.text && item.text.trim()) {
      contents.push({
        role: item.role === 'user' ? 'user' : 'model',
        parts: [{ text: item.text.trim() }],
      });
    }
  }

  contents.push({
    role: 'user',
    parts: [{ text: query.trim() }],
  });

  // Ensure first turn is from user
  while (contents.length > 0 && contents[0].role !== 'user') {
    contents.shift();
  }

  // Merge consecutive turns of same role
  const normalizedContents: { role: string; parts: { text: string }[] }[] = [];
  for (const c of contents) {
    if (normalizedContents.length > 0 && normalizedContents[normalizedContents.length - 1].role === c.role) {
      normalizedContents[normalizedContents.length - 1].parts.push(...c.parts);
    } else {
      normalizedContents.push({ role: c.role, parts: [...c.parts] });
    }
  }

  const payload = {
    system_instruction: {
      parts: [{ text: MODALINE_SYSTEM_INSTRUCTION }],
    },
    contents: normalizedContents,
    generationConfig: {
      temperature: 0.7,
    },
  };

  let lastError: unknown = null;

  for (const model of CLIENT_CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText && typeof rawText === 'string') {
        const clean = rawText.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim();
        if (onChunk) onChunk(clean);
        return clean;
      }
    } catch (err) {
      lastError = err;
      if (signal?.aborted) throw err;
    }
  }

  throw lastError || new Error('Direct Gemini API candidates failed.');
}

/**
 * Main coordinator to send a chat message and receive the AI assistant reply.
 * Handles:
 * 1. Backend server stream/post (in AI Studio, Cloud Run, or custom backend)
 * 2. Client-side Gemini API (if VITE_GEMINI_API_KEY is available on GitHub Pages)
 * 3. Smart Conversational Stylist Engine (guaranteed fallback for static GitHub Pages)
 */
export async function sendChatMessage({
  query,
  history,
  onChunk,
  signal,
}: SendMessageOptions): Promise<string> {
  const clientKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  const baseUrl = getApiBaseUrl();
  const staticDeployment = isStaticHost();

  // If a client Gemini API key is available and we're on a static host without a custom backend, use it directly
  if (clientKey && (staticDeployment || !baseUrl)) {
    try {
      return await callGeminiDirectApi(clientKey, query, history, onChunk, signal);
    } catch (directErr) {
      console.warn('Direct Gemini API call failed, falling back:', directErr);
    }
  }

  // If not purely a static host without a backend URL, try calling the server API
  if (!staticDeployment || baseUrl) {
    try {
      const streamEndpoint = `${baseUrl}/api/guide/stream`;
      const response = await fetch(streamEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, history }),
        signal,
      });

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedText = '';
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') break;

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                accumulatedText += parsed.text;
                if (onChunk) onChunk(accumulatedText);
              }
            } catch {
              // Ignore partial stream parse errors
            }
          }
        }

        if (accumulatedText.trim()) {
          return accumulatedText.trim();
        }
      }
    } catch (streamErr) {
      if (signal?.aborted) throw streamErr;
      console.warn('Backend stream failed, checking fallback:', streamErr);
    }

    // Try non-streaming backend fallback
    try {
      const fallbackEndpoint = `${baseUrl}/api/guide`;
      const response = await fetch(fallbackEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, history }),
        signal,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.reply) {
          const clean = (data.reply as string).replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim();
          if (onChunk) onChunk(clean);
          return clean;
        }
      }
    } catch (backendErr) {
      if (signal?.aborted) throw backendErr;
      console.warn('Backend endpoint failed:', backendErr);
    }
  }

  // If on static host and direct key is present, try direct API if not already tried
  if (clientKey) {
    try {
      return await callGeminiDirectApi(clientKey, query, history, onChunk, signal);
    } catch (err) {
      if (signal?.aborted) throw err;
      console.warn('Direct Gemini API fallback failed:', err);
    }
  }

  // Guaranteed intelligent conversational engine for static GitHub Pages
  // Simulate natural typing stream for fluid UX
  const reply = generateConversationalReply(query, history);
  if (onChunk) {
    // Deliver reply smoothly
    onChunk(reply);
  }
  return reply;
}
