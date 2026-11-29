<script setup lang="ts">
import SettingField from './SettingField.vue';
import WinNumberInput from './WinNumberInput.vue';
import WinTextInput from '@/shared/components/WinTextInput.vue';
import WinSelect from '@/shared/components/WinSelect.vue';
import MediaRuleActions from './MediaRuleActions.vue';
import SettingsDialog from './SettingsDialog.vue';
import { Button as WinButton, ToggleSwitch } from 'winuionweb';
import { computed, h, ref } from 'vue';
import { NAlert, NDataTable, NForm, NFormItem, NSpace, type DataTableColumns } from 'naive-ui';
import { MediaRegexRuleSchema, type MediaRegexRule } from '@/lib/schema';
import { testMediaRegex } from '@/lib/media/rules';
import { jsonClone } from '@/shared/json';
import { useI18n } from '@/shared/i18n/engine';
const props = defineProps<{ value: MediaRegexRule[] }>();
const emit = defineEmits<{ 'update:value': [value: MediaRegexRule[]] }>();
const { t } = useI18n();
const editor = ref<MediaRegexRule>();
const error = ref(false);
const testUrl = ref('');
const result = computed(() => {
  if (!editor.value || !testUrl.value) return '';
  const parsed = MediaRegexRuleSchema.safeParse(editor.value);
  if (!parsed.success) return t('media_settings_invalid_rule');
  try {
    const match = testMediaRegex(parsed.data, testUrl.value);
    return match
      ? match.action === 'ignore'
        ? t('media_settings_ignore')
        : match.url
      : t('media_settings_no_match');
  } catch {
    return t('media_settings_invalid_rule');
  }
});
function open(rule?: MediaRegexRule) {
  editor.value = rule
    ? jsonClone(rule)
    : {
        id: window.crypto.randomUUID(),
        pattern: '',
        flags: 'i',
        action: 'capture',
        kind: 'file',
        captureGroup: 0,
        enabled: true,
      };
  error.value = false;
}
function save() {
  const parsed = MediaRegexRuleSchema.safeParse(editor.value);
  if (
    !parsed.success ||
    (props.value.length >= 100 && !props.value.some((rule) => rule.id === editor.value?.id))
  ) {
    error.value = true;
    return;
  }
  const next = props.value.slice();
  const index = next.findIndex((item) => item.id === parsed.data.id);
  if (index < 0) next.push(parsed.data);
  else next[index] = parsed.data;
  emit('update:value', next);
  editor.value = undefined;
}
const columns = computed<DataTableColumns<MediaRegexRule>>(() => [
  {
    title: t('media_settings_pattern'),
    key: 'pattern',
    minWidth: 170,
    ellipsis: { tooltip: true },
  },
  {
    title: t('media_settings_action'),
    key: 'action',
    width: 100,
    render: (row) => t(`media_settings_${row.action}`),
  },
  {
    title: t('media_settings_enabled'),
    key: 'enabled',
    width: 85,
    render: (row) =>
      h(ToggleSwitch, {
        class: 'media-rule-switch',
        IsOn: row.enabled,
        MinWidth: 0,
        OnContent: row.pattern,
        OffContent: row.pattern,
        'onUpdate:IsOn': (enabled: boolean) =>
          emit(
            'update:value',
            props.value.map((item) => (item.id === row.id ? { ...item, enabled } : item)),
          ),
      }),
  },
  {
    title: '',
    key: 'actions',
    width: 100,
    render: (row) =>
      h(MediaRuleActions, {
        onEdit: () => open(row),
        onRemove: () =>
          emit(
            'update:value',
            props.value.filter((item) => item.id !== row.id),
          ),
      }),
  },
]);
</script>
<template>
  <div class="regex-rules">
    <SettingField
      icon="list"
      :label="t('media_settings_regex')"
      :description="t('media_settings_regex_hint')"
    >
      <WinButton
        v-bind="{ Content: t('options_add_rule'), IsEnabled: value.length < 100 }"
        @click="open()"
      />
    </SettingField>
    <NDataTable
      class="media-rule-table"
      :columns="columns"
      :data="value"
      :row-key="(row: MediaRegexRule) => row.id"
      :scroll-x="500"
      :pagination="{ pageSize: 10 }"
      size="small"
    />
    <SettingsDialog
      :show="Boolean(editor)"
      :title="t('media_settings_regex')"
      @update:show="!$event && (editor = undefined)"
    >
      <NForm v-if="editor" label-placement="top" @submit.prevent="save">
        <button type="submit" hidden />
        <NAlert v-if="error" type="error">{{ t('media_settings_invalid_rule') }}</NAlert>
        <NFormItem :label="t('media_settings_pattern')"
          ><WinTextInput
            v-model:value="editor.pattern"
            :label="t('media_settings_pattern')"
            placeholder="\.m3u8(?:\?|$)"
        /></NFormItem>
        <NFormItem :label="t('media_settings_flags')"
          ><WinTextInput
            v-model:value="editor.flags"
            :label="t('media_settings_flags')"
            placeholder="i"
        /></NFormItem>
        <NFormItem :label="t('media_settings_action')"
          ><WinSelect
            v-model:value="editor.action"
            :label="t('media_settings_action')"
            :options="
              (['capture', 'ignore'] as const).map((value) => ({
                value,
                label: t(`media_settings_${value}`),
              }))
            "
        /></NFormItem>
        <template v-if="editor.action === 'capture'">
          <NFormItem :label="t('resources_type')"
            ><WinSelect
              v-model:value="editor.kind"
              :label="t('resources_type')"
              :options="
                (['hls', 'dash', 'file', 'fragment', 'subtitle', 'image', 'json'] as const).map(
                  (value) => ({
                    value,
                    label: ['hls', 'dash', 'json'].includes(value)
                      ? value.toUpperCase()
                      : t(`resources_kind_${value}`),
                  }),
                )
              "
          /></NFormItem>
          <NFormItem :label="t('media_settings_group')"
            ><WinNumberInput
              v-model:value="editor.captureGroup"
              :label="t('media_settings_group')"
              :min="0"
              :max="32"
              :precision="0"
          /></NFormItem>
        </template>
        <NFormItem :label="t('media_settings_test_url')"
          ><WinTextInput
            v-model:value="testUrl"
            :label="t('media_settings_test_url')"
            placeholder="https://example.com/video"
        /></NFormItem>
        <NAlert v-if="result" :show-icon="false">{{ result }}</NAlert>
        <NSpace justify="end"
          ><WinButton
            v-bind="{ Content: t('media_cancel') }"
            @click="editor = undefined" /><WinButton
            v-bind="{ Content: t('options_save'), Style: 'AccentButtonStyle' }"
            @click="save"
        /></NSpace>
      </NForm>
    </SettingsDialog>
  </div>
</template>
<style scoped>
:deep(.media-rule-switch .win-switch-label) {
  display: none;
}

.regex-rules {
  display: grid;
  gap: 16px;
}
</style>
