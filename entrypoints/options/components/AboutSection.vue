<script setup lang="ts">
import { computed, ref } from 'vue';
import { ExpanderBase as WinExpander } from 'winuionweb';
import appIcon from '@/assets/icons/omnidown.png';
import { useI18n } from '@/shared/i18n/engine';
import SettingsIcon from './SettingsIcon.vue';

defineProps<{ appName: string; version: string }>();

const { t } = useI18n();
const expanded = ref(true);
function setExpanded(value: boolean): void {
  expanded.value = value;
}

const repository = 'https://github.com/JordanQD/OmniDown-Extension';
const credits = computed(() => [
  {
    name: t('options_about_upstream', 'Upstream project'),
    url: 'https://github.com/AnInsomniacy/rayburst-connect',
  },
  { name: 'WinUIonWeb', url: 'https://github.com/Furry-Xiyi/WinUIonWeb' },
]);
</script>

<template>
  <WinExpander
    class="about-expander"
    v-bind="{
      Header: appName,
      Description: t('options_about_description', 'Browser companion for OmniDown.'),
      IsExpanded: expanded,
      Width: '100%',
      Padding: 0,
    }"
    v-on="{ 'update:IsExpanded': setExpanded }"
  >
    <template #HeaderIcon><img :src="appIcon" alt="" width="20" height="20" /></template>
    <template #HeaderControls
      ><span class="about-version">{{ version }}</span></template
    >
    <div class="about-details">
      <a
        class="about-row"
        :href="`${repository}/tree/connect-v2`"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>{{ t('options_website', 'Website') }}</span>
        <SettingsIcon name="open" :size="16" />
      </a>
      <a class="about-row" :href="`${repository}/issues`" target="_blank" rel="noopener noreferrer">
        <span>{{ t('options_about_feedback', 'Report issues or suggest features') }}</span>
        <SettingsIcon name="open" :size="16" />
      </a>
      <div class="about-credits">
        <h3>{{ t('options_about_credits', 'Acknowledgments') }}</h3>
        <ul>
          <li v-for="credit in credits" :key="credit.name">
            <a :href="credit.url" target="_blank" rel="noopener noreferrer">{{ credit.name }}</a>
          </li>
        </ul>
      </div>
    </div>
  </WinExpander>
</template>

<style scoped>
.about-expander {
  --about-padding: 16px;
  --about-icon-column: 40px;
}

.about-expander :deep(.win-expander-header) {
  min-height: 70px;
  padding-inline: var(--about-padding) 0;
}

.about-expander :deep(.win-expander-header-icon) {
  margin-inline: 0 calc(var(--about-icon-column) - 20px);
}

.about-version {
  color: var(--text-secondary);
  font-size: 13px;
}

.about-details {
  display: grid;
  gap: 4px;
  padding-block: 4px 8px;
}

.about-row,
.about-credits {
  padding: 12px var(--about-padding);
  padding-inline-start: calc(var(--about-padding) + var(--about-icon-column));
}

.about-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 52px;
  border-block-end: 1px solid var(--card-stroke);
  color: inherit;
  text-decoration: none;
}

.about-row:hover {
  background: var(--subtle-secondary);
}

.about-row svg {
  flex: none;
}

.about-credits h3 {
  margin: 0;
  font: inherit;
}

.about-credits ul {
  display: grid;
  justify-items: start;
  gap: 8px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}

.about-credits a {
  color: var(--color-primary);
}
</style>
