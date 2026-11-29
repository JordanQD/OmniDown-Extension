<script setup lang="ts">
import WinSelect from '@/shared/components/WinSelect.vue';
import SettingField from './SettingField.vue';
import SettingToggle from './SettingToggle.vue';
import { NPopconfirm } from 'naive-ui';
import { computed, ref } from 'vue';
import WinTagsInput from './WinTagsInput.vue';
import { Button as WinButton, SelectorBar, SelectorBarItem } from 'winuionweb';
import { parseMediaSettings, type MediaSettings } from '@/lib/schema';
import { useI18n } from '@/shared/i18n/engine';
import MediaTypeRules from './MediaTypeRules.vue';
import MediaRegexRules from './MediaRegexRules.vue';
defineProps<{ value: MediaSettings; staged: boolean }>();
const emit = defineEmits<{ change: [patch: Partial<MediaSettings>] }>();
const { t } = useI18n();
const selected = ref<'extensions' | 'mime' | 'regex' | 'behavior'>('extensions');
const sections = computed(
  () =>
    [
      { id: 'extensions', label: t('options_file_extension_list_label') },
      { id: 'mime', label: 'MIME' },
      { id: 'regex', label: t('media_settings_regex') },
      { id: 'behavior', label: t('media_settings_behavior') },
    ] as const,
);

function selectSection(item: unknown): void {
  if (!item || typeof item !== 'object' || !('Tag' in item)) return;
  const section = sections.value.find(({ id }) => id === item.Tag);
  if (section) selected.value = section.id;
}
</script>
<template>
  <div class="settings-section media-settings">
    <SettingToggle
      icon="video"
      :label="t('media_discover')"
      :description="t('media_settings_capture_hint')"
      :value="value.enabled"
      @update:value="emit('change', { enabled: $event })"
    />
    <SettingField
      icon="history"
      :label="t('sniffer_tab')"
      :description="t(staged ? 'options_changes_indicator' : 'media_settings_autosave')"
    >
      <NPopconfirm @positive-click="emit('change', parseMediaSettings({}))">
        <template #trigger>
          <WinButton v-bind="{ Content: t('media_settings_restore') }" />
        </template>
        {{ t('media_settings_restore_hint') }}
      </NPopconfirm>
    </SettingField>
    <div class="media-selector">
      <SelectorBar v-on="{ 'update:SelectedItem': selectSection }">
        <SelectorBarItem
          v-for="section in sections"
          :key="section.id"
          v-bind="{ Text: section.label, Tag: section.id, IsSelected: section.id === 'extensions' }"
        />
      </SelectorBar>
    </div>
    <MediaTypeRules
      v-if="selected === 'extensions'"
      :value="value.extensions"
      @update:value="emit('change', { extensions: $event })"
    />
    <MediaTypeRules
      v-else-if="selected === 'mime'"
      key="mime"
      mime
      :value="value.mimeTypes"
      @update:value="emit('change', { mimeTypes: $event })"
    />
    <MediaRegexRules
      v-else-if="selected === 'regex'"
      :value="value.regexRules"
      @update:value="emit('change', { regexRules: $event })"
    />
    <div v-else class="media-behavior">
      <SettingToggle
        icon="history"
        :label="t('resources_preserve')"
        :value="value.preserveOnNavigation"
        @update:value="emit('change', { preserveOnNavigation: $event })"
      />
      <SettingToggle
        icon="arrow_sort"
        :label="t('media_settings_newest')"
        :value="value.newestFirst"
        @update:value="emit('change', { newestFirst: $event })"
      />
      <SettingToggle
        icon="flash"
        :label="t('media_settings_quick')"
        :description="t('media_settings_quick_hint')"
        :value="value.quickDownload"
        @update:value="emit('change', { quickDownload: $event })"
      />
      <SettingField icon="document" :label="t('media_settings_name_from')"
        ><WinSelect
          :value="value.nameFrom"
          style="width: 210px; max-width: 100%"
          :options="
            (['file', 'title'] as const).map((source) => ({
              value: source,
              label: t(`media_settings_name_from_${source}`),
            }))
          "
          @update:value="emit('change', { nameFrom: $event })"
      /></SettingField>
      <SettingField icon="globe" :label="t('options_site_rules_label')"
        ><WinSelect
          :value="value.siteMode"
          style="width: 210px; max-width: 100%"
          :options="
            (['exclude', 'include'] as const).map((mode) => ({
              value: mode,
              label: t(`media_settings_${mode}`),
            }))
          "
          @update:value="emit('change', { siteMode: $event })"
      /></SettingField>
      <WinTagsInput
        :max="100"
        :value="value.excludedHosts"
        :label="t('options_site_rules_label')"
        placeholder="*.example.com"
        @update:value="emit('change', { excludedHosts: $event })"
      />
    </div>
  </div>
</template>
<style scoped>
.media-settings {
  min-width: 0;
}
.media-selector {
  margin-block: 16px;
  overflow-x: auto;
}

.media-settings :deep(.media-rule-table :is(.n-data-table-th, .n-data-table-td):first-child) {
  padding-inline-start: var(--settings-card-icon-inset);
}

.media-settings :deep(.media-rule-table :is(.n-data-table-th, .n-data-table-td):last-child) {
  padding-inline-end: var(--settings-card-icon-inset);
}
</style>
