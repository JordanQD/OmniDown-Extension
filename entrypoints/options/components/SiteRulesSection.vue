<script lang="ts" setup>
import WinTextInput from '@/shared/components/WinTextInput.vue';
import WinSelect from '@/shared/components/WinSelect.vue';
/** Site rules management section. */
import { ref, computed } from 'vue';
import { NTag, NEmpty } from 'naive-ui';
import { Button as WinButton, SettingsCard } from 'winuionweb';
import SettingField from './SettingField.vue';
import SettingsIcon from './SettingsIcon.vue';
import type { SiteRule } from '@/lib/schema';
import { normalizeSitePattern } from '@/lib/site-rules';

defineProps<{
  rules: SiteRule[];
}>();

const emit = defineEmits<{
  add: [rule: Omit<SiteRule, 'id'>];
  remove: [id: string];
}>();

import { useI18n } from '@/shared/i18n/engine';

const { t: i18n } = useI18n();

const newPattern = ref('');
const normalizedPattern = computed(() => normalizeSitePattern(newPattern.value));
const newAction = ref<SiteRule['action']>('always-intercept');

const actionOptions = computed(() => [
  {
    label: i18n('options_rule_always_intercept', 'Always Intercept'),
    value: 'always-intercept' as const,
  },
  { label: i18n('options_rule_always_skip', 'Always Skip'), value: 'always-skip' as const },
  { label: i18n('options_rule_use_global', 'Use Global'), value: 'use-global' as const },
]);

const ACTION_TYPE_MAP: Record<SiteRule['action'], 'success' | 'error' | 'default'> = {
  'always-intercept': 'success',
  'always-skip': 'error',
  'use-global': 'default',
};

function actionLabel(action: SiteRule['action']): string {
  return actionOptions.value.find(({ value }) => value === action)?.label ?? action;
}

function handleAdd(): void {
  if (!normalizedPattern.value) return;
  emit('add', { pattern: normalizedPattern.value, action: newAction.value });
  newPattern.value = '';
}
</script>

<template>
  <div class="site-rules">
    <SettingsCard class="rule-add-card" v-bind="{ ContentAlignment: 'Left' }">
      <form class="rule-add" @submit.prevent="handleAdd">
        <SettingsIcon name="globe" class="rule-add__icon" />
        <WinTextInput
          v-model:value="newPattern"
          class="rule-add__pattern"
          :label="i18n('options_site_rules_label', 'Site Rules')"
          :invalid="!!newPattern && !normalizedPattern"
          placeholder="*.example.com"
        />
        <WinSelect v-model:value="newAction" :options="actionOptions" class="rule-add__action" />
        <WinButton
          v-bind="{
            Content: i18n('options_add_rule', 'Add Rule'),
            Style: 'AccentButtonStyle',
            IsEnabled: !!normalizedPattern,
          }"
          @click="handleAdd"
        />
      </form>
    </SettingsCard>
    <ul v-if="rules.length" class="rule-list">
      <li v-for="rule in rules" :key="rule.id" class="rule-item">
        <SettingField icon="globe" :label="rule.pattern">
          <NTag :type="ACTION_TYPE_MAP[rule.action]" size="small" :bordered="false">
            {{ actionLabel(rule.action) }}
          </NTag>
          <button
            type="button"
            class="rule-item__remove"
            :aria-label="`${i18n('media_settings_remove', 'Remove')} ${rule.pattern}`"
            @click="emit('remove', rule.id)"
          >
            <SettingsIcon name="delete" :size="17" />
          </button>
        </SettingField>
      </li>
    </ul>
    <NEmpty
      v-else
      size="small"
      :description="i18n('options_rules_empty', 'No rules configured.')"
    />
  </div>
</template>

<style scoped>
.site-rules {
  display: grid;
  gap: 8px;
}

.rule-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.rule-item :deep(.win-settings-card-title) {
  font-family: var(--font-mono);
  overflow-wrap: anywhere;
}

.rule-item__remove {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
}

.rule-item__remove:hover {
  color: var(--color-error);
  background: var(--subtle-secondary);
}

.rule-add-card :deep(.win-settings-card-content) {
  min-width: 0;
}

.rule-add {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.rule-add__icon {
  flex-shrink: 0;
  margin-inline-end: 8px;
  color: var(--text-secondary);
}

.rule-add__pattern {
  width: auto;
  min-width: min(178px, 100%);
  flex: 1;
  font-family: var(--font-mono);
}

.rule-add__action {
  width: 176px;
  max-width: 100%;
}
</style>
