<script setup lang="ts">
import { ToggleSwitch } from 'winuionweb';
import SettingField from './SettingField.vue';

defineProps<{ label: string; value: boolean; icon: string; description?: string }>();
const emit = defineEmits<{ 'update:value': [value: boolean] }>();
</script>

<template>
  <SettingField class="setting-toggle" :label="label" :icon="icon" :description="description">
    <ToggleSwitch
      v-bind="{ IsOn: value, MinWidth: 0, OnContent: label, OffContent: label }"
      v-on="{ 'update:IsOn': (next: boolean) => emit('update:value', next) }"
    />
  </SettingField>
</template>

<style scoped>
.setting-toggle {
  min-width: 0;
}

.setting-toggle :deep(.win-switch-label) {
  display: none;
}
</style>
