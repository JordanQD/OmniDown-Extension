<script setup lang="ts">
import { DownloadOutline, VideocamOutline } from '@vicons/ionicons5';
import { useI18n } from '@/shared/i18n/engine';
import ResourceCount from './ResourceCount.vue';

const view = defineModel<'downloads' | 'media'>({ required: true });
defineProps<{ resourceCount: number }>();
const { t, tSub } = useI18n();

function selectWithKeyboard(event: globalThis.KeyboardEvent): void {
  let next: typeof view.value;
  switch (event.key) {
    case 'Home':
      next = 'downloads';
      break;
    case 'End':
      next = 'media';
      break;
    case 'ArrowLeft':
    case 'ArrowRight':
      next = view.value === 'downloads' ? 'media' : 'downloads';
      break;
    default:
      return;
  }
  event.preventDefault();
  view.value = next;
  const tabs = event.currentTarget as globalThis.HTMLElement;
  tabs.querySelector<globalThis.HTMLElement>(`#popup-tab-${next}`)?.focus();
}
</script>

<template>
  <div
    class="popup-tabs"
    role="tablist"
    :aria-label="t('ext_name', 'OmniDown Connect')"
    @keydown="selectWithKeyboard"
  >
    <button
      id="popup-tab-downloads"
      type="button"
      role="tab"
      aria-controls="popup-pane-downloads"
      :tabindex="view === 'downloads' ? 0 : -1"
      :aria-selected="view === 'downloads'"
      @click="view = 'downloads'"
    >
      <DownloadOutline aria-hidden="true" />
      <span>{{ t('media_downloads') }}</span>
    </button>
    <button
      id="popup-tab-media"
      type="button"
      role="tab"
      aria-controls="popup-pane-media"
      :tabindex="view === 'media' ? 0 : -1"
      :aria-selected="view === 'media'"
      @click="view = 'media'"
    >
      <VideocamOutline aria-hidden="true" />
      <span>{{ t('sniffer_tab') }}</span>
      <ResourceCount
        :count="resourceCount"
        :label="tSub('sniffer_page_count', [String(resourceCount)])"
      />
    </button>
  </div>
</template>

<style scoped>
.popup-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0 12px 8px;
  padding: 1px;
  border: 1px solid var(--ControlStrokeColorDefaultBrush);
  border-radius: 5px;
  background: var(--SubtleFillColorSecondaryBrush);
}

.popup-tabs button {
  position: relative;
  display: flex;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 4px 8px 5px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
}

.popup-tabs svg {
  flex: none;
  width: 16px;
  height: 16px;
}

.popup-tabs button:hover {
  background: var(--SubtleFillColorSecondaryBrush);
}

.popup-tabs button[aria-selected='true'] {
  background: var(--ControlFillColorDefaultBrush);
}

.popup-tabs button[aria-selected='true']::after {
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  width: 16px;
  height: 3px;
  margin-inline: auto;
  border-radius: 2px;
  background: var(--AccentFillColorDefaultBrush);
  content: '';
}

.popup-tabs button:focus-visible {
  outline: 2px solid var(--FocusStrokeColorOuterBrush);
  outline-offset: -2px;
}

@media (forced-colors: active) {
  .popup-tabs button[aria-selected='true']::after {
    forced-color-adjust: none;
    background: Highlight;
  }
}
</style>
