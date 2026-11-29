<script lang="ts" setup>
/** Sticky save/discard action bar for the Options page. */
import { Button as WinButton } from 'winuionweb';

defineProps<{ isDirty: boolean }>();
defineEmits<{ save: []; discard: [] }>();

import { useI18n } from '@/shared/i18n/engine';

const { t: i18n } = useI18n();
</script>

<template>
  <div
    class="action-bar-wrapper"
    :class="{ 'action-bar-wrapper--open': isDirty }"
    :inert="!isDirty"
  >
    <div class="action-bar-inner">
      <div class="action-bar">
        <div class="action-bar__indicator">
          <span class="action-bar__dot" />
          <span class="action-bar__label">
            {{ i18n('options_changes_indicator', 'Unsaved changes') }}
          </span>
        </div>

        <div class="action-bar__buttons">
          <WinButton
            v-bind="{ Style: 'AccentButtonStyle', Content: i18n('options_save', 'Save') }"
            @click="$emit('save')"
          />
          <WinButton
            v-bind="{ Content: i18n('options_discard', 'Discard') }"
            @click="$emit('discard')"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ═══════════════════════════════════════════════════════════════════
 * ── CSS Grid Expand/Collapse ────────────────────────────────────
 * grid-template-rows: 0fr → 1fr is smooth because the browser
 * interpolates the grid track size natively. The inner wrapper
 * with min-height:0 + overflow:hidden clips the content.
 * Opacity fades in/out simultaneously.
 * ═══════════════════════════════════════════════════════════════════ */
.action-bar-wrapper {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 0.25s ease,
    opacity 0.2s ease;
}

.action-bar-wrapper--open {
  grid-template-rows: 1fr;
  opacity: 1;
}

.action-bar-inner {
  overflow: hidden;
  min-height: 0;
}

/* ── Bar Layout ──────────────────────────────────────────────────── */
.action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 0 0;
  border-top: 1px solid var(--color-outline-variant);
  margin-top: 20px;
}

.action-bar__buttons {
  display: flex;
  gap: 10px;
}

/* ── Unsaved changes indicator ──────────────────────────────────── */
.action-bar__indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-bar__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-warning);
  animation: pulse-dot 2s ease infinite;
}

.action-bar__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-on-surface-variant);
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(0.85);
  }
}

@media (prefers-reduced-motion: reduce) {
  .action-bar-wrapper {
    transition: none;
  }

  .action-bar__dot {
    animation: none;
  }
}
</style>
