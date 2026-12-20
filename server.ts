import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const COUNTRY_CONFIG: Record<string, { nameAr: string; nameEn: string; currency: string; domains: string }> = {
  sa: {
    nameAr: 'السعودية',
    nameEn: 'Saudi Arabia',
    currency: 'SAR',
    domains: 'amazon.sa, noon.com/saudi-ar, jarir.com, extra.com, namshi.com/sa-ar, ar.shein.com, ikea.com/sa, trendyol.com, 6thstreet.com, mumzworld.com, luluhypermarket.com, aliexpress.com, temu.com',
  },
  ae: {
    nameAr: 'الإمارات',
    nameEn: 'United Arab Emirates',
    currency: 'AED',
    domains: 'amazon.ae, noon.com/uae-ar, jarir.com, namshi.com/ae-ar, ar.shein.com, ikea.com/ae, trendyol.com, 6thstreet.com, mumzworld.com, luluhypermarket.com, aliexpress.com, temu.com',
  },
  kw: {
    nameAr: 'الكويت',
    nameEn: 'Kuwait',
    currency: 'KWD',
    domains: 'noon.com/kuwait-ar, jarir.com/kw-ar, ar.shein.com, namshi.com, trendyol.com, 6thstreet.com, luluhypermarket.com, aliexpress.com, temu.com',
  },
  qa: {
    nameAr: 'قطر',
    nameEn: 'Qatar',
    currency: 'QAR',
    domains: 'noon.com/qatar-ar, jarir.com/qa-ar, ar.shein.com, namshi.com, trendyol.com, 6thstreet.com, luluhypermarket.com, aliexpress.com, temu.com',
  },
  eg: {
    nameAr: 'مصر',
    nameEn: 'Egypt',
    currency: 'EGP',
    domains: 'amazon.eg, noon.com/egypt-ar, ar.shein.com, ikea.com/eg, trendyol.com, aliexpress.com, temu.com',
  },
};

function sanitizeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (match[2].length > 8_000_000) return null;
  return { mimeType: mime, data: match[2] };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  if (!text) return null;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1));
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractCitations(steps: unknown): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  if (!Array.isArray(steps)) return sources;
  for (const step of steps) {
    if (step && typeof step === 'object' && (step as { type?: string }).type === 'model_output') {
      const content = (step as { content?: unknown[] }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
          const annotations = (block as { annotations?: unknown[] }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (ann && typeof ann === 'object' && (ann as { type?: string }).type === 'url_citation') {
              const url = sanitizeUrl((ann as { url?: unknown }).url);
              if (url && !seen.has(url)) {
                seen.add(url);
                const title =
                  typeof (ann as { title?: unknown }).title === 'string'
                    ? (ann as { title: string }).title.trim()
                    : undefined;
                sources.push({ url, title });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 12);
}

function mapUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'مفتاح الخدمة غير مهيأ على الخادم. يرجى التحقق من إعدادات المفاتيح في لوحة التطبيق.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'تعذّر التحقق من صلاحية مفتاح الخدمة. يرجى مراجعة الإعدادات والمحاولة مجددًا.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات مؤقتًا. انتظر لحظات ثم أعد المحاولة.',
    };
  }
  return {
    status: 502,
    message: 'تعذّر إتمام البحث حاليًا. حاول مرة أخرى أو ابحث مباشرة في المتاجر.',
  };
}

interface SearchProduct {
  id: string;
  title: string;
  price: number;
  currency: string;
  store: string;
  url: string;
  match: 'exact' | 'similar';
  note?: string;
}

async function runProductSearch(params: {
  query: string;
  barcode?: string;
  countryCode: string;
  preferredStores?: string[];
  meta?: { identifiedName?: string; brand?: string; category?: string; features?: string[] };
}) {
  const country = COUNTRY_CONFIG[params.countryCode] || COUNTRY_CONFIG.sa;
  const searchTerm = params.barcode
    ? `product barcode ${params.barcode} ${params.query || ''}`.trim()
    : params.query.trim();

  const storeHint =
    params.preferredStores && params.preferredStores.length > 0
      ? `Prioritize these stores when matching: ${params.preferredStores.join(', ')}.`
      : '';

  const prompt = `You are Matabiq (مطابق), an Arabic shopping price-comparison engine for ${country.nameEn} (${country.nameAr}).
Search Google for real, currently available product listings matching: "${searchTerm}".
Target stores/domains in ${country.nameEn}: ${country.domains}.
${storeHint}

Return STRICTLY a valid JSON object (no prose outside JSON) with this structure:
{
  "query": "short clean Arabic product name",
  "products": [
    {
      "title": "Product title in Arabic or original clear title",
      "price": 199,
      "currency": "${country.currency}",
      "store": "Store name in Arabic (e.g. أمازون، نون، جرير، إكسترا، شي إن، نمشي، علي إكسبرس، تيمو، إيكيا، ترنديول، لولو)",
      "url": "exact https:// product or search listing URL from Google Search results",
      "match": "exact" or "similar",
      "note": "optional brief Arabic note like توصيل سريع or إصدار مختلف"
    }
  ]
}

Rules:
1. Return between 4 and 8 diverse listings from different stores whenever possible.
2. Only include numeric prices found in search results (use 0 if the exact price is only visible inside the store).
3. Use currency "${country.currency}" when prices are in ${country.nameAr}, or preserve the store's actual currency code (SAR, AED, KWD, QAR, EGP, USD).
4. Mark listings for the exact same product/model as "exact", and close alternatives as "similar".
5. NEVER invent fake URLs; use real URLs returned by Google Search grounding.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    tools: [{ type: 'google_search' }],
    store: false,
    generation_config: {
      thinking_level: 'low',
    },
  });

  const text = interaction.output_text || '';
  const parsed = extractJsonObject(text);
  const sources = extractCitations(interaction.steps);

  const rawProducts = Array.isArray(parsed?.products) ? parsed.products : [];
  const products: SearchProduct[] = [];
  for (let idx = 0; idx < rawProducts.length && products.length < 12; idx++) {
    const item = rawProducts[idx];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const store = typeof obj.store === 'string' ? obj.store.trim() : 'متجر إلكتروني';
    const url = sanitizeUrl(obj.url);
    if (!title || !url) continue;
    const priceNum = Number(String(obj.price ?? 0).replace(/[^0-9.]/g, ''));
    const price = Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : 0;
    const currency =
      typeof obj.currency === 'string' && obj.currency.trim().length <= 4
        ? obj.currency.trim().toUpperCase()
        : country.currency;
    const match: 'exact' | 'similar' = obj.match === 'exact' ? 'exact' : 'similar';
    const note =
      typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim().slice(0, 60) : undefined;
    const entry: SearchProduct = {
      id: `m-${Date.now()}-${idx}`,
      title: title.slice(0, 140),
      price,
      currency,
      store: store.slice(0, 40),
      url,
      match,
    };
    if (note) entry.note = note;
    products.push(entry);
  }

  // If JSON parsing yielded zero items, surface authentic grounded sources directly
  if (products.length === 0 && sources.length > 0) {
    for (let i = 0; i < Math.min(sources.length, 6); i++) {
      const s = sources[i];
      let hostname = 'متجر إلكتروني';
      try {
        hostname = new URL(s.url).hostname.replace(/^www\./, '');
      } catch {
        // ignore invalid url
      }
      products.push({
        id: `src-${Date.now()}-${i}`,
        title: s.title || searchTerm,
        price: 0,
        currency: country.currency,
        store: hostname,
        url: s.url,
        match: 'similar',
      });
    }
  }

  const finalQuery =
    (typeof parsed?.query === 'string' && parsed.query.trim()) ||
    params.meta?.identifiedName ||
    params.query ||
    params.barcode ||
    'منتج';

  return {
    query: finalQuery,
    products,
    sources,
    meta: params.meta,
  };
}

const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/search', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawQuery = typeof body.query === 'string' ? body.query.trim().slice(0, 200) : '';
    const rawBarcode = typeof body.barcode === 'string' ? body.barcode.trim().slice(0, 64) : '';
    const rawImage = typeof body.image === 'string' ? body.image : '';
    const countryCode =
      typeof body.country === 'string' && body.country in COUNTRY_CONFIG ? body.country : 'sa';
    const preferredStores = Array.isArray(body.stores)
      ? body.stores.filter((s: unknown): s is string => typeof s === 'string').slice(0, 14)
      : [];

    if (!rawQuery && !rawImage && !rawBarcode) {
      res.status(400).json({ error: 'يرجى إدخال اسم منتج أو رفع صورة أو مسح باركود.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'مفتاح الخدمة غير مهيأ على الخادم. يرجى التحقق من إعدادات المفاتيح في لوحة التطبيق.',
      });
      return;
    }

    let searchQuery = rawQuery;
    let meta: { identifiedName?: string; brand?: string; category?: string; features?: string[] } | undefined;

    if (rawImage) {
      const parsedImg = parseDataUrl(rawImage);
      if (!parsedImg) {
        res.status(400).json({ error: 'صيغة الصورة غير مدعومة أو حجمها كبير جدًا.' });
        return;
      }

      const identifyInteraction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: parsedImg.mimeType,
            data: parsedImg.data,
          },
          {
            type: 'text',
            text: 'Identify the main consumer product shown in this photo so we can search for it on Saudi/Gulf/Egyptian e-commerce stores (Amazon, Noon, Jarir, Extra, Shein, Namshi, IKEA, etc.). Return JSON with arabicName, searchQuery (concise brand + model + type in English or Arabic for best search match), brand, category (in Arabic), and up to 4 short Arabic visual features.',
          },
        ],
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              arabicName: { type: 'string' },
              searchQuery: { type: 'string' },
              brand: { type: 'string' },
              category: { type: 'string' },
              features: { type: 'array', items: { type: 'string' } },
            },
            required: ['arabicName', 'searchQuery'],
          },
        },
      });

      const info = extractJsonObject(identifyInteraction.output_text || '');
      if (info) {
        const arabicName = typeof info.arabicName === 'string' ? info.arabicName.trim() : '';
        const sq = typeof info.searchQuery === 'string' ? info.searchQuery.trim() : '';
        searchQuery = searchQuery || sq || arabicName;
        meta = {
          identifiedName: arabicName || searchQuery,
          brand: typeof info.brand === 'string' && info.brand.trim() ? info.brand.trim() : undefined,
          category: typeof info.category === 'string' && info.category.trim() ? info.category.trim() : undefined,
          features: Array.isArray(info.features)
            ? info.features.filter((f): f is string => typeof f === 'string' && f.trim().length > 0).slice(0, 4)
            : [],
        };
      }
    }

    if (!searchQuery && !rawBarcode) {
      res.status(422).json({ error: 'تعذّر التعرف على المنتج في الصورة. جرّب صورة أوضح أو اكتب اسم المنتج.' });
      return;
    }

    const result = await runProductSearch({
      query: searchQuery,
      barcode: rawBarcode || undefined,
      countryCode,
      preferredStores,
      meta,
    });

    res.json(result);
  } catch (err) {
    console.error('[/api/search] Error:', err);
    const mapped = mapUpstreamError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/check-price', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const countryCode =
      typeof body.country === 'string' && body.country in COUNTRY_CONFIG ? body.country : 'sa';

    if (!title) {
      res.status(400).json({ error: 'اسم المنتج مطلوب لفحص السعر.' });
      return;
    }

    const result = await runProductSearch({
      query: title,
      countryCode,
    });

    const priced = result.products
      .filter((p) => p.price > 0)
      .sort((a, b) => a.price - b.price);

    res.json({ best: priced[0] || null });
  } catch (err) {
    console.error('[/api/check-price] Error:', err);
    const mapped = mapUpstreamError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Matabiq server running on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
