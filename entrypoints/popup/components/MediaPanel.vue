<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, ref, resolveComponent, watch } from 'vue';
import { browser } from 'wxt/browser';
import { z } from '@/lib/validation';
import { NIcon } from 'naive-ui';
import {
  Button as WinButton,
  CheckBox,
  InfoBar,
  MenuFlyout,
  ProgressRing,
  ToggleSwitch,
} from 'winuionweb';
import WinSelect from '@/shared/components/WinSelect.vue';
import WinTextInput from '@/shared/components/WinTextInput.vue';
import MediaResourceList from './MediaResourceList.vue';
import PopupAction from './PopupAction.vue';
import {
  sendMediaCommand,
  type MediaCommand,
  type MediaItem,
  type MediaList,
} from '@/lib/media/messages';
import { mediaFailureKey, mediaSize } from '@/lib/media/presentation';
import { countMediaResources, groupMediaResources, isMediaResource } from '@/lib/media/resources';
import { useI18n } from '@/shared/i18n/engine';
import { usePolling } from '@/shared/use-polling';
import { MEDIA_SESSION_KEY, parseMediaSettings, parseDownloadSettings } from '@/lib/schema';
import { loadSnapshot } from '@/lib/storage';
import MediaSelection from './MediaSelection.vue';
import MediaControls from './MediaControls.vue';
import MediaPreview from './MediaPreview.vue';
import CollapsePanel from '@/shared/components/CollapsePanel.vue';
import {
  CopyOutline,
  DownloadOutline,
  ListOutline,
  PlayCircleOutline,
  OptionsOutline,
  EllipsisHorizontalOutline,
  RefreshOutline,
  OpenOutline,
  CheckmarkOutline,
  ChevronDownOutline,
  FilmOutline,
  DocumentOutline,
  LayersOutline,
  GlobeOutline,
} from '@vicons/ionicons5';

const props = withDefaults(defineProps<{ active?: boolean; expanded?: boolean }>(), {
  active: true,
});
const { t, tSub, effectiveLocale } = useI18n();
const ButtonFlyout = resolveComponent('Button.Flyout');
const MenuFlyoutItem = resolveComponent('MenuFlyoutItem');
const state = ref<MediaList | null>(null);
const tabId = ref<number>();
const allTabs = ref(false);
const query = ref('');
const kind = ref('all');
const sort = ref('time');
const selectedId = ref('');
const checked = ref(new Set<string>());
const error = ref('');
function clearError(open: boolean): void {
  if (!open) error.value = '';
}
const busy = ref(false);
const rowBusy = ref(new Set<string>());
const downloadIntent = ref('');
const preferences = ref(parseMediaSettings({}));
const loading = ref(true);
const toolsOpen = ref(false);
/** The page the workspace reads, named in its header. */
const page = ref<{ title: string; url: string; icon: string }>();
const pageHost = computed(() => {
  try {
    return page.value ? new URL(page.value.url).hostname : '';
  } catch {
    return '';
  }
});
/** A wide workspace keeps its tools in a column beside the list. */
const split = ref(false);
let wideQuery: ReturnType<typeof window.matchMedia> | undefined;
const followWidth = () => (split.value = Boolean(props.expanded && wideQuery?.matches));
function describe(tab: { title?: string; url?: string; favIconUrl?: string } | undefined) {
  page.value = tab?.url?.startsWith('http')
    ? { title: tab.title || tab.url, url: tab.url, icon: tab.favIconUrl ?? '' }
    : undefined;
}
const preview = ref<MediaItem>();
/** Turns of the rescan icon; each click spins it once. */
const scanTurns = ref(0);
const selected = computed(() => state.value?.items.find((item) => item.id === selectedId.value));
const resourceCount = computed(() => countMediaResources(state.value?.items ?? []));
const hasFilter = computed(() => Boolean(query.value.trim()) || kind.value !== 'all');
/** Resources matching the search, before the type filter. */
const searched = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return (state.value?.items ?? []).filter(
    (item) =>
      isMediaResource(item) &&
      `${item.title} ${item.filename} ${item.url} ${item.mime}`.toLowerCase().includes(needle),
  );
});
const filtered = computed(() => {
  const values = searched.value.filter((item) => kind.value === 'all' || item.kind === kind.value);
  return values.sort((a, b) =>
    sort.value === 'size'
      ? (b.size ?? 0) - (a.size ?? 0)
      : sort.value === 'name'
        ? (a.filename || a.title).localeCompare(b.filename || b.title)
        : preferences.value.newestFirst
          ? b.firstSeen - a.firstSeen
          : a.firstSeen - b.firstSeen,
  );
});
/** Complete videos made of track files come first; their files show on request. */
const expandedGroups = ref(new Set<string>());
const groupKey = (item: MediaItem) => `${item.tabId}:${item.frameId}:${item.documentId}`;
type Row =
  | { key: string; item: MediaItem; member: boolean; group?: undefined }
  | { key: string; group: MediaItem[]; item?: undefined };
const rows = computed<Row[]>(() => {
  const entries = groupMediaResources(filtered.value);
  return [
    ...entries.filter((entry): entry is MediaItem[] => Array.isArray(entry)),
    ...entries.filter((entry): entry is MediaItem => !Array.isArray(entry)),
  ].flatMap((entry): Row[] => {
    if (!Array.isArray(entry)) return [{ key: entry.id, item: entry, member: false }];
    const key = groupKey(entry[0]!);
    return [
      { key, group: entry },
      ...(expandedGroups.value.has(key)
        ? entry.map((item) => ({ key: item.id, item, member: true }))
        : []),
    ];
  });
});
/** Rows a selection can reach; a collapsed complete video keeps its files out. */
const visibleItems = computed(() =>
  rows.value.flatMap((row) => (row.item && row.item.method === 'GET' ? [row.item] : [])),
);
/** What a batch action takes: the checked resources the filters show. */
const checkedItems = computed(() => filtered.value.filter((item) => checked.value.has(item.id)));
const allVisibleChecked = computed(
  () =>
    visibleItems.value.length > 0 && visibleItems.value.every((item) => checked.value.has(item.id)),
);
const someVisibleChecked = computed(() =>
  visibleItems.value.some((item) => checked.value.has(item.id)),
);
function toggleVisible() {
  const value = !allVisibleChecked.value;
  visibleItems.value.forEach((item) => toggle(item.id, value));
}
function toggleGroup(key: string) {
  const next = new Set(expandedGroups.value);
  if (!next.delete(key)) next.add(key);
  expandedGroups.value = next;
}
function groupSize(group: MediaItem[]) {
  return group.every((item) => item.size !== null)
    ? group.reduce((sum, item) => sum + (item.size ?? 0), 0)
    : null;
}
const scopes = computed(() => [
  { value: 'current', label: t('resources_current') },
  { value: 'all', label: t('resources_other') },
]);
const sorts = computed(() => [
  { value: 'time', label: t('resources_time') },
  { value: 'size', label: t('resources_size') },
  { value: 'name', label: t('resources_name') },
]);
const showFilters = computed(() => resourceCount.value >= 4 || hasFilter.value);
const kindIcons = {
  fragment: LayersOutline,
  file: DocumentOutline,
  hls: FilmOutline,
};
/** Types with their counts under the current search; the chosen one stays even at zero. */
const kinds = computed(() => {
  const counts = new Map<string, number>();
  for (const item of searched.value) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  if (kind.value !== 'all' && !counts.has(kind.value)) counts.set(kind.value, 0);
  const prominent = Object.entries(kindIcons).flatMap(([value, icon]) => {
    const count = counts.get(value);
    return count === undefined ? [] : [{ value, count, icon }];
  });
  const others = [...counts]
    .filter(([value]) => !Object.hasOwn(kindIcons, value))
    .map(([value, count]) => ({ value, count, icon: undefined }));
  return [
    { value: 'all', count: searched.value.length, icon: undefined },
    ...prominent,
    ...others,
  ].map(({ value, count, icon }) => {
    const label =
      value === 'all'
        ? t('resources_all')
        : ['hls', 'dash', 'json'].includes(value)
          ? value.toUpperCase()
          : t(`resources_kind_${value}`);
    return {
      value,
      content: h('span', { class: 'resource-kind-label' }, [
        icon ? h(NIcon, { size: 14, 'aria-hidden': 'true' }, () => h(icon)) : null,
        label,
        h('span', { class: 'resource-kind-count' }, ` ${count}`),
      ]),
    };
  });
});
/** One type needs no chips to choose it. */
const showKinds = computed(() => kinds.value.length > 2 || kind.value !== 'all');
const pending = computed(() =>
  Boolean(
    selected.value?.operation &&
    ['probing', 'submitting', 'cancelling'].includes(selected.value.operation.state),
  ),
);
let disposed = false;
let refreshing = false;
let refreshFailed = false;
async function refresh() {
  if (disposed || props.active === false || tabId.value === undefined || refreshing) return true;
  refreshing = true;
  try {
    if (pending.value && selected.value)
      await sendMediaCommand({
        type: 'MEDIA_POLL',
        tabId: selected.value.tabId,
        candidateId: selected.value.id,
      });
    state.value = await sendMediaCommand({
      type: 'MEDIA_LIST',
      tabId: allTabs.value ? -1 : tabId.value,
    });
    const ids = new Set(state.value.items.map((item) => item.id));
    checked.value = new Set([...checked.value].filter((id) => ids.has(id)));
    // A failed refresh is over once one succeeds; its notice must not outlive it.
    if (refreshFailed) error.value = '';
    refreshFailed = false;
    return true;
  } catch (cause) {
    error.value = mediaFailureKey(cause instanceof Error ? cause.message : 'operation_failed');
    refreshFailed = true;
    return false;
  } finally {
    refreshing = false;
    loading.value = false;
  }
}
const poller = usePolling({ fn: refresh, baseIntervalMs: 1500, maxIntervalMs: 10000 });
watch(pending, (value) => (value ? poller.start() : poller.stop()));
watch([allTabs, () => props.active], () => {
  selectedId.value = '';
  void refresh();
});
function setDiscoveryEnabled(enabled: boolean): void {
  if (tabId.value !== undefined) {
    void command({ type: 'MEDIA_ENABLE', tabId: tabId.value, enabled });
  }
}

async function command(value: MediaCommand) {
  const id = 'candidateId' in value ? value.candidateId : undefined;
  if (id ? rowBusy.value.has(id) : busy.value) return;
  if (id) rowBusy.value = new Set([...rowBusy.value, id]);
  else busy.value = true;
  error.value = '';
  try {
    await sendMediaCommand(value);
    await refresh();
  } catch (cause) {
    error.value = mediaFailureKey(cause instanceof Error ? cause.message : 'operation_failed');
  } finally {
    if (id) {
      const next = new Set(rowBusy.value);
      next.delete(id);
      rowBusy.value = next;
    } else busy.value = false;
  }
}
async function select(item: MediaItem) {
  downloadIntent.value = '';
  selectedId.value = item.id;
  if (
    ['hls', 'dash'].includes(item.kind) &&
    (!item.operation || ['submitted', 'cancelled', 'failed'].includes(item.operation.state))
  )
    await command({ type: 'MEDIA_PROBE', tabId: item.tabId, candidateId: item.id });
}
async function download(item: MediaItem) {
  if (rowBusy.value.has(item.id)) return;
  if (['hls', 'dash'].includes(item.kind)) {
    await select(item);
    if (preferences.value.quickDownload) downloadIntent.value = item.id;
  } else await command({ type: 'MEDIA_DOWNLOAD_FILE', tabId: item.tabId, candidateId: item.id });
}
watch([downloadIntent, selected], async () => {
  const item = selected.value;
  if (!item || downloadIntent.value !== item.id || item.operation?.probe?.state !== 'ready') return;
  const presentation = item.operation.probe.presentation;
  downloadIntent.value = '';
  if (
    presentation.live ||
    presentation.tracks.filter((track) => ['video', 'muxed'].includes(track.type)).length > 1 ||
    presentation.tracks.filter((track) => track.type === 'audio').length > 1 ||
    presentation.tracks.some((track) => track.type === 'subtitle')
  )
    return;
  await command({
    type: 'MEDIA_SUBMIT',
    tabId: item.tabId,
    candidateId: item.id,
    selection: presentation.defaults,
  });
  if (selected.value?.operation?.state === 'submitted') selectedId.value = '';
});
function sourceName(item: MediaItem) {
  const value = item.filename || item.title || item.url;
  const characters = Array.from(value);
  return characters.length > 32
    ? {
        prefix: characters.slice(0, -16).join(''),
        suffix: characters.slice(-16).join(''),
        full: value,
      }
    : { prefix: value, suffix: '', full: value };
}
/** Secondary actions surface with the row's hover or focus; download always shows. */
function rowActions(item: MediaItem) {
  return [
    {
      key: 'copy',
      icon: CopyOutline,
      label: t('resources_copy'),
      secondary: true,
      run: () => copy(item.url),
    },
    ...(['hls', 'dash'].includes(item.kind)
      ? [
          {
            key: 'inspect',
            icon: ListOutline,
            label: t('media_inspect'),
            secondary: true,
            run: () => select(item),
          },
        ]
      : []),
    ...(!['json', 'subtitle', 'embedded', 'collection'].includes(item.kind)
      ? [
          {
            key: 'preview',
            icon: PlayCircleOutline,
            label: t('resources_preview'),
            // An open preview keeps its control in reach.
            secondary: preview.value?.id !== item.id,
            run: () => {
              preview.value = preview.value?.id === item.id ? undefined : item;
            },
          },
        ]
      : []),
    {
      key: sent(item) ? 'downloaded' : 'download',
      icon: sent(item) ? CheckmarkOutline : DownloadOutline,
      label: t('media_download'),
      secondary: false,
      run: () => download(item),
    },
  ];
}
const footerTools = computed(() => [
  { key: 'scan', icon: RefreshOutline, label: t('media_scan'), run: rescan },
  ...(props.expanded
    ? []
    : [{ key: 'page', icon: OpenOutline, label: t('resources_expand'), run: openPage }]),
]);
function sent(item: MediaItem) {
  return item.sentToDesktop || item.operation?.state === 'submitted';
}
function rescan() {
  scanTurns.value += 1;
  if (tabId.value !== undefined) void command({ type: 'MEDIA_RESCAN', tabId: tabId.value });
}
function toggle(id: string, value: boolean) {
  const item = state.value?.items.find((candidate) => candidate.id === id);
  if (value && (!item || item.kind === 'embedded' || item.method !== 'GET')) return;
  const next = new Set(checked.value);
  if (value) next.add(id);
  else next.delete(id);
  checked.value = next;
}
async function batch(action: 'download' | 'copy' | 'clear') {
  const items = checkedItems.value;
  if (action === 'copy') {
    await navigator.clipboard.writeText(items.map((item) => item.url).join('\n'));
    return;
  }
  if (action === 'download') {
    busy.value = true;
    error.value = '';
    try {
      const result: unknown = await browser.runtime.sendMessage({
        type: 'MEDIA_BATCH',
        tabId: tabId.value,
        ids: items.map((item) => item.id),
      });
      if (result && typeof result === 'object' && 'error' in result)
        throw new Error(String(result.error));
      z.object({ ok: z.literal(true) }).parse(result);
      await refresh();
    } catch (cause) {
      error.value = mediaFailureKey(cause instanceof Error ? cause.message : 'operation_failed');
    } finally {
      busy.value = false;
    }
  } else
    for (const item of items)
      await command({ type: 'MEDIA_CLEAR', tabId: item.tabId, candidateId: item.id });
}
function copy(url: string) {
  void navigator.clipboard.writeText(url);
}
const actions = computed(() => [
  ...(props.expanded ? [] : [{ key: 'sidebar', label: t('resources_sidebar') }]),
  { key: 'settings', label: t('media_settings_title') },
  { key: 'all', label: t('resources_select_all') },
  { key: 'invert', label: t('resources_invert') },
  { key: 'copy', label: t('resources_copy'), disabled: !checked.value.size },
  { key: 'clear', label: t('media_clear'), disabled: !checked.value.size },
]);
function action(value: string) {
  if (value === 'sidebar') void openSidebar();
  else if (value === 'settings')
    void browser.tabs.create({ url: browser.runtime.getURL('/options.html') + '#media' });
  else if (value === 'all') visibleItems.value.forEach((item) => toggle(item.id, true));
  else if (value === 'invert')
    visibleItems.value.forEach((item) => toggle(item.id, !checked.value.has(item.id)));
  else if (value === 'copy' || value === 'clear') void batch(value);
}
async function openPage() {
  await browser.tabs.create({ url: browser.runtime.getURL('/media.html') + `?tab=${tabId.value}` });
}
async function openSidebar() {
  if (import.meta.env.FIREFOX) {
    const sidebar: unknown = Reflect.get(browser, 'sidebarAction');
    if (
      sidebar &&
      typeof sidebar === 'object' &&
      'open' in sidebar &&
      typeof sidebar.open === 'function'
    )
      await sidebar.open();
  } else if (tabId.value !== undefined) await browser.sidePanel.open({ tabId: tabId.value });
}
const changed: Parameters<typeof browser.storage.onChanged.addListener>[0] = (change, area) => {
  if (area === 'session' && change[MEDIA_SESSION_KEY]) void refresh();
  if (area === 'local' && change.settings)
    preferences.value = parseDownloadSettings(change.settings.newValue).mediaDiscovery;
};
const activated: Parameters<typeof browser.tabs.onActivated.addListener>[0] = (info) => {
  if (props.expanded && !new URL(window.location.href).searchParams.has('tab')) {
    tabId.value = info.tabId;
    selectedId.value = '';
    void browser.tabs.get(info.tabId).then(describe, () => describe(undefined));
    void refresh();
  }
};
onMounted(async () => {
  wideQuery = window.matchMedia('(min-width: 920px)');
  wideQuery.addEventListener('change', followWidth);
  followWidth();
  // The workspace has room to show its tools from the start.
  if (split.value) toolsOpen.value = true;
  preferences.value = (await loadSnapshot()).settings.mediaDiscovery;
  const supplied = Number(new URL(window.location.href).searchParams.get('tab'));
  const tab =
    supplied > 0
      ? await browser.tabs.get(supplied)
      : (await browser.tabs.query({ active: true, currentWindow: true }))[0];
  if (disposed) return;
  if (tab?.id !== undefined && tab.url?.startsWith('http')) tabId.value = tab.id;
  describe(tab);
  await refresh();
  loading.value = false;
  browser.storage.onChanged.addListener(changed);
  browser.tabs.onActivated.addListener(activated);
});
onUnmounted(() => {
  wideQuery?.removeEventListener('change', followWidth);
  disposed = true;
  poller.stop();
  browser.storage.onChanged.removeListener(changed);
  browser.tabs.onActivated.removeListener(activated);
});
</script>
<template>
  <section class="resources" :class="{ expanded }" :aria-busy="busy || loading">
    <div v-if="loading" class="resource-state">
      <ProgressRing v-bind="{ Width: 24, Height: 24, IsActive: true }" />
    </div>
    <p v-else-if="tabId === undefined" class="resource-state">{{ t('media_open_page') }}</p>
    <template v-else>
      <div class="resource-head">
        <header class="resource-toolbar">
          <div v-if="expanded" class="resource-page">
            <span class="resource-page__icon" aria-hidden="true"
              ><img
                v-if="page?.icon && !allTabs"
                :src="page.icon"
                alt=""
                width="20"
                height="20" /><NIcon v-else :size="18"><GlobeOutline /></NIcon
            ></span>
            <div class="resource-page__text">
              <h1 :title="allTabs ? undefined : page?.title">
                {{ allTabs ? t('resources_other') : page?.title || t('resources_current') }}
              </h1>
              <span v-if="!allTabs && pageHost">{{ pageHost }}</span>
            </div>
          </div>
          <WinSelect
            class="resource-scope"
            :value="allTabs ? 'all' : 'current'"
            :options="scopes"
            :label="t('media_sources')"
            @update:value="allTabs = $event === 'all'"
          />
          <span class="toolbar-space" />
          <ToggleSwitch
            class="resource-discovery"
            :title="t('media_discover')"
            v-bind="{
              IsOn: state?.enabled ?? false,
              MinWidth: 0,
              OnContent: t('media_discover'),
              OffContent: t('media_discover'),
            }"
            v-on="{ 'update:IsOn': setDiscoveryEnabled }"
          />
          <WinButton
            v-if="split"
            v-bind="{ Style: toolsOpen ? 'AccentButtonStyle' : 'DefaultButtonStyle' }"
            :aria-expanded="toolsOpen"
            @click="toolsOpen = !toolsOpen"
          >
            {{ t('resources_tools') }}
          </WinButton>
          <WinButton
            v-else
            :title="t('resources_tools')"
            :aria-expanded="toolsOpen"
            v-bind="{
              Width: 32,
              Height: 32,
              Padding: '0',
              Style: toolsOpen ? 'AccentButtonStyle' : 'SubtleButtonStyle',
              'AutomationProperties.Name': t('resources_tools'),
            }"
            @click="toolsOpen = !toolsOpen"
          >
            <NIcon :size="16" aria-hidden="true"><OptionsOutline /></NIcon>
          </WinButton>
        </header>
        <CollapsePanel v-if="!split" :open="toolsOpen"
          ><div class="resource-tools">
            <MediaControls
              v-if="tabId !== undefined"
              :tab-id="selected?.tabId ?? tabId"
              :active="toolsOpen"
            /></div
        ></CollapsePanel>
      </div>
      <InfoBar
        v-if="error"
        v-bind="{ IsOpen: true, Severity: 'Error', Message: t(error) }"
        v-on="{ 'update:IsOpen': clearError }"
      />
      <div
        :class="[
          'resource-body',
          { 'resource-body--split': split, 'resource-body--tools': split && toolsOpen },
        ]"
      >
        <div class="resource-stage">
          <Transition :name="selected ? 'media-forward' : 'media-back'">
            <MediaSelection
              v-if="selected"
              :key="selected.id"
              :item="selected"
              :busy="busy || rowBusy.has(selected.id)"
              @back="
                selectedId = '';
                downloadIntent = '';
              "
              @inspect="
                command({ type: 'MEDIA_PROBE', tabId: selected.tabId, candidateId: selected.id })
              "
              @refresh="refresh"
              @cancel="
                command({ type: 'MEDIA_CANCEL', tabId: selected.tabId, candidateId: selected.id })
              "
              @download-file="
                command({
                  type: 'MEDIA_DOWNLOAD_FILE',
                  tabId: selected.tabId,
                  candidateId: selected.id,
                })
              "
              @submit="
                command({
                  type: 'MEDIA_SUBMIT',
                  tabId: selected.tabId,
                  candidateId: selected.id,
                  selection: $event,
                })
              "
            />
            <div v-else key="catalog" class="resource-catalog">
              <!-- Filters earn their space once the list is long enough to need them. -->
              <CollapsePanel :open="showFilters">
                <div class="resource-filters">
                  <WinTextInput
                    v-model:value="query"
                    class="resource-search"
                    :placeholder="t('media_filter')"
                    :label="t('media_filter')"
                  />
                  <WinSelect
                    v-model:value="sort"
                    class="resource-sort"
                    :options="sorts"
                    :label="t('resources_sort')"
                  />
                </div>
                <div
                  v-if="showKinds"
                  class="resource-kinds"
                  role="group"
                  :aria-label="t('resources_type')"
                >
                  <WinButton
                    v-for="option in kinds"
                    :key="option.value"
                    class="resource-kind"
                    :aria-pressed="kind === option.value"
                    v-bind="{
                      Style: kind === option.value ? 'AccentButtonStyle' : 'DefaultButtonStyle',
                      CornerRadius: '16',
                      Padding: '10,4',
                      Content: option.content,
                    }"
                    @click="kind = option.value"
                  />
                </div>
              </CollapsePanel>
              <div
                v-if="visibleItems.length > 1 || expanded || allTabs || hasFilter"
                class="resource-list-head"
              >
                <CheckBox
                  v-if="visibleItems.length > 1"
                  :aria-label="t('resources_select_all')"
                  v-bind="{
                    IsThreeState: true,
                    IsChecked: !allVisibleChecked && someVisibleChecked ? null : allVisibleChecked,
                    MinWidth: 0,
                  }"
                  v-on="{ 'update:IsChecked': toggleVisible }"
                />
                <span class="resource-summary">{{
                  tSub('sniffer_results', [String(filtered.length), String(resourceCount)])
                }}</span>
              </div>
              <MediaResourceList v-if="rows.length" :rows="rows" v-slot="{ row }">
                <div class="resource-item" role="listitem" @keydown.enter.stop @keydown.space.stop>
                  <article v-if="row.group" class="resource-row resource-row--tracks">
                    <span class="resource-tracks-icon" aria-hidden="true"
                      ><NIcon :size="18"><FilmOutline /></NIcon
                    ></span>
                    <button
                      class="resource-title"
                      :aria-expanded="expandedGroups.has(row.key)"
                      @click="toggleGroup(row.key)"
                    >
                      <strong :title="row.group[0]!.title">{{
                        row.group[0]!.title || t('media_track_files')
                      }}</strong>
                      <span
                        >{{ tSub('media_tracks', [String(row.group.length)]) }} ·
                        {{
                          mediaSize(groupSize(row.group), effectiveLocale, t('media_size_unknown'))
                        }}</span
                      >
                      <small v-if="allTabs">{{ row.group[0]!.title }}</small>
                    </button>
                    <div class="row-actions">
                      <WinButton
                        :title="t('media_track_files')"
                        :aria-expanded="expandedGroups.has(row.key)"
                        v-bind="{
                          Style: 'SubtleButtonStyle',
                          Width: 32,
                          Height: 32,
                          Padding: '0',
                          'AutomationProperties.Name': t('media_track_files'),
                        }"
                        @click="toggleGroup(row.key)"
                      >
                        <NIcon
                          :size="16"
                          class="resource-expand"
                          :class="{ 'resource-expand--open': expandedGroups.has(row.key) }"
                          ><ChevronDownOutline
                        /></NIcon>
                      </WinButton>
                    </div>
                  </article>
                  <article
                    v-else-if="row.item"
                    :class="['resource-row', { 'resource-row--member': row.member }]"
                  >
                    <CheckBox
                      :aria-label="row.item.filename || row.item.title"
                      v-bind="{
                        IsChecked: checked.has(row.item.id),
                        IsEnabled: row.item.method === 'GET',
                        MinWidth: 0,
                      }"
                      v-on="{
                        'update:IsChecked': (value: unknown) =>
                          toggle(row.item!.id, value === true),
                      }"
                    />
                    <button class="resource-title" @click="select(row.item)">
                      <strong :title="sourceName(row.item).full"
                        ><span class="name-prefix">{{ sourceName(row.item).prefix }}</span
                        ><span class="name-suffix">{{ sourceName(row.item).suffix }}</span></strong
                      >
                      <span
                        >{{
                          ['hls', 'dash'].includes(row.item.kind)
                            ? row.item.kind.toUpperCase()
                            : t(`resources_kind_${row.item.kind}`)
                        }}
                        <template v-if="!['hls', 'dash'].includes(row.item.kind)">
                          ·
                          {{
                            mediaSize(row.item.size, effectiveLocale, t('media_size_unknown'))
                          }}</template
                        ></span
                      >
                      <small v-if="allTabs">{{ row.item.title }}</small>
                      <small v-if="row.item.downloadError || row.item.operation?.error">{{
                        t(
                          mediaFailureKey(
                            row.item.downloadError ||
                              row.item.operation?.error ||
                              'operation_failed',
                          ),
                        )
                      }}</small>
                      <small
                        v-else-if="
                          row.item.sentToDesktop || row.item.operation?.state === 'submitted'
                        "
                        >{{ t('media_submitted') }}</small
                      >
                    </button>
                    <div class="row-actions">
                      <div
                        v-for="rowAction in rowActions(row.item)"
                        :key="rowAction.key"
                        class="row-action"
                        :class="{ 'row-action--secondary': rowAction.secondary }"
                      >
                        <WinButton
                          :title="rowAction.label"
                          v-bind="{
                            Style: 'SubtleButtonStyle',
                            Width: 32,
                            Height: 32,
                            Padding: '0',
                            Foreground: rowAction.secondary
                              ? undefined
                              : 'var(--AccentTextFillColorPrimaryBrush)',
                            IsEnabled:
                              rowAction.key !== 'download' ||
                              (row.item.method === 'GET' && !rowBusy.has(row.item.id)),
                            'AutomationProperties.Name': rowAction.label,
                          }"
                          @click="rowAction.run()"
                        >
                          <ProgressRing
                            v-if="rowAction.key === 'download' && rowBusy.has(row.item.id)"
                            v-bind="{ Width: 14, Height: 14, IsActive: true }"
                          />
                          <NIcon v-else :size="16" aria-hidden="true"
                            ><component :is="rowAction.icon"
                          /></NIcon>
                        </WinButton>
                      </div>
                    </div>
                  </article>
                  <MediaPreview
                    v-if="row.item && preview?.id === row.item.id"
                    :item="row.item"
                    @close="preview = undefined"
                  />
                </div>
              </MediaResourceList>
              <p v-else class="resource-state">{{ t('media_none') }}</p>
              <footer class="resource-actions">
                <WinButton
                  :title="t('resources_tools')"
                  v-bind="{
                    Style: 'SubtleButtonStyle',
                    Width: 32,
                    Height: 32,
                    Padding: '0',
                    'AutomationProperties.Name': t('resources_tools'),
                  }"
                >
                  <NIcon :size="16" aria-hidden="true"><EllipsisHorizontalOutline /></NIcon>
                  <ButtonFlyout>
                    <MenuFlyout v-bind="{ Placement: 'TopEdgeAlignedLeft' }">
                      <MenuFlyoutItem
                        v-for="entry in actions"
                        :key="entry.key"
                        v-bind="{ Text: entry.label, IsEnabled: !entry.disabled }"
                        v-on="{ Click: () => action(entry.key) }"
                      />
                    </MenuFlyout>
                  </ButtonFlyout>
                </WinButton>
                <WinButton
                  v-for="tool in footerTools"
                  :key="tool.key"
                  :title="tool.label"
                  v-bind="{
                    Style: 'SubtleButtonStyle',
                    Width: 32,
                    Height: 32,
                    Padding: '0',
                    'AutomationProperties.Name': tool.label,
                  }"
                  @click="tool.run()"
                >
                  <NIcon
                    :size="16"
                    aria-hidden="true"
                    :class="{ 'resource-scan': tool.key === 'scan' }"
                    :style="
                      tool.key === 'scan'
                        ? { transform: 'rotate(' + scanTurns + 'turn)' }
                        : undefined
                    "
                    ><component :is="tool.icon"
                  /></NIcon>
                </WinButton>
                <span class="toolbar-space" />
                <PopupAction
                  v-if="visibleItems.length > 1 || checkedItems.length"
                  accent
                  :busy="busy"
                  :disabled="!checkedItems.length"
                  @click="batch('download')"
                  >{{ t('media_download') }} · {{ checkedItems.length }}</PopupAction
                >
              </footer>
            </div></Transition
          >
        </div>
        <aside
          v-if="split"
          class="resource-rail"
          :inert="!toolsOpen"
          :aria-label="t('resources_tools')"
        >
          <div class="resource-rail__sheet">
            <MediaControls
              v-if="tabId !== undefined"
              :tab-id="selected?.tabId ?? tabId"
              :active="toolsOpen"
            />
          </div>
        </aside>
      </div>
    </template>
  </section>
</template>
<style scoped>
.resource-summary {
  color: var(--color-on-surface-variant);
  font-size: 12px;
}

.resource-list-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 24px;
  padding: 0 4px 6px;
}

.resource-kinds {
  display: flex;
  gap: 6px;
  padding-block: 2px 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.resource-kind {
  flex: none;
}

.resource-kind:not(.AccentButtonStyle) {
  --ButtonBackground: var(--SubtleFillColorSecondaryBrush);
  --ButtonBackgroundPointerOver: var(--SubtleFillColorTertiaryBrush);
}

:deep(.resource-kind-label) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

:deep(.resource-kind-count) {
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.resources {
  --resource-gutter: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-inline: var(--resource-gutter);
  min-width: 0;
}
.resource-state {
  margin: 24px auto;
  text-align: center;
  color: var(--text-secondary);
}
.resource-tools {
  margin-bottom: 4px;
  padding: 10px 2px 2px;
  border-bottom: 1px solid var(--color-outline-variant);
}
.resource-scan {
  transition: transform 0.5s var(--m3-ease-emphasized);
}
.resources.expanded {
  max-height: none;
  max-width: 1280px;
  margin: auto;
  padding: 12px 28px 24px;
}
/* The workspace names the page it reads. */
.resources.expanded .resource-toolbar {
  gap: 10px;
  min-height: 52px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-outline-variant);
}
.resources.expanded .resource-toolbar .toolbar-space {
  display: none;
}
.resource-page {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.resource-page__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-lg);
  background: var(--color-surface-container-low);
  color: var(--color-on-surface-variant);
}
.resource-page__icon img {
  display: block;
  width: 20px;
  height: 20px;
}
.resource-page__text {
  display: grid;
  min-width: 0;
}
.resource-page__text h1 {
  margin: 0;
  overflow: hidden;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.resource-page__text span {
  color: var(--color-on-surface-variant);
  font-size: 12px;
}
/* Beside the list, the tools open as a column that the list makes room for. */
.resource-body--split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 0px;
  column-gap: 0;
  padding-top: 8px;
  transition:
    grid-template-columns 0.3s var(--m3-ease-emphasized),
    column-gap 0.3s var(--m3-ease-emphasized);
}
.resource-body--tools {
  grid-template-columns: minmax(0, 1fr) 360px;
  column-gap: 28px;
}
.resource-rail {
  min-width: 0;
  overflow: clip;
  opacity: 0;
  transition: opacity 0.2s var(--m3-ease-emphasized);
}
.resource-body--tools .resource-rail {
  opacity: 1;
}
.resource-rail__sheet {
  position: sticky;
  top: 16px;
  width: 360px;
  box-sizing: border-box;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  padding: 14px 14px 12px;
  border-radius: var(--radius-xl);
  background: var(--color-surface-container-low);
  scrollbar-width: thin;
}
.resource-toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 36px;
}
.resource-scope {
  width: min(148px, 45%);
}

.resource-discovery :deep(.win-switch-label) {
  display: none;
}
.toolbar-space {
  flex: 1;
}
.resource-stage {
  position: relative;
}
.resource-catalog {
  display: flex;
  flex-direction: column;
}
.resource-filters {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-bottom: 8px;
}
.resource-search {
  flex: 1;
  min-width: 0;
}
.resource-sort {
  flex: 0 0 104px;
}
.resource-row {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px 6px 8px 10px;
  border-radius: 4px;
  content-visibility: auto;
  contain-intrinsic-size: auto 60px;
  transition: background-color 0.2s var(--m3-ease-emphasized);
}
.resource-title {
  min-width: 0;
  flex: 1;
  display: grid;
  gap: 3px;
  text-align: start;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
}
.row-actions {
  display: flex;
  flex-shrink: 0;
}
.row-action {
  width: 32px;
  overflow: clip;
}
/* In the popup a row shows only its download until it is hovered or focused. */
.resources:not(.expanded) .row-actions .row-action--secondary {
  width: 0;
  opacity: 0;
  pointer-events: none;
  transition:
    width 0.2s var(--m3-ease-emphasized),
    opacity 0.15s var(--m3-ease-emphasized);
}
.resources:not(.expanded) .resource-row:is(:hover, :focus-within) .row-action--secondary {
  width: 32px;
  opacity: 1;
  pointer-events: auto;
}
@media (hover: none) {
  .resources:not(.expanded) .row-actions .row-action--secondary {
    width: 32px;
    opacity: 1;
    pointer-events: auto;
  }
}
.resource-title strong {
  display: flex;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}
.resource-title span,
.resource-title small {
  font-size: 12px;
  color: var(--color-on-surface-variant);
}
.resource-title:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 4px;
  border-radius: var(--radius-sm);
}
/* A complete video made of track files, and its files when expanded. */
.resource-row--tracks {
  background: color-mix(in srgb, var(--color-primary-container) 26%, transparent);
}
.resource-row--tracks:hover {
  background: color-mix(in srgb, var(--color-primary-container) 40%, transparent);
}
.resource-row--tracks .resource-title strong {
  display: block;
}
.resource-tracks-icon {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  width: 16px;
  color: var(--color-primary);
}
.resource-row--member {
  padding-inline-start: 20px;
  animation: resource-member-in 0.2s var(--m3-ease-emphasized);
}
@keyframes resource-member-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
}
.resource-expand {
  transition: transform 0.2s var(--m3-ease-emphasized);
}
.resource-expand--open {
  transform: rotate(180deg);
}
.resource-row:has(.win-checkbox[aria-checked='true']) {
  background: color-mix(in srgb, var(--color-primary-container) 30%, transparent);
}
.resource-actions {
  display: flex;
  gap: 4px;
  align-items: center;
  position: sticky;
  bottom: 0;
  z-index: 1;
  padding: 8px var(--resource-gutter) 12px;
  border-block-start: 1px solid var(--DividerStrokeColorDefaultBrush);
  background: var(--SolidBackgroundFillColorBaseBrush, var(--app-bg));
}

.resources:not(.expanded) .resource-actions {
  margin-inline: calc(-1 * var(--resource-gutter));
}
@media (max-width: 440px) {
  .resources.expanded {
    padding: 8px 16px;
  }
}
.resource-title strong span {
  font: inherit;
  color: inherit;
}
.name-prefix {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.name-suffix {
  flex-shrink: 0;
}
</style>
