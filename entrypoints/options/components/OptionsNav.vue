<script lang="ts" setup>
/** Left-rail navigation for the Options page. */
import SettingsIcon from './SettingsIcon.vue';
import { useI18n } from '@/shared/i18n/engine';
import appIcon from '@/assets/icons/omnidown.png';

defineProps<{
  active: string;
  appName: string;
}>();
const emit = defineEmits<{ select: [id: string] }>();

const { t } = useI18n();

const sections = [
  {
    id: 'connection',
    icon: 'link',
    label: () => t('options_section_connection', 'Connection'),
  },
  {
    id: 'behavior',
    icon: 'arrow_download',
    label: () => t('options_section_behavior', 'Download'),
  },
  { id: 'media', icon: 'video', label: () => t('sniffer_tab') },
  { id: 'rules', icon: 'list', label: () => t('options_section_rules', 'Rules') },
  {
    id: 'appearance',
    icon: 'color',
    label: () => t('options_section_appearance', 'Appearance'),
  },
  {
    id: 'diagnostics',
    icon: 'toolbox',
    label: () => t('options_section_maintenance', 'Maintenance'),
  },
  { id: 'about', icon: 'info', label: () => t('options_section_about', 'About') },
];
</script>

<template>
  <nav class="options-nav">
    <header class="nav-brand">
      <img :src="appIcon" alt="" width="24" height="24" />
      <span>{{ appName }}</span>
    </header>
    <div class="nav-items">
      <button
        v-for="s in sections"
        :key="s.id"
        type="button"
        :class="[
          'nav-item',
          { 'nav-item--active': active === s.id, 'nav-item--about': s.id === 'about' },
        ]"
        :aria-current="active === s.id ? 'page' : undefined"
        @click="emit('select', s.id)"
      >
        <SettingsIcon :name="s.icon" :size="18" class="nav-item__icon" />
        <span class="nav-item__label">{{ s.label() }}</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.options-nav {
  display: flex;
  flex-direction: column;
  align-self: flex-start;
  position: sticky;
  top: 0;
  height: 100dvh;
  min-width: 0;
  padding: 0 0 12px 12px;
  flex: 0 0 clamp(200px, 22vw, 228px);
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 54px;
  padding: 0 10px 0 16px;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.nav-brand img {
  flex: none;
}

.nav-items {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-height: 0;
  overflow: auto;
  padding: 2px 4px 0;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  flex: none;
  gap: 16px;
  height: 36px;
  padding: 0 12px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: start;
  transition:
    background-color 0.15s cubic-bezier(0.2, 0, 0, 1),
    color 0.15s cubic-bezier(0.2, 0, 0, 1);
}

.nav-item--about {
  margin-block-start: auto;
}

.nav-item:hover {
  background: color-mix(in srgb, var(--color-on-surface) 6%, transparent);
  color: var(--color-on-surface);
}

.nav-item--active,
.nav-item--active:hover {
  background: var(--subtle-secondary, var(--color-surface-container-high));
  color: var(--text-primary);
}

.nav-item--active::before {
  position: absolute;
  inset-inline-start: 0;
  top: 25%;
  width: 3px;
  height: 50%;
  border-radius: 2px;
  background: var(--accent-base);
  content: '';
}

.nav-item__icon {
  flex-shrink: 0;
}

.nav-item__label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* A horizontal rail keeps settings reachable on narrow viewports. */
@media (max-width: 640px) {
  .options-nav {
    flex: none;
    position: static;
    height: auto;
    width: 100%;
    padding: 0 8px;
  }

  .nav-items {
    flex-direction: row;
    overflow-x: auto;
  }

  .nav-item {
    gap: 8px;
  }

  .nav-item--about {
    margin-block-start: 0;
    margin-inline-start: auto;
  }
}
</style>
