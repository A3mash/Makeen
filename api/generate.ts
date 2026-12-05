import { handleGenerate } from '../server/generate.ts';

// Vercel serverless function: POST /api/generate
export default async function handler(
  req: { method?: string; body?: unknown; headers: Record<string, string | string[] | undefined> },
  res: {
    status(code: number): { json(payload: unknown): void; end(): void };
    setHeader(name: string, value: string): void;
  },
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).end();
    return;
  }
  const forwarded = req.headers['x-forwarded-for'];
  const clientId = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || 'anonymous';
  const { status, body } = await handleGenerate(req.body, process.env, clientId);
  res.status(status).json(body);
}
