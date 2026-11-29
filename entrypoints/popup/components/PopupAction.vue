<script setup lang="ts">
import { Button as WinButton, ProgressRing } from 'winuionweb';

defineProps<{ busy?: boolean; disabled?: boolean; accent?: boolean }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <div class="popup-action">
    <WinButton
      v-bind="{
        Width: '100%',
        Style: accent ? 'AccentButtonStyle' : 'DefaultButtonStyle',
        IsEnabled: !busy && !disabled,
      }"
      :aria-busy="busy || undefined"
      @click="$emit('click')"
    >
      <span class="popup-action__content">
        <ProgressRing v-if="busy" v-bind="{ Width: 14, Height: 14, IsActive: true }" />
        <slot v-else name="icon" />
        <slot />
      </span>
    </WinButton>
  </div>
</template>

<style scoped>
.popup-action__content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
</style>
