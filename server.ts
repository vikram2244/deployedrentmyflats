import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Sliding-window rate limiter for AI endpoint (max 12 requests / 10 min per IP)
const aiRateMap = new Map<string, number[]>();
const AI_WINDOW_MS = 10 * 60 * 1000;
const AI_MAX_REQUESTS = 12;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (aiRateMap.get(ip) || []).filter((t) => now - t < AI_WINDOW_MS);
  if (timestamps.length >= AI_MAX_REQUESTS) {
    aiRateMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  aiRateMap.set(ip, timestamps);
  return true;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown, min: number, max: number): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Health & optional integration status (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    const mapsConfigured = Boolean(
      process.env.VITE_GOOGLE_MAPS_API_KEY &&
        process.env.VITE_GOOGLE_MAPS_API_KEY.trim() !== '' &&
        process.env.VITE_GOOGLE_MAPS_API_KEY !== 'MY_GOOGLE_MAPS_API_KEY'
    );
    res.json({
      status: 'ok',
      service: 'vtb-buildings',
      geminiConfigured,
      mapsConfigured,
    });
  });

  // Server-side location integrity validation endpoint for listing creation/editing
  app.post('/api/validate/location', (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const citySlug = sanitizeString(body.citySlug, 80).toLowerCase();
    const localityCitySlug = sanitizeString(body.localityCitySlug, 80).toLowerCase();
    const cityName = sanitizeString(body.cityName, 80);
    const localityName = sanitizeString(body.localityName, 100);
    const postalCode = sanitizeString(body.postalCode, 20);
    const manualMode = Boolean(body.manualMode);

    if (!cityName || cityName.length < 2) {
      res.status(400).json({ valid: false, error: 'A valid city name is required.' });
      return;
    }
    if (!localityName || localityName.length < 2) {
      res.status(400).json({ valid: false, error: 'A valid locality or area name is required.' });
      return;
    }
    if (!manualMode && citySlug && localityCitySlug && citySlug !== localityCitySlug) {
      res.status(400).json({
        valid: false,
        error: `Selected locality "${localityName}" does not belong to "${cityName}".`,
      });
      return;
    }
    if (postalCode && !/^[A-Za-z0-9\s-]{3,16}$/.test(postalCode)) {
      res.status(400).json({
        valid: false,
        error: 'Enter a valid postal / PIN code (3–16 alphanumeric characters).',
      });
      return;
    }

    res.json({
      valid: true,
      normalized: {
        cityName,
        localityName,
        postalCode,
      },
    });
  });

  // Optional Gemini "Help me write a description" endpoint for authenticated owners
  app.post('/api/ai/generate-description', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ') || authHeader.slice(7).trim().length < 20) {
      res.status(401).json({ error: 'Sign in to use the listing writing assistant.' });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many description requests. Please try again in a few minutes.',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'The optional AI writing assistant is currently not configured. You can write or edit your description directly.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

    const brandName = sanitizeString(body.brandName, 80) || 'VTB Buildings';
    const title = sanitizeString(body.title, 140);
    const propertyType = sanitizeString(body.propertyType, 40) || 'Apartment';
    const listingType = body.listingType === 'rent' ? 'rent' : 'sale';
    const bedrooms = sanitizeNumber(body.bedrooms, 0, 20);
    const bathrooms = sanitizeNumber(body.bathrooms, 1, 20);
    const area = sanitizeNumber(body.area, 100, 100000);
    const areaUnit = body.areaUnit === 'sqm' ? 'sqm' : 'sqft';
    const floorNumber = sanitizeNumber(body.floorNumber, 0, 200);
    const totalFloors = sanitizeNumber(body.totalFloors, 1, 200);
    const furnishing = sanitizeString(body.furnishing, 40);
    const parking = sanitizeString(body.parking, 80);
    const locality = sanitizeString(body.locality, 100);
    const city = sanitizeString(body.city, 80);
    const highlights = sanitizeString(body.highlights, 400);
    const amenities = Array.isArray(body.amenities)
      ? body.amenities
          .filter((item): item is string => typeof item === 'string')
          .map((item) => sanitizeString(item, 40))
          .filter(Boolean)
          .slice(0, 16)
      : [];

    if (!title && !city && !locality) {
      res.status(400).json({
        error:
          'Provide at least a listing title or location details before generating a draft description.',
      });
      return;
    }

    const facts = [
      title ? `Title: ${title}` : null,
      `Property Type: ${propertyType} for ${listingType === 'rent' ? 'Rent' : 'Sale'}`,
      bedrooms !== null ? `Bedrooms: ${bedrooms}` : null,
      bathrooms !== null ? `Bathrooms: ${bathrooms}` : null,
      area !== null ? `Floor Area: ${area} ${areaUnit}` : null,
      floorNumber !== null && totalFloors !== null ? `Floor: ${floorNumber} of ${totalFloors}` : null,
      furnishing ? `Furnishing: ${furnishing}` : null,
      parking ? `Parking: ${parking}` : null,
      locality || city ? `Location: ${[locality, city].filter(Boolean).join(', ')}` : null,
      amenities.length > 0 ? `Amenities: ${amenities.join(', ')}` : null,
      highlights ? `Owner Notes: ${highlights}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Write a refined, truthful residential flat listing description for ${brandName} based strictly on these property details:\n\n${facts}`,
        config: {
          systemInstruction: `You are a senior architectural copywriter for ${brandName}. Write 2 concise, calm, trustworthy paragraphs (110 to 170 words total) in plain prose without markdown bullets, emojis, hype, or fabricated facts. Mention only specifications provided in the input.`,
        },
      });

      const description = (response.text || '').trim();
      if (!description) {
        res.status(502).json({
          error: 'Unable to generate a description right now. Please try again.',
        });
        return;
      }

      res.json({ description });
    } catch (error) {
      console.error(
        'Gemini description generation error:',
        error instanceof Error ? error.message : error
      );
      res.status(502).json({
        error:
          'The AI writing assistant could not complete this request. Please check server configuration or write your description manually.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VTB Buildings server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VTB Buildings server:', err);
  process.exit(1);
});
