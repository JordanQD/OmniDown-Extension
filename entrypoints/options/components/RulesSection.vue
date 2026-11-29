<script lang="ts" setup>
import WinNumberInput from './WinNumberInput.vue';
import WinSelect from '@/shared/components/WinSelect.vue';
import SettingField from './SettingField.vue';
import SettingToggle from './SettingToggle.vue';

/** Download rule settings section. */
import { computed } from 'vue';
import WinTagsInput from './WinTagsInput.vue';
import CollapsePanel from '@/shared/components/CollapsePanel.vue';
import type {
  DuplicateDownloadGuardSettings,
  FileExtensionRuleAction,
  FileExtensionRuleSettings,
  MinimumFileSizeSettings,
  SiteRule,
} from '@/lib/schema';
import { useI18n } from '@/shared/i18n/engine';
import { normalizeFileExtensionList } from '@/lib/file-extensions';
import SiteRulesSection from './SiteRulesSection.vue';

defineProps<{
  duplicateGuard: DuplicateDownloadGuardSettings;
  minimumFileSize: MinimumFileSizeSettings;
  fileExtensionRule: FileExtensionRuleSettings;
  siteRules: SiteRule[];
}>();

const emit = defineEmits<{
  'update:duplicateGuard': [value: Partial<DuplicateDownloadGuardSettings>];
  'update:minimumFileSize': [value: Partial<MinimumFileSizeSettings>];
  'update:fileExtensionRule': [value: Partial<FileExtensionRuleSettings>];
  addSiteRule: [rule: Omit<SiteRule, 'id'>];
  removeSiteRule: [id: string];
}>();

const { t: i18n } = useI18n();

const unknownSizeOptions = computed(() => [
  {
    label: i18n('options_min_size_unknown_intercept', 'Send to OmniDown'),
    value: 'intercept' as const,
  },
  {
    label: i18n('options_min_size_unknown_skip', 'Use browser'),
    value: 'skip' as const,
  },
]);

const extensionActionOptions = computed(() => [
  {
    label: i18n('options_file_extension_action_intercept', 'Send to OmniDown'),
    value: 'intercept' as const,
  },
  {
    label: i18n('options_file_extension_action_skip', 'Use browser'),
    value: 'skip' as const,
  },
]);
</script>

<template>
  <div class="settings-section">
    <section class="settings-group">
      <div class="rule-block">
        <SettingToggle
          icon="document_copy"
          :label="i18n('options_duplicate_guard_label', 'Duplicate Download Guard')"
          :value="duplicateGuard.enabled"
          @update:value="emit('update:duplicateGuard', { enabled: $event })"
        />

        <CollapsePanel :open="duplicateGuard.enabled">
          <div class="settings-subpanel rule-fields">
            <SettingField
              icon="timer"
              :label="i18n('options_duplicate_guard_window_label', 'Guard Window')"
            >
              <WinNumberInput
                :value="duplicateGuard.windowSeconds"
                :min="1"
                :max="300"
                :precision="0"
                :step="1"
                style="width: 132px"
                @update:value="
                  (v: number | null) => emit('update:duplicateGuard', { windowSeconds: v ?? 10 })
                "
              >
                <template #suffix>{{ i18n('options_seconds_suffix', 's') }}</template>
              </WinNumberInput>
            </SettingField>
          </div>
        </CollapsePanel>
      </div>

      <div class="rule-block">
        <SettingToggle
          icon="filter"
          :label="i18n('options_file_extension_rule_label', 'File Extension Rule')"
          :value="fileExtensionRule.enabled"
          @update:value="emit('update:fileExtensionRule', { enabled: $event })"
        />

        <CollapsePanel :open="fileExtensionRule.enabled">
          <div class="settings-subpanel rule-fields">
            <SettingField
              icon="document_multiple"
              :label="i18n('options_file_extension_list_label', 'Extensions')"
            >
              <WinTagsInput
                :value="fileExtensionRule.extensions"
                :label="i18n('options_file_extension_list_label', 'Extensions')"
                :placeholder="i18n('options_file_extension_list_placeholder', 'Add extension')"
                style="max-width: 420px"
                @update:value="
                  (value: string[]) =>
                    emit('update:fileExtensionRule', {
                      extensions: normalizeFileExtensionList(value),
                    })
                "
              />
            </SettingField>

            <SettingField
              icon="document_search"
              :label="i18n('options_file_extension_listed_action_label', 'Listed extensions')"
            >
              <WinSelect
                :value="fileExtensionRule.listedAction"
                :options="extensionActionOptions"
                style="width: 210px"
                @update:value="
                  (value: FileExtensionRuleAction) =>
                    emit('update:fileExtensionRule', { listedAction: value })
                "
              />
            </SettingField>

            <SettingField
              icon="document_bullet_list"
              :label="i18n('options_file_extension_unknown_action_label', 'Unknown extension')"
            >
              <WinSelect
                :value="fileExtensionRule.unknownAction"
                :options="extensionActionOptions"
                style="width: 210px"
                @update:value="
                  (value: FileExtensionRuleAction) =>
                    emit('update:fileExtensionRule', { unknownAction: value })
                "
              />
            </SettingField>
          </div>
        </CollapsePanel>
      </div>

      <div class="rule-block">
        <SettingToggle
          icon="filter"
          :label="i18n('options_min_size_label', 'Small File Filter')"
          :value="minimumFileSize.enabled"
          @update:value="emit('update:minimumFileSize', { enabled: $event })"
        />

        <CollapsePanel :open="minimumFileSize.enabled">
          <div class="settings-subpanel rule-fields">
            <SettingField
              icon="arrow_sort"
              :label="i18n('options_min_size_value_label', 'File smaller than')"
            >
              <WinNumberInput
                :value="minimumFileSize.sizeMb"
                :min="0"
                :step="1"
                style="width: 132px"
                @update:value="
                  (v: number | null) => emit('update:minimumFileSize', { sizeMb: v ?? 0 })
                "
              >
                <template #suffix>MB</template>
              </WinNumberInput>
            </SettingField>

            <SettingField
              icon="document_search"
              :label="i18n('options_min_size_unknown_label', 'When size is unknown')"
            >
              <WinSelect
                :value="minimumFileSize.unknownSizeAction"
                :options="unknownSizeOptions"
                style="width: 210px"
                @update:value="
                  (value: 'intercept' | 'skip') =>
                    emit('update:minimumFileSize', { unknownSizeAction: value })
                "
              />
            </SettingField>
          </div>
        </CollapsePanel>
      </div>
    </section>

    <section class="settings-group">
      <h3 class="settings-group-title">
        {{ i18n('options_site_rules_label', 'Site Rules') }}
      </h3>
      <SiteRulesSection
        :rules="siteRules"
        @add="emit('addSiteRule', $event)"
        @remove="emit('removeSiteRule', $event)"
      />
    </section>
  </div>
</template>

<style scoped>
.rule-fields {
  padding-inline: 0;
}
</style>
