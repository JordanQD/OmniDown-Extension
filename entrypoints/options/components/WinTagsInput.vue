<script setup lang="ts">
import { ref } from 'vue';
import { Button as WinButton } from 'winuionweb';
import { useI18n } from '@/shared/i18n/engine';
import SettingsIcon from './SettingsIcon.vue';
import WinTextInput from '@/shared/components/WinTextInput.vue';

const props = defineProps<{ value: string[]; label: string; placeholder?: string; max?: number }>();
const emit = defineEmits<{ 'update:value': [value: string[]] }>();
const { t } = useI18n();
const draft = ref('');

function add(): void {
  const entry = draft.value.trim();
  if (entry && !props.value.includes(entry) && props.value.length < (props.max ?? Infinity)) {
    emit('update:value', [...props.value, entry]);
    draft.value = '';
  }
}
</script>

<template>
  <div class="win-tags" role="group" :aria-label="label">
    <span v-for="entry in value" :key="entry" class="win-tag">
      {{ entry }}
      <button
        type="button"
        :aria-label="`${t('media_settings_remove', 'Remove')} ${entry}`"
        @click="
          emit(
            'update:value',
            value.filter((tag) => tag !== entry),
          )
        "
      >
        <SettingsIcon name="delete" :size="14" />
      </button>
    </span>
    <template v-if="value.length < (max ?? Infinity)">
      <WinTextInput
        v-model:value="draft"
        :label="label"
        :placeholder="placeholder"
        class="win-tags-input"
        @keydown.enter.prevent="add"
      />
      <WinButton
        v-bind="{ Content: t('options_add_rule', 'Add'), IsEnabled: !!draft.trim() }"
        @click="add"
      />
    </template>
  </div>
</template>

<style scoped>
.win-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: end;
  gap: 6px;
  min-width: 0;
}

.win-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding-inline-start: 8px;
  max-width: 100%;
  border-radius: 4px;
  background: var(--subtle-secondary);
  overflow-wrap: anywhere;
}

.win-tag button {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  min-height: 28px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.win-tag button:hover {
  color: var(--color-error);
}

.win-tags .win-tags-input {
  width: 160px;
  max-width: 100%;
}
</style>
