<script lang="ts" setup>
/**
 * Options page root.
 *
 * State model — one snapshot, one dirty flag:
 *   - `draft`  : the full StorageSnapshot the UI edits
 *   - `saved`  : the last persisted baseline
 *   - `staged` : when a factory reset or backup import is pending, ALL
 *                changes stay local until Save writes the whole snapshot
 *
 * Two persistence classes:
 *   - immediate (enabled, scope, media, site rules, uiPrefs) — written
 *     on change unless `staged`
 *   - draft-tracked (connection + behavior/rules details) — written on Save,
 *     compared through `draftView()` for the dirty flag
 */
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { NConfigProvider, createDiscreteApi } from 'naive-ui';
import { createI18n as createWinI18n, i18nKey as winI18nKey, normalizeLocale } from 'winuionweb';
import {
  loadDesktopMemory,
  loadSnapshot,
  rememberDesktop,
  saveConnectionConfig,
  saveDiagnosticSettings,
  saveSiteRules,
  saveSnapshot,
  updateSettings,
  updateMediaSettings,
  updateUiPrefs,
} from '@/lib/storage';
import {
  createDefaultSnapshot,
  isValidApiHost,
  parseConnectionConfig,
  parseDesktopMemory,
  parseDiagnosticSettings,
  parseDiagnosticEvents,
  parseDownloadSettings,
  parseSiteRules,
  parseUiPrefs,
  type DownloadSettings,
  type MediaSettings,
  type DiagnosticEvent,
  type InterceptionScope,
  type SiteRule,
  type StorageSnapshot,
  type ThemePreference,
  type UiPrefs,
} from '@/lib/schema';
import { createSettingsBackup, parseSettingsBackup } from '@/lib/backup';
import {
  DesktopApiClient,
  checkConnection,
  type ConnectionStatus,
  type DesktopIdentity,
} from '@/lib/api';
import {
  hasCookieForwardingAccess,
  hasDownloadUiAccess,
  requestDownloadUiAccess,
} from '@/lib/browser';
import { deepEqual, jsonClone } from '@/shared/json';
import { useAppTheme } from '@/shared/theme';
import { systemUiPreferences } from '@/shared/system-ui';
import { createI18n, I18N_KEY, useNaiveLocale } from '@/shared/i18n/engine';

import MediaSettingsSection from './components/MediaSettingsSection.vue';
import OptionsNav from './components/OptionsNav.vue';
import ConnectionSection from './components/ConnectionSection.vue';
import BehaviorSection from './components/BehaviorSection.vue';
import RulesSection from './components/RulesSection.vue';
import AppearanceSection from './components/AppearanceSection.vue';
import MaintenanceSection from './components/MaintenanceSection.vue';
import SettingsActionBar from './components/SettingsActionBar.vue';
import AboutSection from './components/AboutSection.vue';

// ─── Theme + i18n ───────────────────────────────────────

const theme = useAppTheme();
const i18nCtx = createI18n('auto', {
  localeApi: browser.i18n,
  systemLanguages: () => systemUiPreferences.value?.languages,
});
provide(I18N_KEY, i18nCtx);
const { t: i18n, effectiveLocale } = i18nCtx;
const winI18n = computed(() => {
  const locale = normalizeLocale(effectiveLocale.value);
  return createWinI18n(locale, {
    [locale]: {
      'text.red': i18n('options_color_red', 'Red'),
      'text.green': i18n('options_color_green', 'Green'),
      'text.blue': i18n('options_color_blue', 'Blue'),
    },
  });
});
provide(winI18nKey, {
  get locale() {
    return winI18n.value.locale;
  },
  t: (key: string, values?: Parameters<typeof winI18n.value.t>[1]) => winI18n.value.t(key, values),
});
const { naiveLocale, naiveDateLocale } = useNaiveLocale(effectiveLocale);
const optionsThemeOverrides = computed<typeof theme.themeOverrides.value>(() => ({
  ...theme.themeOverrides.value,
  DataTable: {
    borderRadius: '4px',
    borderColor: 'var(--card-stroke)',
    thColor: 'var(--layer-default)',
    thFontWeight: '600',
    thTextColor: 'var(--text-primary)',
    tdColor: 'var(--card-bg)',
    tdColorHover: 'var(--subtle-secondary)',
    tdTextColor: 'var(--text-primary)',
  },
}));

const { message: toast } = createDiscreteApi(['message'], {
  configProviderProps: computed(() => ({
    theme: theme.naiveTheme.value,
    themeOverrides: theme.themeOverrides.value,
    locale: naiveLocale.value,
    dateLocale: naiveDateLocale.value,
    inlineThemeDisabled: true,
  })),
});

// ─── State ──────────────────────────────────────────────

/** Section ids in nav order — drives the directional switch animation. */
const SECTION_ORDER = [
  'connection',
  'behavior',
  'media',
  'rules',
  'appearance',
  'diagnostics',
  'about',
] as const;

const requestedSection = new URL(window.location.href).hash.slice(1);
const initialSection = requestedSection === 'language' ? 'appearance' : requestedSection;
const activeSection = ref<string>(
  SECTION_ORDER.some((id) => id === initialSection) ? initialSection : 'connection',
);
// 'section-down' when moving toward a later tab, 'section-up' otherwise.
const sectionTransition = ref<'section-down' | 'section-up'>('section-down');

function selectSection(id: string): void {
  if (id === activeSection.value) return;
  const from = SECTION_ORDER.indexOf(activeSection.value as (typeof SECTION_ORDER)[number]);
  const to = SECTION_ORDER.indexOf(id as (typeof SECTION_ORDER)[number]);
  sectionTransition.value = to > from ? 'section-down' : 'section-up';
  activeSection.value = id;
}

const canControlDownloadUi = !import.meta.env.FIREFOX;
const { name: appName, version: extensionVersion } = browser.runtime.getManifest();

const draft = ref<StorageSnapshot>(createDefaultSnapshot());
const saved = ref<StorageSnapshot>(createDefaultSnapshot());
const diagnosticEvents = ref<DiagnosticEvent[]>([]);
const staged = ref<null | 'factory-reset' | 'backup-import'>(null);

/** The draft-tracked (Save/Discard) subset of a snapshot. */
function draftView(s: StorageSnapshot) {
  const { enabled: _e, interceptionScope: _s, mediaDiscovery: _m, ...tracked } = s.settings;
  return { connection: s.connection, diagnostics: s.diagnostics, ...tracked };
}

const isDirty = computed(
  () => staged.value !== null || !deepEqual(draftView(draft.value), draftView(saved.value)),
);

// ─── Immediate Persistence ──────────────────────────────

/** Persist an immediate-class change; staged mode keeps it local. */
async function persistImmediate(persist: () => Promise<void>, revert?: () => void): Promise<void> {
  if (staged.value) return;
  try {
    await persist();
  } catch {
    revert?.();
    toast.error(i18n('options_save_error', 'Failed to save settings'));
  }
}

async function handleMediaChange(patch: Partial<MediaSettings>): Promise<void> {
  const previous = draft.value.settings.mediaDiscovery;
  draft.value.settings.mediaDiscovery = { ...previous, ...patch };
  await persistImmediate(
    () => updateMediaSettings(patch),
    () => {
      draft.value.settings.mediaDiscovery = previous;
    },
  );
}

async function handleEnabledChange(value: boolean): Promise<void> {
  const previous = draft.value.settings.enabled;
  draft.value.settings.enabled = value;
  await persistImmediate(
    () => updateSettings({ enabled: value }),
    () => {
      draft.value.settings.enabled = previous;
    },
  );
}

async function handleInterceptionScopeChange(value: Partial<InterceptionScope>): Promise<void> {
  const previous = { ...draft.value.settings.interceptionScope };
  draft.value.settings.interceptionScope = { ...previous, ...value };
  await persistImmediate(
    () => updateSettings({ interceptionScope: draft.value.settings.interceptionScope }),
    () => {
      draft.value.settings.interceptionScope = previous;
    },
  );
}

function handleAddSiteRule(rule: Omit<SiteRule, 'id'>): void {
  draft.value.siteRules.push({ id: `rule-${Date.now()}`, ...rule });
  void persistImmediate(() => saveSiteRules(draft.value.siteRules));
}

function handleRemoveSiteRule(id: string): void {
  draft.value.siteRules = draft.value.siteRules.filter((rule) => rule.id !== id);
  void persistImmediate(() => saveSiteRules(draft.value.siteRules));
}

function handleThemeChange(value: string): void {
  draft.value.uiPrefs.theme = value as ThemePreference;
  theme.setMode(draft.value.uiPrefs.theme);
  void persistImmediate(() => updateUiPrefs({ theme: draft.value.uiPrefs.theme }));
}

function handleColorSchemeChange(value: string): void {
  const colorScheme = parseUiPrefs({ colorScheme: value }).colorScheme;
  const previous = draft.value.uiPrefs;
  const customAccent =
    colorScheme !== 'system'
      ? colorScheme
      : previous.colorScheme !== 'system'
        ? previous.colorScheme
        : previous.customAccent;
  draft.value.uiPrefs = { ...previous, colorScheme, customAccent };
  theme.setColorScheme(colorScheme);
  void persistImmediate(() => updateUiPrefs({ colorScheme, customAccent }));
}

function handleLocaleChange(value: string): void {
  draft.value.uiPrefs.locale = value;
  i18nCtx.setLocale(value);
  void persistImmediate(() => updateUiPrefs({ locale: value }));
}

async function handleClearDiagnosticLog(): Promise<void> {
  try {
    const response: unknown = await browser.runtime.sendMessage({ type: 'CLEAR_DIAGNOSTICS' });
    if (
      response !== null &&
      typeof response === 'object' &&
      'ok' in response &&
      response.ok === true
    ) {
      diagnosticEvents.value = [];
      return;
    }
  } catch {
    // The shared error message below covers transport and persistence failures.
  }
  toast.error(i18n('options_diagnostics_clear_error', 'Failed to clear diagnostic events'));
}

async function getDiagnosticEvents(): Promise<DiagnosticEvent[]> {
  const response: unknown = await browser.runtime.sendMessage({ type: 'GET_DIAGNOSTICS' });
  if (response === null || typeof response !== 'object' || !('events' in response)) {
    throw new Error('Diagnostic journal unavailable');
  }
  return parseDiagnosticEvents(response.events);
}

// ─── Permission-gated Toggles ───────────────────────────

async function handleHideDownloadBarChange(value: boolean): Promise<void> {
  if (!value || !canControlDownloadUi) {
    draft.value.settings.hideDownloadBar = false;
    return;
  }
  if (await requestDownloadUiAccess().catch(() => false)) {
    draft.value.settings.hideDownloadBar = true;
    return;
  }
  draft.value.settings.hideDownloadBar = false;
  toast.warning(
    i18n(
      'options_permission_download_ui_denied',
      'Grant download UI permission to hide the browser download bar.',
    ),
  );
}

async function handleForwardCookiesChange(value: boolean): Promise<void> {
  if (!value) {
    draft.value.settings.forwardCookies = false;
    return;
  }
  try {
    if (await hasCookieForwardingAccess()) {
      draft.value.settings.forwardCookies = true;
      return;
    }
  } catch (error) {
    draft.value.settings.forwardCookies = false;
    toast.error(error instanceof Error ? error.message : String(error));
    return;
  }
  draft.value.settings.forwardCookies = false;
  toast.warning(
    i18n(
      'options_permission_cookies_denied',
      'Grant cookie and site permissions to forward cookies to OmniDown.',
    ),
  );
}

// ─── Save / Discard ─────────────────────────────────────

async function handleSave(): Promise<void> {
  if (!isValidApiHost(draft.value.connection.host)) {
    toast.error(
      i18n(
        'options_api_host_invalid',
        'Enter a host name or IP address, without http:// or a port.',
      ),
    );
    return;
  }
  try {
    if (staged.value) {
      await saveSnapshot(draft.value);
      staged.value = null;
    } else {
      await saveConnectionConfig(draft.value.connection);
      await saveDiagnosticSettings(draft.value.diagnostics);
      const {
        enabled: _e,
        interceptionScope: _s,
        mediaDiscovery: _m,
        ...tracked
      } = draft.value.settings;
      await updateSettings({
        ...tracked,
        hideDownloadBar: canControlDownloadUi && tracked.hideDownloadBar,
      });
    }
    saved.value = jsonClone(draft.value);
    toast.success(i18n('options_save_success', 'Settings saved'));
  } catch {
    toast.error(i18n('options_save_error', 'Failed to save settings'));
  }
}

async function handleDiscard(): Promise<void> {
  if (staged.value) {
    staged.value = null;
    await loadFromStorage();
  } else {
    draft.value = jsonClone(saved.value);
  }
  applyUiSideEffects(draft.value.uiPrefs);
  toast.info(i18n('options_discard_success', 'Changes restored'));
}

// ─── Staged Snapshots (factory reset / backup import) ───

function stageSnapshot(snapshot: StorageSnapshot, mode: 'factory-reset' | 'backup-import'): void {
  draft.value = snapshot;
  staged.value = mode;
  applyUiSideEffects(snapshot.uiPrefs);
}

function stageFactoryReset(): void {
  stageSnapshot(createDefaultSnapshot(), 'factory-reset');
  toast.info(i18n('options_factory_reset_ready', 'Defaults ready to save'));
}

async function importSettingsBackup(file: globalThis.File): Promise<void> {
  try {
    const snapshot = parseSettingsBackup(await file.text());
    stageSnapshot(snapshot, 'backup-import');
    toast.info(i18n('options_settings_backup_imported', 'Settings imported. Review and save.'));
  } catch {
    toast.error(i18n('options_settings_backup_invalid', 'Invalid backup file'));
  }
}

// ─── Backup / Diagnostics Export ────────────────────────

function downloadJson(filename: string, data: unknown): void {
  // A data URI avoids waking the service worker for an extension-owned blob download.
  const json = JSON.stringify(data, null, 2);
  const a = document.createElement('a');
  a.href = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
  a.download = filename;
  a.click();
}

function exportSettingsBackup(): void {
  try {
    const backup = createSettingsBackup(draft.value, {
      extensionVersion,
    });
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`omnidown-connect-settings-backup-${date}.json`, backup);
    toast.success(i18n('options_settings_backup_exported', 'Backup exported'));
  } catch {
    toast.error(i18n('options_settings_backup_export_error', 'Failed to export backup'));
  }
}

async function exportDiagnosticReport(): Promise<void> {
  try {
    const { connection, settings, siteRules, uiPrefs, diagnostics } = draft.value;
    const [diagnosticLog, permissions] = await Promise.all([
      getDiagnosticEvents(),
      browser.permissions.getAll(),
    ]);
    downloadJson(`omnidown-diagnostic-${Date.now()}.json`, {
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      extension: {
        id: browser.runtime.id,
        version: extensionVersion,
        manifestVersion: browser.runtime.getManifest().manifest_version,
      },
      browser: { userAgent: navigator.userAgent, language: navigator.language },
      permissions,
      config: { connection: { port: connection.port }, settings, siteRules, uiPrefs, diagnostics },
      diagnosticLog,
    });
  } catch {
    toast.error(i18n('options_diagnostics_export_error', 'Failed to export diagnostic report'));
  }
}

// ─── Connection Test ────────────────────────────────────

const connectionStatus = ref<ConnectionStatus>('disconnected');
const connectionVersion = ref<string | null>(null);
const connectionError = ref<string | null>(null);
/** The desktop that answered last, here or anywhere else in the extension. */
const knownDesktop = ref<DesktopIdentity | null>(null);
const testingConnection = ref(false);

async function testConnection(): Promise<void> {
  if (testingConnection.value) return;
  testingConnection.value = true;

  const client = new DesktopApiClient(draft.value.connection);
  // Minimum 600ms so the loading state doesn't flash on fast local checks.
  const [result] = await Promise.all([
    checkConnection(client),
    new Promise((r) => setTimeout(r, 600)),
  ]);

  connectionStatus.value = result.status;
  connectionVersion.value = result.version;
  connectionError.value = result.status === 'disconnected' ? result.error : null;
  if (result.status === 'connected') {
    const { product, version, protocol } = result;
    knownDesktop.value = { product, version, protocol };
    void rememberDesktop(knownDesktop.value).catch(() => undefined);
  }
  testingConnection.value = false;
}

// ─── Load + Live Sync ───────────────────────────────────

function applyUiSideEffects(prefs: UiPrefs): void {
  theme.setMode(prefs.theme);
  theme.setColorScheme(prefs.colorScheme);
  i18nCtx.setLocale(prefs.locale);
}

/** Reflect actually-granted permissions in permission-gated toggles. */
async function gatePermissions(settings: DownloadSettings): Promise<void> {
  settings.hideDownloadBar =
    canControlDownloadUi &&
    settings.hideDownloadBar &&
    (await hasDownloadUiAccess().catch(() => false));
  settings.forwardCookies =
    settings.forwardCookies && (await hasCookieForwardingAccess().catch(() => false));
}

async function loadFromStorage(): Promise<void> {
  const [data, events, memory] = await Promise.all([
    loadSnapshot(),
    getDiagnosticEvents().catch(() => []),
    loadDesktopMemory(),
  ]);
  knownDesktop.value = memory.desktop;
  await gatePermissions(data.settings);
  draft.value = data;
  saved.value = jsonClone(data);
  diagnosticEvents.value = events;
  applyUiSideEffects(data.uiPrefs);
}

let stopStorageListener: (() => void) | null = null;

function bindStorageChanges(): void {
  const listener: Parameters<typeof browser.storage.local.onChanged.addListener>[0] = (changes) => {
    if (changes.diagnosticLog?.newValue) {
      diagnosticEvents.value = parseDiagnosticEvents(changes.diagnosticLog.newValue);
    }
    if (changes.desktop?.newValue) {
      knownDesktop.value = parseDesktopMemory(changes.desktop.newValue).desktop;
    }

    if (staged.value) return;

    if (changes.connection?.newValue && !isDirty.value) {
      const connection = parseConnectionConfig(changes.connection.newValue);
      draft.value.connection = connection;
      saved.value.connection = jsonClone(connection);
    }

    if (changes.settings?.newValue) {
      const settings = parseDownloadSettings(changes.settings.newValue);
      void gatePermissions(settings).then(() => {
        // Immediate-class fields always follow storage; draft-tracked fields
        // only when there are no unsaved local edits.
        const dirty = isDirty.value;
        saved.value.settings = jsonClone(settings);
        if (dirty) {
          draft.value.settings.enabled = settings.enabled;
          draft.value.settings.interceptionScope = settings.interceptionScope;
          draft.value.settings.mediaDiscovery = settings.mediaDiscovery;
        } else {
          draft.value.settings = jsonClone(settings);
        }
      });
    }

    if (changes.siteRules?.newValue) {
      draft.value.siteRules = parseSiteRules(changes.siteRules.newValue);
      saved.value.siteRules = jsonClone(draft.value.siteRules);
    }

    if (changes.uiPrefs?.newValue) {
      const prefs = parseUiPrefs(changes.uiPrefs.newValue);
      draft.value.uiPrefs = prefs;
      saved.value.uiPrefs = jsonClone(prefs);
      applyUiSideEffects(prefs);
    }

    if (changes.diagnostics?.newValue && !isDirty.value) {
      const diagnostics = parseDiagnosticSettings(changes.diagnostics.newValue);
      draft.value.diagnostics = diagnostics;
      saved.value.diagnostics = jsonClone(diagnostics);
    }
  };

  browser.storage.local.onChanged.addListener(listener);
  stopStorageListener = () => browser.storage.local.onChanged.removeListener(listener);
}

// ─── Lifecycle ──────────────────────────────────────────

function onBeforeUnload(e: globalThis.BeforeUnloadEvent): void {
  if (isDirty.value) e.preventDefault();
}

watch(isDirty, (dirty) => {
  if (dirty) window.addEventListener('beforeunload', onBeforeUnload);
  else window.removeEventListener('beforeunload', onBeforeUnload);
});

onMounted(() => {
  void loadFromStorage();
  bindStorageChanges();
});

onUnmounted(() => {
  window.removeEventListener('beforeunload', onBeforeUnload);
  stopStorageListener?.();
});
</script>

<template>
  <NConfigProvider
    :theme="theme.naiveTheme.value"
    :theme-overrides="optionsThemeOverrides"
    :locale="naiveLocale"
    :date-locale="naiveDateLocale"
    inline-theme-disabled
  >
    <div
      class="options-root win-theme-scope"
      :lang="effectiveLocale.replace('_', '-')"
      :dir="['ar', 'fa'].includes(effectiveLocale) ? 'rtl' : 'ltr'"
      :class="theme.isDark.value ? 'theme-dark' : 'theme-light'"
    >
      <!-- ── Body: Nav + Content ─────────────────────────────── -->
      <div class="options-body">
        <OptionsNav :active="activeSection" :app-name="appName" @select="selectSection" />

        <main class="options-content">
          <Transition :name="sectionTransition" mode="out-in">
            <!-- Connection -->
            <div v-if="activeSection === 'connection'" key="connection" class="section-wrapper">
              <h1 class="section-title">{{ i18n('options_section_connection', 'Connection') }}</h1>
              <ConnectionSection
                :host="draft.connection.host"
                :port="draft.connection.port"
                :secret="draft.connection.secret"
                :status="connectionStatus"
                :version="connectionVersion"
                :desktop="knownDesktop"
                :error="connectionError"
                :testing="testingConnection"
                @update:host="draft.connection.host = $event"
                @update:port="draft.connection.port = $event"
                @update:secret="draft.connection.secret = $event"
                @test="testConnection"
              />
            </div>

            <!-- Behavior -->
            <div v-else-if="activeSection === 'behavior'" key="behavior" class="section-wrapper">
              <h1 class="section-title">
                {{ i18n('options_section_behavior', 'Download') }}
              </h1>
              <BehaviorSection
                :enabled="draft.settings.enabled"
                :interception-scope="draft.settings.interceptionScope"
                :hide-download-bar="draft.settings.hideDownloadBar"
                :show-popup-after-handoff="draft.settings.showPopupAfterHandoff"
                :can-control-download-ui="canControlDownloadUi"
                :desktop-unavailable="draft.settings.desktopUnavailable"
                :forward-request-headers="draft.settings.forwardRequestHeaders"
                :forward-cookies="draft.settings.forwardCookies"
                :alt-click-bypass="draft.settings.altClickBypass"
                @update:enabled="handleEnabledChange"
                @update:scope="handleInterceptionScopeChange"
                @update:hide-download-bar="handleHideDownloadBarChange"
                @update:desktop-unavailable="
                  draft.settings.desktopUnavailable = {
                    ...draft.settings.desktopUnavailable,
                    ...$event,
                  }
                "
                @update:forward-request-headers="draft.settings.forwardRequestHeaders = $event"
                @update:forward-cookies="handleForwardCookiesChange"
                @update:alt-click-bypass="draft.settings.altClickBypass = $event"
                @update:show-popup-after-handoff="draft.settings.showPopupAfterHandoff = $event"
              />
            </div>

            <!-- Rules -->
            <div v-else-if="activeSection === 'rules'" key="rules" class="section-wrapper">
              <h1 class="section-title">{{ i18n('options_section_rules', 'Rules') }}</h1>
              <RulesSection
                :duplicate-guard="draft.settings.duplicateGuard"
                :minimum-file-size="draft.settings.minimumFileSize"
                :file-extension-rule="draft.settings.fileExtensionRule"
                :site-rules="draft.siteRules"
                @update:duplicate-guard="
                  draft.settings.duplicateGuard = { ...draft.settings.duplicateGuard, ...$event }
                "
                @update:minimum-file-size="
                  draft.settings.minimumFileSize = {
                    ...draft.settings.minimumFileSize,
                    ...$event,
                  }
                "
                @update:file-extension-rule="
                  draft.settings.fileExtensionRule = {
                    ...draft.settings.fileExtensionRule,
                    ...$event,
                  }
                "
                @add-site-rule="handleAddSiteRule"
                @remove-site-rule="handleRemoveSiteRule"
              />
            </div>

            <div v-else-if="activeSection === 'media'" key="media" class="section-wrapper">
              <h1 class="section-title">{{ i18n('sniffer_tab') }}</h1>
              <MediaSettingsSection
                :value="draft.settings.mediaDiscovery"
                :staged="staged !== null"
                @change="handleMediaChange"
              />
            </div>

            <!-- Appearance -->
            <div
              v-else-if="activeSection === 'appearance'"
              key="appearance"
              class="section-wrapper"
            >
              <h1 class="section-title">{{ i18n('options_section_appearance', 'Appearance') }}</h1>
              <AppearanceSection
                :theme="draft.uiPrefs.theme"
                :locale="draft.uiPrefs.locale"
                :color-scheme="draft.uiPrefs.colorScheme"
                :custom-accent="draft.uiPrefs.customAccent"
                @update:theme="handleThemeChange"
                @update:locale="handleLocaleChange"
                @update:color-scheme="handleColorSchemeChange"
              />
            </div>

            <!-- Maintenance -->
            <div
              v-else-if="activeSection === 'diagnostics'"
              key="maintenance"
              class="section-wrapper"
            >
              <h1 class="section-title">
                {{ i18n('options_section_maintenance', 'Maintenance') }}
              </h1>
              <MaintenanceSection
                :events="diagnosticEvents"
                :max-diagnostic-events="draft.diagnostics.maxEvents"
                @update:max-diagnostic-events="draft.diagnostics.maxEvents = $event"
                @export-settings="exportSettingsBackup"
                @import-settings="importSettingsBackup"
                @reset-settings="stageFactoryReset"
                @clear-diagnostics="handleClearDiagnosticLog"
                @export-diagnostics="exportDiagnosticReport"
              />
            </div>
            <div v-else-if="activeSection === 'about'" key="about" class="section-wrapper">
              <h1 class="section-title">{{ i18n('options_section_about', 'About') }}</h1>
              <AboutSection :app-name="appName" :version="extensionVersion" />
            </div>
          </Transition>
          <SettingsActionBar :is-dirty="isDirty" @save="handleSave" @discard="handleDiscard" />
        </main>
      </div>
    </div>
  </NConfigProvider>
</template>

<style scoped>
:global(html.theme-light),
:global(html.theme-dark),
.options-root {
  --accent-base: var(--color-accent, var(--color-primary));
  --accent-label: var(--color-on-accent, var(--color-on-primary));
  --accent-hover: color-mix(in srgb, var(--accent-base) 88%, var(--accent-label));
  --accent-pressed: color-mix(in srgb, var(--accent-base) 76%, var(--accent-label));
  --AccentFillColorDefaultBrush: var(--accent-base);
  --AccentFillColorSecondaryBrush: var(--accent-hover);
  --AccentFillColorTertiaryBrush: var(--accent-pressed);
  --TextOnAccentFillColorPrimaryBrush: var(--accent-label);
}

.options-root {
  min-height: 100vh;
  background: var(--app-bg);
  color: var(--text-primary);
  color-scheme: light;
  font-family: 'Segoe UI Variable', 'Segoe UI', var(--font-sans);
  display: flex;
  flex-direction: column;
}

.options-root.theme-dark {
  color-scheme: dark;
}

/* ── Body: dual-pane layout ──────────────────────────────────── */
.options-body {
  display: flex;
  flex: 1;
  width: 100%;
}

.options-content {
  --settings-card-inline-padding: 16px;
  /* The card adds a border and the library offsets its icon by 2px. */
  --settings-card-icon-inset: calc(var(--settings-card-inline-padding) + 3px);
  flex: 1;
  min-width: 0;
  max-width: calc(1064px + 48px);
  margin-inline: auto;
  padding: 24px;
}

.options-content :deep(.win-settings-card) {
  margin-block-end: 4px;
  min-height: 70px;
}

.options-content :deep(.win-settings-card-surface) {
  min-height: 68px;
  padding: 14px var(--settings-card-inline-padding);
}

.options-content :deep(.settings-subpanel) {
  gap: 0;
  padding-block-start: 0;
}

.options-content .section-title {
  margin-bottom: 20px;
  color: var(--text-primary);
  font-size: 28px;
  line-height: 1.25;
  letter-spacing: normal;
  text-transform: none;
}

/* ── Responsive: ≤640px → stacked layout ─────────────────────── */
@media (max-width: 640px) {
  .options-body {
    flex-direction: column;
    gap: 0;
    padding: 0;
  }

  .options-content {
    width: 100%;
    padding: 16px;
  }
}
</style>

<style>
.win-field-control {
  width: 100%;
  max-width: 100%;
  min-width: 0;
}
</style>
