import { afterEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';
import identity from '../../browser-identity.json';
import { readSystemUiPreferences } from '@/lib/system-ui';

const preferences = {
  product: 'omnidown',
  theme: 'dark',
  accent: '#2878B4',
  languages: ['en-GB'],
} as const;

describe('Windows UI preferences', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the native host response without contacting the desktop app', async () => {
    const send = vi
      .spyOn(browser.runtime, 'sendNativeMessage')
      .mockImplementation(() => Promise.resolve(preferences));
    const readFromDesktop = vi.fn().mockResolvedValue(null);

    await expect(readSystemUiPreferences(readFromDesktop)).resolves.toEqual(preferences);
    expect(send).toHaveBeenCalledWith(identity.systemUiHost, { action: 'read_preferences' });
    expect(readFromDesktop).not.toHaveBeenCalled();
  });

  it('uses the existing API when the native host is unavailable or sends invalid data', async () => {
    vi.spyOn(browser.runtime, 'sendNativeMessage')
      .mockRejectedValueOnce(new Error('Host not found'))
      .mockImplementationOnce(() => Promise.resolve({ ...preferences, accent: 'invalid' }));
    const readFromDesktop = vi.fn().mockResolvedValue(preferences);

    await expect(readSystemUiPreferences(readFromDesktop)).resolves.toEqual(preferences);
    await expect(readSystemUiPreferences(readFromDesktop)).resolves.toEqual(preferences);
    expect(readFromDesktop).toHaveBeenCalledTimes(2);
  });
});
