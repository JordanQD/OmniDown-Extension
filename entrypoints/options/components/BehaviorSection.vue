<script lang="ts" setup>
/** Download behavior settings section. */
import { computed } from 'vue';
import SettingField from './SettingField.vue';
import SettingToggle from './SettingToggle.vue';
import WinNumberInput from './WinNumberInput.vue';
import WinSelect from '@/shared/components/WinSelect.vue';
import CollapsePanel from '@/shared/components/CollapsePanel.vue';
import type { DesktopUnavailableSettings, InterceptionScope } from '@/lib/schema';

defineProps<{
  enabled: boolean;
  interceptionScope: InterceptionScope;
  hideDownloadBar: boolean;
  canControlDownloadUi: boolean;
  showPopupAfterHandoff: boolean;
  desktopUnavailable: DesktopUnavailableSettings;
  forwardRequestHeaders: boolean;
  forwardCookies: boolean;
  altClickBypass: boolean;
}>();

const emit = defineEmits<{
  'update:enabled': [value: boolean];
  'update:scope': [value: Partial<InterceptionScope>];
  'update:hideDownloadBar': [value: boolean];
  'update:showPopupAfterHandoff': [value: boolean];
  'update:desktopUnavailable': [value: Partial<DesktopUnavailableSettings>];
  'update:forwardRequestHeaders': [value: boolean];
  'update:forwardCookies': [value: boolean];
  'update:altClickBypass': [value: boolean];
}>();

import { useI18n } from '@/shared/i18n/engine';

const { t: i18n } = useI18n();

const unavailableActionOptions = computed<
  { label: string; value: DesktopUnavailableSettings['action'] }[]
>(() => [
  {
    label: i18n('options_desktop_unavailable_launch', 'Launch OmniDown'),
    value: 'launch',
  },
  {
    label: i18n('options_desktop_unavailable_browser', 'Use Browser'),
    value: 'browser',
  },
]);

const unavailableLabel = computed(() =>
  i18n('options_desktop_unavailable_label', 'When OmniDown Is Unavailable'),
);
const timeoutLabel = computed(() =>
  i18n('options_desktop_startup_timeout_label', 'Startup Timeout'),
);

function updateStartupTimeout(value: number | null): void {
  emit('update:desktopUnavailable', {
    startupTimeoutSeconds: value === null ? 15 : Math.trunc(value),
  });
}
</script>

<template>
  <div class="settings-section">
    <section class="settings-group">
      <SettingToggle
        icon="arrow_download"
        :label="i18n('options_enabled_label', 'Enable Download Interception')"
        :value="enabled"
        @update:value="emit('update:enabled', $event)"
      />

      <CollapsePanel :open="enabled">
        <div class="settings-subpanel interception-options">
          <SettingToggle
            icon="document"
            :label="i18n('options_scope_browser_downloads_label', 'Regular Downloads')"
            :value="interceptionScope.browserDownloads"
            @update:value="emit('update:scope', { browserDownloads: $event })"
          />

          <SettingToggle
            icon="link"
            :label="i18n('options_scope_magnet_label', 'Magnet Links')"
            :value="interceptionScope.magnet"
            @update:value="emit('update:scope', { magnet: $event })"
          />

          <SettingToggle
            icon="link_multiple"
            :label="i18n('options_scope_ed2k_label', 'ED2K Links')"
            :value="interceptionScope.ed2k"
            @update:value="emit('update:scope', { ed2k: $event })"
          />

          <SettingToggle
            icon="flash"
            :label="i18n('options_scope_thunder_label', 'Thunder Links')"
            :value="interceptionScope.thunder"
            @update:value="emit('update:scope', { thunder: $event })"
          />

          <SettingToggle
            icon="eye_off"
            :label="i18n('options_scope_incognito_label', 'Private Window Downloads')"
            :description="i18n('options_scope_incognito_hint')"
            :value="interceptionScope.incognito"
            @update:value="emit('update:scope', { incognito: $event })"
          />
          <SettingToggle
            icon="puzzle_piece"
            :label="i18n('options_scope_other_extensions_label', 'Downloads From Other Extensions')"
            :description="i18n('options_scope_other_extensions_hint')"
            :value="interceptionScope.otherExtensions"
            @update:value="emit('update:scope', { otherExtensions: $event })"
          />
        </div>
      </CollapsePanel>
    </section>

    <section class="settings-group">
      <h3 class="settings-group-title">
        {{ i18n('options_privacy_section_label', 'Privacy') }}
      </h3>

      <SettingToggle
        icon="shield"
        :label="i18n('options_forward_request_headers_label', 'Forward Request Headers')"
        :value="forwardRequestHeaders"
        @update:value="emit('update:forwardRequestHeaders', $event)"
      />

      <SettingToggle
        icon="lock_closed"
        :label="i18n('options_forward_cookies_label', 'Forward Cookies')"
        :value="forwardCookies"
        @update:value="emit('update:forwardCookies', $event)"
      />
    </section>

    <section class="settings-group">
      <h3 class="settings-group-title">
        {{ i18n('options_download_handling_section_label', 'Download Handling') }}
      </h3>

      <SettingToggle
        icon="cursor_click"
        :label="i18n('options_alt_click_bypass_label', 'Alt-Click Downloads With the Browser')"
        :value="altClickBypass"
        @update:value="emit('update:altClickBypass', $event)"
      />

      <SettingToggle
        icon="window"
        v-if="canControlDownloadUi"
        :label="i18n('options_hide_download_bar_label', 'Hide Browser Download Bar')"
        :value="hideDownloadBar"
        @update:value="emit('update:hideDownloadBar', $event)"
      />

      <!-- Only Chromium opens an extension popup without a click. -->
      <SettingToggle
        icon="open"
        v-if="canControlDownloadUi"
        :label="i18n('options_show_popup_after_handoff_label', 'Show Downloads After Sending')"
        :value="showPopupAfterHandoff"
        @update:value="emit('update:showPopupAfterHandoff', $event)"
      />

      <SettingField icon="desktop" :label="unavailableLabel">
        <WinSelect
          :label="unavailableLabel"
          :value="desktopUnavailable.action"
          :options="unavailableActionOptions"
          @update:value="emit('update:desktopUnavailable', { action: $event })"
        />
      </SettingField>

      <CollapsePanel :open="desktopUnavailable.action === 'launch'">
        <SettingField icon="timer" :label="timeoutLabel">
          <WinNumberInput
            :label="timeoutLabel"
            :value="desktopUnavailable.startupTimeoutSeconds"
            :min="1"
            :max="60"
            style="--settings-control-width: 152px"
            @update:value="updateStartupTimeout"
          >
            <template #suffix>{{ i18n('options_seconds_suffix', 's') }}</template>
          </WinNumberInput>
        </SettingField>
      </CollapsePanel>

      <!-- The popup can start the desktop in either mode. -->
      <SettingToggle
        icon="link"
        :label="
          i18n('options_desktop_open_link_label', 'Start OmniDown Through a Browser Link (Legacy)')
        "
        :value="desktopUnavailable.openLink"
        @update:value="(value: boolean) => emit('update:desktopUnavailable', { openLink: value })"
      />
    </section>
  </div>
</template>

<style scoped>
.interception-options {
  padding-inline: 0;
}
</style>
