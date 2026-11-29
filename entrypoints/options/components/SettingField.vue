<script setup lang="ts">
import { SettingsCard } from 'winuionweb';
import SettingsIcon from './SettingsIcon.vue';

defineProps<{ label: string; icon: string; description?: string; invalid?: boolean }>();
</script>

<template>
  <SettingsCard class="setting-field" v-bind="{ Header: label, Description: description }">
    <template #HeaderIcon>
      <SettingsIcon :name="icon" />
    </template>
    <template v-if="invalid" #Description>
      <span class="setting-field-error">{{ description }}</span>
    </template>
    <slot />
  </SettingsCard>
</template>

<style scoped>
.setting-field :deep(.win-settings-card-surface) {
  flex-wrap: wrap;
  gap: 8px 16px;
}

.setting-field :deep(.win-settings-card-header) {
  flex: 1 1 160px;
}

.setting-field-error {
  color: var(--color-error);
  font-size: 12px;
  line-height: 16px;
}

.setting-field :deep(.win-settings-card-content) {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
  justify-content: flex-end;
  flex-wrap: wrap;
  margin-inline-start: auto;
}

.setting-field :deep(.win-field-control) {
  width: var(--settings-control-width, 224px);
}
</style>
