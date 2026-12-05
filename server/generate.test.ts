import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_PROMPT_CHARS, handleGenerate, readApiKeys, resetRateLimiter } from './generate.ts';

const env = { GEMINI_API_KEY: 'test-key' };

beforeEach(() => resetRateLimiter());

describe('readApiKeys', () => {
  it('merges GEMINI_API_KEY and GEMINI_API_KEYS, dropping blanks and placeholders', () => {
    expect(readApiKeys({ GEMINI_API_KEY: 'a', GEMINI_API_KEYS: ' b, ,your_api_key_here,c' })).toEqual(['a', 'b', 'c']);
  });
});

describe('handleGenerate input validation', () => {
  it('fails with 500 when no key is configured', async () => {
    const r = await handleGenerate({ prompt: 'hi' }, {});
    expect(r.status).toBe(500);
  });

  it('rejects a missing or empty prompt', async () => {
    expect((await handleGenerate({}, env)).status).toBe(400);
    expect((await handleGenerate({ prompt: '   ' }, env)).status).toBe(400);
    expect((await handleGenerate(undefined, env)).status).toBe(400);
  });

  it('rejects oversized prompts', async () => {
    const r = await handleGenerate({ prompt: 'x'.repeat(MAX_PROMPT_CHARS + 1) }, env);
    expect(r.status).toBe(413);
  });

  it('rejects models outside the allow-list', async () => {
    const r = await handleGenerate({ prompt: 'hi', model: 'some-expensive-model' }, env);
    expect(r.status).toBe(400);
    expect(r.body).toMatchObject({ code: 'invalid_model' });
  });

  it('rate-limits a client after 30 requests per minute', async () => {
    const now = 1_000_000;
    let last = 0;
    for (let i = 0; i < 31; i++) {
      last = (await handleGenerate({ prompt: '' }, env, 'client-1', now)).status;
    }
    expect(last).toBe(429);
    // another client is unaffected
    expect((await handleGenerate({ prompt: '' }, env, 'client-2', now)).status).toBe(400);
  });
});
