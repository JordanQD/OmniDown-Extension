<script setup lang="ts">
import { Button as WinButton } from 'winuionweb';
import { useI18n } from '@/shared/i18n/engine';
import SettingsIcon from './SettingsIcon.vue';

const { t } = useI18n();
const emit = defineEmits<{ edit: []; remove: [] }>();
</script>

<template>
  <div class="media-rule-actions">
    <WinButton
      :title="t('media_settings_edit')"
      v-bind="{ Width: 32, Padding: '0', 'AutomationProperties.Name': t('media_settings_edit') }"
      @click="emit('edit')"
    >
      <SettingsIcon name="edit" :size="16" />
    </WinButton>
    <WinButton
      :title="t('media_settings_remove')"
      v-bind="{ Width: 32, Padding: '0', 'AutomationProperties.Name': t('media_settings_remove') }"
      @click="emit('remove')"
    >
      <SettingsIcon name="delete" :size="16" />
    </WinButton>
  </div>
</template>

<style scoped>
.media-rule-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}
</style>
