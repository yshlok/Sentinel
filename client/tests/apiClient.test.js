import { describe, expect, test, vi } from 'vitest';
import { api } from '../src/api/client.js';

describe('api client error handling', () => {
  test('maps empty 500 proxy failure to actionable server unavailable message', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: {
        get: () => 'text/plain'
      }
    });

    try {
      await expect(api.login('ops@sentinel.dev', 'sentinel123')).rejects.toThrow(
        'Sentinel API is unavailable. Ensure the backend server is running.'
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
