<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  Button as WinButton,
  ColorPicker,
  ExpanderBase as WinExpander,
  SettingsCard,
} from 'winuionweb';
import { WINDOWS_ACCENT_COLORS } from '@/lib/windows-colors';
import { useI18n } from '@/shared/i18n/engine';
import { systemUiPreferences } from '@/shared/system-ui';
import LanguageSection from './LanguageSection.vue';
import SettingField from './SettingField.vue';
import SettingsIcon from './SettingsIcon.vue';
import SettingsDialog from './SettingsDialog.vue';
import WinSelect from '@/shared/components/WinSelect.vue';

const props = defineProps<{
  theme: string;
  colorScheme: string;
  customAccent?: string;
  locale: string;
}>();
const emit = defineEmits<{
  'update:theme': [value: string];
  'update:colorScheme': [value: string];
  'update:locale': [value: string];
}>();
const { t } = useI18n();
const themeOptions = computed(() => [
  { value: 'system', label: t('options_theme_system', 'System') },
  { value: 'light', label: t('options_theme_light', 'Light') },
  { value: 'dark', label: t('options_theme_dark', 'Dark') },
]);
const colorOptions = computed(
  () =>
    [
      { value: 'system', label: t('options_theme_system', 'System') },
      { value: 'custom', label: t('options_color_custom', 'Custom') },
    ] as const,
);
const colorMode = computed(() => (props.colorScheme === 'system' ? 'system' : 'custom'));
const expanded = ref(true);
const pickerOpen = ref(false);
const pickerColor = ref('');

function setColorMode(mode: 'system' | 'custom'): void {
  pickerOpen.value = false;
  emit('update:colorScheme', mode === 'system' ? 'system' : (props.customAccent ?? '#0078D7'));
}

function choosePreset(color: string): void {
  pickerColor.value = color;
  emit('update:colorScheme', color);
}

function openPicker(): void {
  pickerColor.value =
    props.colorScheme === 'system'
      ? (systemUiPreferences.value?.accent ?? props.customAccent ?? '#0078D7')
      : props.colorScheme;
  pickerOpen.value = true;
}

function updatePicker(value: unknown): void {
  if (typeof value === 'string' && /^#[\da-f]{6}$/i.test(value))
    pickerColor.value = value.toUpperCase();
}

function savePicker(): void {
  if (pickerColor.value) emit('update:colorScheme', pickerColor.value);
  pickerOpen.value = false;
}

function setExpanded(value: boolean): void {
  expanded.value = value;
}
</script>

<template>
  <div class="settings-section">
    <SettingField icon="dark_theme" :label="t('options_section_appearance', 'Appearance')">
      <WinSelect
        :value="theme"
        :options="themeOptions"
        :label="t('options_section_appearance', 'Appearance')"
        @update:value="emit('update:theme', $event)"
      />
    </SettingField>

    <WinExpander
      class="accent-expander"
      v-bind="{
        Header: t('options_color_scheme', 'Color Scheme'),
        IsExpanded: expanded,
        Width: '100%',
        Padding: 0,
      }"
      v-on="{ 'update:IsExpanded': setExpanded }"
    >
      <template #HeaderIcon><SettingsIcon name="color" /></template>
      <template #HeaderControls>
        <WinSelect
          class="accent-mode-select"
          :value="colorMode"
          :options="colorOptions"
          :label="t('options_color_scheme', 'Color Scheme')"
          @update:value="setColorMode"
        />
      </template>
      <div class="accent-content">
        <div
          class="windows-swatches"
          role="group"
          :aria-label="t('options_color_scheme', 'Color Scheme')"
        >
          <button
            v-for="color in WINDOWS_ACCENT_COLORS"
            :key="color"
            class="color-swatch"
            type="button"
            :aria-label="color"
            :aria-pressed="colorScheme === color"
            :title="color"
            :style="{ '--swatch-color': color }"
            @click="choosePreset(color)"
          >
            <span v-if="colorScheme === color" class="swatch-check">
              <SettingsIcon name="checkmark" :size="15" />
            </span>
          </button>
        </div>
      </div>
      <SettingsCard
        class="custom-color-card"
        v-bind="{ Header: t('options_color_custom_label', 'Custom color') }"
      >
        <WinButton
          v-bind="{ Content: t('options_color_picker', 'Choose color') }"
          aria-haspopup="dialog"
          @click="openPicker"
        />
      </SettingsCard>
    </WinExpander>

    <SettingsDialog
      v-model:show="pickerOpen"
      :title="t('options_color_custom_label', 'Custom color')"
      :width="440"
    >
      <div class="custom-picker">
        <ColorPicker
          v-if="pickerOpen"
          v-bind="{
            Color: pickerColor,
            IsAlphaEnabled: false,
            IsHexInputVisible: true,
            IsColorPreviewVisible: true,
          }"
          v-on="{ 'update:Color': updatePicker }"
        />
      </div>
      <template #footer>
        <div class="custom-color-actions">
          <WinButton
            v-bind="{ Content: t('media_cancel', 'Cancel') }"
            @click="pickerOpen = false"
          />
          <WinButton
            v-bind="{ Content: t('options_save', 'Save'), Style: 'AccentButtonStyle' }"
            @click="savePicker"
          />
        </div>
      </template>
    </SettingsDialog>

    <LanguageSection :locale="locale" @update:locale="emit('update:locale', $event)" />
  </div>
</template>

<style scoped>
.accent-expander {
  --accent-content-inset: clamp(16px, 6vw, 58px);
  margin-block-end: 4px;
}

.accent-expander :deep(.win-expander-header) {
  min-height: 70px;
}

.accent-mode-select {
  width: 172px;
  max-width: min(172px, 32vw);
}

.accent-content {
  width: 100%;
  padding: 16px;
  padding-inline-start: var(--accent-content-inset);
}

.windows-swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(42px, 1fr));
  gap: 4px;
  width: 100%;
  max-width: 452px;
}

.color-swatch {
  display: grid;
  aspect-ratio: 1;
  place-items: end;
  padding: 1px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--swatch-color);
  cursor: pointer;
}

.color-swatch[aria-pressed='true'],
.color-swatch:hover {
  border-color: var(--text-primary);
}

.swatch-check {
  display: inline-flex;
  border-radius: 2px;
  background: var(--app-bg);
  color: var(--text-primary);
}

.accent-expander .custom-color-card {
  --settings-card-fill: transparent;
  min-height: 52px;
  margin-block-end: 0;
  border: 0;
  border-block-start: 1px solid var(--card-stroke);
}

.accent-expander .custom-color-card :deep(.win-settings-card-surface) {
  min-height: 50px;
  padding: 8px 16px;
  padding-inline-start: var(--accent-content-inset);
}

.custom-color-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.custom-picker {
  max-width: 100%;
  overflow-x: auto;
}
</style>
