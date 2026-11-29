import { browser } from 'wxt/browser';
import identity from '../browser-identity.json';
import { SystemUiPreferencesSchema, type SystemUiPreferences } from './api';
import { withDeadline } from './deadline';

export async function readSystemUiPreferences(
  readFromDesktop: () => Promise<SystemUiPreferences | null>,
): Promise<SystemUiPreferences | null> {
  try {
    const response = await withDeadline(
      browser.runtime.sendNativeMessage(identity.systemUiHost, { action: 'read_preferences' }),
      2_000,
      () => null,
    );
    const parsed = SystemUiPreferencesSchema.safeParse(response);
    if (parsed.success) return parsed.data;
  } catch {
    // The optional host may not have been installed.
  }
  return readFromDesktop();
}
