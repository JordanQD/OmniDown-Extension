<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/shared/i18n/engine';
import { SUPPORTED_LOCALES, type LocaleEntry } from '@/shared/i18n/locales';
import SettingField from './SettingField.vue';
import WinSelect from '@/shared/components/WinSelect.vue';

const { t, effectiveLocale } = useI18n();
const props = defineProps<{ locale: string }>();
const emit = defineEmits<{ 'update:locale': [value: string] }>();

function displayLabel(entry: LocaleEntry): string {
  return entry.endonym === entry.exonym ? entry.endonym : `${entry.endonym} / ${entry.exonym}`;
}

const sortedLocales = [...SUPPORTED_LOCALES].sort((a, b) => a.exonym.localeCompare(b.exonym));
const systemLabel = computed(() => {
  const label = t('options_theme_system', 'System');
  const entry =
    props.locale === 'auto' && sortedLocales.find(({ id }) => id === effectiveLocale.value);
  return entry ? `${label} · ${displayLabel(entry)}` : label;
});

const languageOptions = computed(() => [
  { value: 'auto', label: systemLabel.value },
  ...sortedLocales.map((entry) => ({ value: entry.id, label: displayLabel(entry) })),
]);
</script>

<template>
  <SettingField icon="local_language" :label="t('options_section_language', 'Language')">
    <WinSelect
      :value="locale"
      :options="languageOptions"
      :label="t('options_section_language', 'Language')"
      style="--settings-control-width: 360px"
      @update:value="emit('update:locale', $event)"
    />
  </SettingField>
</template>
