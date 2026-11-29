<script setup lang="ts">
import spriteUrl from '@/assets/icons/settings-icons.svg?url';

defineProps<{ name: string; size?: number }>();
</script>

<template>
  <svg
    aria-hidden="true"
    focusable="false"
    :width="size ?? 20"
    :height="size ?? 20"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <use :href="`${spriteUrl}#${name}`" />
  </svg>
</template>
