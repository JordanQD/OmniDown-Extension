<script setup lang="ts">
import { NModal } from 'naive-ui';

withDefaults(defineProps<{ show: boolean; title: string; width?: number }>(), { width: 560 });
const emit = defineEmits<{ 'update:show': [show: boolean] }>();
</script>

<template>
  <NModal
    :show="show"
    :title="title"
    preset="card"
    class="win-theme-scope"
    :style="{
      width: `min(${width}px, calc(100vw - 32px))`,
      backgroundColor: 'var(--ContentDialogBackground, var(--card-bg))',
    }"
    @update:show="emit('update:show', $event)"
  >
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </NModal>
</template>
