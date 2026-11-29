<script lang="ts" setup>
import WinNumberInput from './WinNumberInput.vue';
import WinTextInput from '@/shared/components/WinTextInput.vue';
import SettingField from './SettingField.vue';

/** Connection settings section. */
import { Button as WinButton, ProgressRing } from 'winuionweb';
import { computed } from 'vue';
import { NTag, NIcon } from 'naive-ui';
import { CheckmarkCircleOutline, CloseCircleOutline } from '@vicons/ionicons5';
import type { ConnectionStatus, DesktopIdentity } from '@/lib/api';
import { legacyDesktopName } from '@/lib/legacy';
import LegacyDesktopNotice from '@/shared/components/LegacyDesktopNotice.vue';
import UnsupportedDesktop from '@/shared/components/UnsupportedDesktop.vue';
import {
  DEFAULT_API_HOST,
  DEFAULT_CONNECTION_CONFIG,
  isLocalApiHost,
  isValidApiHost,
} from '@/lib/schema';

const props = defineProps<{
  host: string;
  port: number;
  secret: string;
  status: ConnectionStatus;
  version: string | null;
  /** The desktop that answered last; an older one keeps its update notice here. */
  desktop: DesktopIdentity | null;
  error: string | null;
  testing: boolean;
}>();

const emit = defineEmits<{
  'update:host': [value: string];
  'update:port': [value: number];
  'update:secret': [value: string];
  test: [];
}>();

import { useI18n } from '@/shared/i18n/engine';

const { t: i18n } = useI18n();

const isConnected = computed(() => props.status === 'connected');
/** Downloads carry cookies and sign-in headers to whatever machine this names. */
const hostValid = computed(() => isValidApiHost(props.host));
const remote = computed(() => hostValid.value && !isLocalApiHost(props.host));
const legacyDesktop = computed(() => props.desktop && legacyDesktopName(props.desktop));
const hostDescription = computed(() => {
  if (!hostValid.value) {
    return i18n(
      'options_api_host_invalid',
      'Enter a host name or IP address, without http:// or a port.',
    );
  }
  if (remote.value) {
    return i18n(
      'options_api_host_remote_hint',
      'Downloads go to OmniDown on this machine, with their cookies and sign-in headers. Use it only on a network you trust. Allow remote access in OmniDown and set an API secret.',
    );
  }
  return undefined;
});

/** Map API error names to translated messages. */
const ERROR_I18N: Record<string, [key: string, fallback: string]> = {
  ApiUnreachableError: ['error_api_unreachable', 'Cannot connect to OmniDown'],
  ApiAuthError: ['error_api_auth', 'API secret is incorrect'],
  ApiTimeoutError: ['error_api_timeout', 'Connection timed out'],
  ApiEngineStartingError: ['error_engine_starting', 'OmniDown engine is starting'],
  ApiEngineUnavailableError: ['error_engine_unavailable', 'OmniDown engine is unavailable'],
  UnknownError: ['error_unknown', 'An unknown error occurred'],
};

const errorMessage = computed(() => {
  if (!props.error) return null;
  const entry = ERROR_I18N[props.error] ?? ERROR_I18N.UnknownError!;
  return i18n(entry[0], entry[1]);
});
</script>

<template>
  <div class="section">
    <LegacyDesktopNotice v-if="legacyDesktop" :name="legacyDesktop" class="section__notice" />
    <div>
      <SettingField
        icon="desktop"
        :label="i18n('options_api_host_label', 'Host')"
        :description="hostDescription"
        :invalid="!hostValid"
      >
        <WinTextInput
          :value="host"
          :label="i18n('options_api_host_label', 'Host')"
          :placeholder="DEFAULT_API_HOST"
          class="connection-input"
          :invalid="!hostValid"
          @update:value="(v: string) => emit('update:host', v.trim() || DEFAULT_API_HOST)"
        />
      </SettingField>
      <SettingField icon="plug_connected" :label="i18n('options_api_port_label', 'API Port')">
        <WinNumberInput
          :value="port"
          :label="i18n('options_api_port_label', 'API Port')"
          :min="1024"
          :max="65535"
          :precision="0"
          class="connection-input"
          @update:value="
            (v: number | null) => emit('update:port', v ?? DEFAULT_CONNECTION_CONFIG.port)
          "
        />
      </SettingField>
      <SettingField icon="key" :label="i18n('options_api_secret_label', 'API Secret')">
        <WinTextInput
          :value="secret"
          :label="i18n('options_api_secret_label', 'API Secret')"
          password
          :placeholder="i18n('options_api_secret_placeholder', 'Paste from desktop app')"
          class="connection-input"
          @update:value="(v: string) => emit('update:secret', v)"
        />
      </SettingField>
    </div>
    <div class="section__row">
      <Transition name="fade" mode="out-in">
        <span
          v-if="isConnected && version"
          key="ok"
          class="section__feedback section__feedback--ok"
        >
          <NIcon :size="16"><CheckmarkCircleOutline /></NIcon>
          {{
            desktop?.product === 'motrix-next'
              ? i18n('options_connection_success_motrix', 'Connected · Motrix Next')
              : i18n('options_connection_success_prefix', 'Connected · OmniDown')
          }}
          <NTag size="small" round>v{{ version }}</NTag>
        </span>
        <span
          v-else-if="error && error !== 'ApiCompatibilityError'"
          key="err"
          class="section__feedback section__feedback--err"
        >
          <NIcon :size="16"><CloseCircleOutline /></NIcon>
          {{ errorMessage }}
        </span>
      </Transition>
      <div class="section__test-action">
        <WinButton
          v-bind="{ Style: 'AccentButtonStyle', IsEnabled: !testing }"
          @click="emit('test')"
        >
          <span class="section__test-label">
            <ProgressRing v-if="testing" v-bind="{ IsActive: true, Width: 14, Height: 14 }" />
            {{
              testing
                ? i18n('options_testing_connection', 'Testing...')
                : i18n('options_test_connection', 'Test Connection')
            }}
          </span>
        </WinButton>
      </div>
    </div>
    <Transition name="fade" mode="out-in">
      <UnsupportedDesktop
        v-if="error === 'ApiCompatibilityError'"
        :version="version"
        :checking="testing"
        class="section__compatibility"
        @retry="emit('test')"
      />
    </Transition>
  </div>
</template>

<style scoped>
.connection-input {
  --settings-control-width: 280px;
}

.section__compatibility {
  margin-top: 16px;
}
.section__notice {
  margin-bottom: 20px;
}
.section__test-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.section__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.section__test-action {
  margin-inline-start: auto;
}

.section__feedback {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
}

.section__feedback--ok {
  color: var(--color-success);
}

.section__feedback--err {
  color: var(--color-error);
}
</style>
