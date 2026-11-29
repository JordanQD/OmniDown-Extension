<script setup lang="ts">
import WinNumberInput from './WinNumberInput.vue';
import WinTextInput from '@/shared/components/WinTextInput.vue';
import WinSelect from '@/shared/components/WinSelect.vue';
import MediaRuleActions from './MediaRuleActions.vue';
import SettingsDialog from './SettingsDialog.vue';
import { Button as WinButton, ToggleSwitch } from 'winuionweb';
import { computed, h, ref } from 'vue';
import { NDataTable, NForm, NFormItem, NSpace, NAlert, type DataTableColumns } from 'naive-ui';
import { MediaTypeRuleSchema, type MediaTypeRule } from '@/lib/schema';
import { jsonClone } from '@/shared/json';
import { useI18n } from '@/shared/i18n/engine';
const props = defineProps<{ value: MediaTypeRule[]; mime?: boolean }>();
const emit = defineEmits<{ 'update:value': [value: MediaTypeRule[]] }>();
const { t } = useI18n();
const query = ref('');
const editor = ref<MediaTypeRule>();
const original = ref<string>();
const error = ref(false);
const kinds = ['hls', 'dash', 'file', 'fragment', 'subtitle', 'image', 'json'] as const;
const kindLabel = (value: string) =>
  ['hls', 'dash', 'json'].includes(value) ? value.toUpperCase() : t(`resources_kind_${value}`);
const rows = computed(() =>
  props.value.filter((row) => row.value.includes(query.value.toLowerCase())),
);
function open(row?: MediaTypeRule) {
  original.value = row?.value;
  editor.value = row
    ? jsonClone(row)
    : MediaTypeRuleSchema.parse({ value: 'new', kind: 'file', enabled: true });
  if (!row) editor.value.value = '';
  error.value = false;
}
function save() {
  if (!editor.value) return;
  const parsed = MediaTypeRuleSchema.safeParse(editor.value);
  const pattern = props.mime
    ? /^[a-z0-9!#$&^_.+-]+\/(?:[a-z0-9!#$&^_.+-]+|\*)$/
    : /^[a-z0-9][a-z0-9_+-]*$/;
  if (
    (!original.value && props.value.length >= (props.mime ? 100 : 200)) ||
    !parsed.success ||
    !pattern.test(parsed.data.value) ||
    props.value.some((row) => row.value === parsed.data.value && row.value !== original.value) ||
    (parsed.data.size.operator === 'between' && parsed.data.size.upper < parsed.data.size.value)
  ) {
    error.value = true;
    return;
  }
  const next = props.value.filter((row) => row.value !== original.value);
  const index = props.value.findIndex((row) => row.value === original.value);
  next.splice(index < 0 ? next.length : index, 0, parsed.data);
  emit('update:value', next);
  editor.value = undefined;
}
const columns = computed<DataTableColumns<MediaTypeRule>>(() => [
  {
    title: props.mime ? 'MIME' : t('options_file_extension_list_label'),
    key: 'value',
    minWidth: 145,
  },
  { title: t('resources_type'), key: 'kind', width: 105, render: (row) => kindLabel(row.kind) },
  {
    title: t('resources_size'),
    key: 'size',
    width: 145,
    render: ({ size }) =>
      size.operator === 'any'
        ? t('media_settings_any_size')
        : `${size.operator === 'between' ? `${size.value}–${size.upper}` : `${size.operator} ${size.value}`} ${size.unit}`,
  },
  {
    title: t('media_settings_capture'),
    key: 'enabled',
    width: 85,
    render: (row) =>
      h(ToggleSwitch, {
        class: 'media-rule-switch',
        IsOn: row.enabled,
        MinWidth: 0,
        OnContent: `${t('media_settings_capture')}: ${row.value}`,
        OffContent: `${t('media_settings_capture')}: ${row.value}`,
        'onUpdate:IsOn': (enabled: boolean) =>
          emit(
            'update:value',
            props.value.map((item) => (item.value === row.value ? { ...item, enabled } : item)),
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
            props.value.filter((item) => item.value !== row.value),
          ),
      }),
  },
]);
</script>
<template>
  <div class="media-type-rules">
    <div class="media-type-toolbar">
      <WinTextInput
        v-model:value="query"
        class="media-type-search"
        :placeholder="t('media_filter')"
        :label="t('media_filter')"
      />
      <WinButton
        v-bind="{ Content: t('options_add_rule'), IsEnabled: value.length < (mime ? 100 : 200) }"
        @click="open()"
      />
    </div>
    <NDataTable
      class="media-rule-table"
      :columns="columns"
      :data="rows"
      :row-key="(row: MediaTypeRule) => row.value"
      :pagination="{ pageSize: 10 }"
      :scroll-x="620"
      size="small"
    />
    <SettingsDialog
      :show="Boolean(editor)"
      :title="t('media_settings_edit')"
      @update:show="!$event && (editor = undefined)"
    >
      <NForm v-if="editor" label-placement="top" @submit.prevent="save">
        <button type="submit" hidden />
        <NAlert v-if="error" type="error">{{ t('media_settings_invalid_rule') }}</NAlert>
        <NFormItem :label="mime ? 'MIME' : t('options_file_extension_list_label')"
          ><WinTextInput
            v-model:value="editor.value"
            :label="mime ? 'MIME' : t('options_file_extension_list_label')"
            :placeholder="mime ? 'video/*' : 'mp4'"
        /></NFormItem>
        <NFormItem :label="t('resources_type')"
          ><WinSelect
            v-model:value="editor.kind"
            :label="t('resources_type')"
            :options="kinds.map((value) => ({ value, label: kindLabel(value) }))"
        /></NFormItem>
        <NFormItem :label="t('resources_size')">
          <NSpace>
            <WinSelect
              v-model:value="editor.size.operator"
              :label="t('resources_size')"
              style="width: 150px"
              :options="
                (['any', '>', '>=', '<', '<=', '=', '!=', 'between'] as const).map((value) => ({
                  value,
                  label:
                    value === 'any'
                      ? t('media_settings_any_size')
                      : value === 'between'
                        ? t('media_settings_between')
                        : value,
                }))
              "
            />
            <template v-if="editor.size.operator !== 'any'">
              <WinNumberInput
                v-model:value="editor.size.value"
                :min="0"
                hide-spin
                style="width: 100px"
                :label="t('resources_size')"
              />
              <WinNumberInput
                v-if="editor.size.operator === 'between'"
                v-model:value="editor.size.upper"
                :min="editor.size.value"
                hide-spin
                style="width: 100px"
                :label="t('media_settings_upper')"
              />
              <WinSelect
                v-model:value="editor.size.unit"
                :label="t('resources_size')"
                style="width: 80px"
                :options="
                  (['B', 'KB', 'MB', 'GB'] as const).map((value) => ({ value, label: value }))
                "
              />
            </template>
          </NSpace>
        </NFormItem>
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

.media-type-rules {
  display: grid;
  gap: 16px;
}

.media-type-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
}

.media-type-search {
  flex: 0 1 280px;
}
</style>
