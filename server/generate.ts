/**
 * Server-side Gemini gateway.
 *
 * The browser never sees an API key: it POSTs { prompt, temperature, model } to
 * `/api/generate`, and this module (used by the Vercel function in `api/generate.ts`
 * and by the Vite dev middleware) calls Gemini with keys read from the server environment.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';

export const ALLOWED_MODELS = ['gemini-flash-latest', 'gemini-pro-latest'] as const;
export const MAX_PROMPT_CHARS = 60_000;
const RATE_LIMIT_PER_MINUTE = 30;

export interface GenerateResult {
  status: number;
  body: { text: string } | { error: string; code: string };
}

type Env = Record<string, string | undefined>;

/** Collects GEMINI_API_KEY plus GEMINI_API_KEYS (comma separated) for key rotation. */
export function readApiKeys(env: Env): string[] {
  const fromList = (env.GEMINI_API_KEYS ?? '').split(',');
  return [env.GEMINI_API_KEY, ...fromList]
    .map((k) => (k ?? '').trim())
    .filter((k) => k !== '' && k !== 'your_api_key_here');
}

// Best-effort, per-instance limiter (serverless instances do not share memory).
const hits = new Map<string, number[]>();
export function isRateLimited(clientId: string, now = Date.now()): boolean {
  const recent = (hits.get(clientId) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(clientId, recent);
  return recent.length > RATE_LIMIT_PER_MINUTE;
}

export function resetRateLimiter() {
  hits.clear();
}

function isRateLimitError(error: unknown): boolean {
  const e = error as { status?: number; message?: string };
  return e?.status === 429 || /429|quota|exceeded/i.test(e?.message ?? '');
}

export async function handleGenerate(
  body: unknown,
  env: Env,
  clientId = 'anonymous',
  now = Date.now(),
): Promise<GenerateResult> {
  const fail = (status: number, code: string, error: string): GenerateResult => ({
    status,
    body: { error, code },
  });

  const keys = readApiKeys(env);
  if (keys.length === 0) {
    return fail(500, 'no_api_key', 'لم يتم ضبط مفتاح Gemini على الخادم (GEMINI_API_KEY).');
  }

  if (isRateLimited(clientId, now)) {
    return fail(429, 'rate_limited', 'عدد الطلبات كبير، حاول بعد دقيقة.');
  }

  const input = (body ?? {}) as { prompt?: unknown; temperature?: unknown; model?: unknown };
  if (typeof input.prompt !== 'string' || input.prompt.trim() === '') {
    return fail(400, 'invalid_prompt', 'الحقل prompt مطلوب.');
  }
  if (input.prompt.length > MAX_PROMPT_CHARS) {
    return fail(413, 'prompt_too_large', 'النص أطول من الحد المسموح.');
  }
  const model = (input.model ?? ALLOWED_MODELS[0]) as string;
  if (!(ALLOWED_MODELS as readonly string[]).includes(model)) {
    return fail(400, 'invalid_model', 'النموذج غير مسموح.');
  }
  const temperature = Math.min(1, Math.max(0, Number(input.temperature ?? 0.2) || 0));

  // Try each key once; move to the next on quota / rate-limit errors.
  let lastError: unknown;
  for (const key of keys) {
    try {
      const result = await new GoogleGenerativeAI(key)
        .getGenerativeModel({ model, generationConfig: { temperature } })
        .generateContent(input.prompt);
      return { status: 200, body: { text: result.response.text() } };
    } catch (error) {
      lastError = error;
      if (!isRateLimitError(error)) break;
    }
  }

  if (isRateLimitError(lastError)) {
    return fail(429, 'quota_exhausted', 'نفد الرصيد اليومي لمفاتيح Gemini المتاحة.');
  }
  console.error('Gemini request failed:', lastError);
  return fail(502, 'upstream_error', 'تعذّر الاتصال بخدمة الذكاء الاصطناعي.');
}
