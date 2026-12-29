import { describe, expect, test, vi } from 'vitest';
import { connectWithFallback } from '../src/config/db.js';

describe('connectWithFallback', () => {
  test('uses primary MongoDB connection when reachable', async () => {
    const connectFn = vi.fn().mockResolvedValue(undefined);
    const memoryFactory = vi.fn();

    const result = await connectWithFallback('mongodb+srv://cluster.example/sentinel', {
      allowFallback: true,
      connectFn,
      memoryFactory
    });

    expect(result).toEqual({ mode: 'atlas', warning: '' });
    expect(connectFn).toHaveBeenCalledTimes(1);
    expect(memoryFactory).not.toHaveBeenCalled();
  });

  test('falls back to in-memory MongoDB when primary fails and fallback is enabled', async () => {
    const connectFn = vi
      .fn()
      .mockRejectedValueOnce(new Error('IP is not whitelisted'))
      .mockResolvedValueOnce(undefined);
    const stop = vi.fn().mockResolvedValue(undefined);
    const memoryFactory = vi.fn().mockResolvedValue({
      getUri: () => 'mongodb://127.0.0.1:27018/sentinel',
      stop
    });

    const result = await connectWithFallback('mongodb+srv://cluster.example/sentinel', {
      allowFallback: true,
      connectFn,
      memoryFactory
    });

    expect(result.mode).toBe('memory');
    expect(result.warning).toContain('IP is not whitelisted');
    expect(connectFn).toHaveBeenNthCalledWith(2, 'mongodb://127.0.0.1:27018/sentinel', expect.any(Object));
  });

  test('rethrows primary error when fallback is disabled', async () => {
    const connectFn = vi.fn().mockRejectedValue(new Error('Atlas unreachable'));

    await expect(
      connectWithFallback('mongodb+srv://cluster.example/sentinel', {
        allowFallback: false,
        connectFn
      })
    ).rejects.toThrow('Atlas unreachable');
  });
});
