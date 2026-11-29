import { onScopeDispose, shallowRef } from 'vue';
import { DesktopApiClient, type SystemUiPreferences } from '@/lib/api';
import { loadConnectionConfig, loadUiPrefs } from '@/lib/storage';
import { readSystemUiPreferences } from '@/lib/system-ui';
import { usePolling } from './use-polling';

export const systemUiPreferences = shallowRef<SystemUiPreferences | null>(null);

/** Each extension page has one watcher. Inactive pages pause their requests. */
export function watchSystemUiPreferences(): void {
  const polling = usePolling({
    async fn() {
      const prefs = await loadUiPrefs();
      if (prefs.theme !== 'system' && prefs.colorScheme !== 'system' && prefs.locale !== 'auto') {
        return true;
      }

      const values = await readSystemUiPreferences(async () => {
        const client = new DesktopApiClient(await loadConnectionConfig());
        return client.readSystemUiPreferences();
      });
      systemUiPreferences.value = values;
      return values !== null;
    },
    baseIntervalMs: 5_000,
    maxIntervalMs: 30_000,
  });
  polling.start();
  onScopeDispose(polling.stop);
}
