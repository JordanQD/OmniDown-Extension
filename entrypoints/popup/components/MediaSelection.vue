<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { NIcon } from 'naive-ui';
import { InfoBar, ProgressRing } from 'winuionweb';
import WinSelect from '@/shared/components/WinSelect.vue';
import PopupAction from './PopupAction.vue';
import { ChevronBackOutline } from '@vicons/ionicons5';
import type { MediaItem } from '@/lib/media/messages';
import { selectionError, type MediaSelection, type MediaTrack } from '@/lib/media/contracts';
import {
  mediaFailureKey,
  mediaTrackLabel,
  mediaSize,
  mediaDuration,
} from '@/lib/media/presentation';
import { useI18n } from '@/shared/i18n/engine';
const { t: i18n, effectiveLocale } = useI18n();

const props = defineProps<{ item: MediaItem; busy: boolean }>();
const emit = defineEmits<{
  inspect: [];
  downloadFile: [];
  refresh: [];
  cancel: [];
  submit: [selection: MediaSelection];
  back: [];
}>();
const operation = computed(() => props.item.operation);
const presentation = computed(() =>
  operation.value?.probe?.state === 'ready' ? operation.value.probe.presentation : null,
);
const form = ref<MediaSelection | null>(null);
let formProbeId = '';
watch(
  presentation,
  (value) => {
    if (value && operation.value && formProbeId !== operation.value.probeId) {
      form.value = { ...value.defaults };
      formProbeId = operation.value.probeId;
    }
  },
  { immediate: true },
);
/** A collection whose tracks could not be told apart lists them as one composition. */
function trackLabel(track: MediaTrack) {
  return track.id.startsWith('composition')
    ? i18n('resources_kind_collection')
    : mediaTrackLabel(track, effectiveLocale.value, i18n('media_includes_audio'));
}
const videoOptions = computed(
  () =>
    presentation.value?.tracks
      .filter((track) => ['video', 'muxed'].includes(track.type))
      .map((track) => ({
        label: trackLabel(track),
        value: track.id,
      })) ?? [],
);
const audioOptions = computed(
  () =>
    presentation.value?.tracks
      .filter((track) => {
        const video = presentation.value?.tracks.find((item) => item.id === form.value?.videoId);
        if (video?.type === 'muxed') return track.id === video.id;
        return track.type === 'audio' || (!video && track.type === 'muxed');
      })
      .map((track) => ({
        label: trackLabel(track),
        value: track.id,
      })) ?? [],
);
const subtitleOptions = computed(
  () =>
    presentation.value?.tracks
      .filter((track) => track.type === 'subtitle')
      .map((track) => ({
        label: trackLabel(track),
        value: track.id,
      })) ?? [],
);
const formatOptions = computed(
  () =>
    presentation.value?.formats.map((value) => ({
      label: value.toUpperCase(),
      value,
    })) ?? [],
);
watch(
  () => form.value?.videoId,
  (id) => {
    if (!form.value?.audioId || !presentation.value) return;
    const video = presentation.value.tracks.find((track) => track.id === id);
    const audio = presentation.value.tracks.find((track) => track.id === form.value?.audioId);
    if (video?.type === 'muxed') form.value.audioId = video.id;
    else if (video && audio?.type === 'muxed') {
      form.value.audioId =
        presentation.value.tracks.find((track) => track.type === 'audio')?.id ?? null;
    }
  },
);
watch(
  () => form.value?.format,
  (format) => {
    if (format === 'vtt' && form.value) {
      form.value.videoId = null;
      form.value.audioId = null;
      form.value.subtitleId ??= subtitleOptions.value[0]?.value ?? null;
    }
  },
);
const invalid = computed(() =>
  presentation.value && form.value ? selectionError(presentation.value, form.value) : null,
);
const pending = computed(
  () => operation.value && ['probing', 'submitting', 'cancelling'].includes(operation.value.state),
);
const canInspect = computed(
  () =>
    ['hls', 'dash'].includes(props.item.kind) &&
    (!operation.value || ['failed', 'cancelled'].includes(operation.value.state)),
);
const unsupported = computed(() => props.item.kind === 'embedded' || props.item.method !== 'GET');
const fileKind = computed(() =>
  ['file', 'fragment', 'subtitle', 'image', 'json'].includes(props.item.kind),
);
const ready = computed(() =>
  Boolean(presentation.value && form.value && operation.value?.state === 'ready'),
);
function submit() {
  if (form.value && !invalid.value) emit('submit', { ...form.value });
}
</script>

<template>
  <section class="media-selection" :aria-label="i18n('media_options')" :aria-busy="busy">
    <header class="media-heading">
      <h3 id="media-options-heading" tabindex="-1">
        {{ item.filename || item.title || i18n('media_source') }}
      </h3>
      <p class="media-meta">
        {{
          item.kind === 'embedded'
            ? i18n('media_waiting')
            : ['hls', 'dash'].includes(item.kind)
              ? item.kind.toUpperCase()
              : i18n(`resources_kind_${item.kind}`)
        }}
        · {{ mediaSize(item.size, effectiveLocale, i18n('media_size_unknown')) }}
      </p>
    </header>
    <InfoBar
      v-if="unsupported"
      v-bind="{
        IsOpen: true,
        IsClosable: false,
        Message: item.kind === 'embedded' ? i18n('media_waiting') : i18n('media_unsupported'),
      }"
    />
    <InfoBar
      v-if="operation?.error"
      v-bind="{
        IsOpen: true,
        IsClosable: false,
        Severity: 'Error',
        Message: i18n(mediaFailureKey(operation.error)),
      }"
    />
    <div v-if="pending" class="media-progress" role="status" aria-live="polite">
      <ProgressRing v-if="!operation?.error" v-bind="{ Width: 20, Height: 20, IsActive: true }" />
      <span>{{
        operation?.state === 'submitting'
          ? i18n('media_confirming')
          : operation?.state === 'cancelling'
            ? i18n('media_cancelling')
            : i18n('media_loading')
      }}</span>
    </div>
    <InfoBar
      v-if="operation?.state === 'submitted' || item.sentToDesktop"
      v-bind="{
        IsOpen: true,
        IsClosable: false,
        Severity: 'Success',
        Message: i18n('media_submitted'),
      }"
    />
    <InfoBar
      v-if="operation?.state === 'cancelled'"
      v-bind="{ IsOpen: true, IsClosable: false, Message: i18n('media_cancelled') }"
    />
    <form v-if="presentation && form && ready" class="media-form" @submit.prevent="submit">
      <p class="media-meta">
        {{
          presentation.live
            ? i18n('media_live')
            : presentation.durationMs === null
              ? i18n('media_duration_unknown')
              : mediaDuration(presentation.durationMs, effectiveLocale)
        }}
      </p>
      <div class="media-field">
        <span>{{ i18n('media_video') }}</span>
        <WinSelect
          v-model:value="form.videoId"
          :options="[{ value: null, label: i18n('media_no_video') }, ...videoOptions]"
          :disabled="busy"
          :label="i18n('media_video')"
        />
      </div>
      <div class="media-field">
        <span>{{ i18n('media_audio') }}</span>
        <WinSelect
          v-model:value="form.audioId"
          :options="[{ value: null, label: i18n('media_no_audio') }, ...audioOptions]"
          :disabled="busy"
          :label="i18n('media_audio')"
        />
      </div>
      <div class="media-field">
        <span>{{ i18n('media_subtitles') }}</span>
        <WinSelect
          v-model:value="form.subtitleId"
          :options="[{ value: null, label: i18n('media_no_subtitles') }, ...subtitleOptions]"
          :disabled="busy"
          :label="i18n('media_subtitles')"
        />
      </div>
      <div class="media-field">
        <span>{{ i18n('media_format') }}</span>
        <WinSelect
          v-model:value="form.format"
          :options="formatOptions"
          :disabled="busy"
          :label="i18n('media_format')"
        />
      </div>
      <InfoBar
        v-if="invalid"
        v-bind="{
          IsOpen: true,
          IsClosable: false,
          Severity: 'Warning',
          Message: i18n('media_invalid'),
        }"
      />
    </form>
    <p v-if="canInspect && !unsupported" class="media-meta">
      {{ i18n('media_inspect_hint') }}
    </p>
    <!-- Leaving sits at the start, the next step at the end, in every state. -->
    <footer class="media-actions">
      <PopupAction @click="emit('back')">
        <template #icon>
          <NIcon><ChevronBackOutline /></NIcon>
        </template>
        {{ i18n('media_back') }}
      </PopupAction>
      <span class="media-actions__space" />
      <template v-if="ready && presentation">
        <PopupAction :disabled="busy" @click="emit('cancel')">{{
          i18n('media_cancel')
        }}</PopupAction>
        <PopupAction accent :disabled="busy || Boolean(invalid)" :busy="busy" @click="submit">{{
          presentation.live ? i18n('media_record') : i18n('media_download')
        }}</PopupAction>
      </template>
      <PopupAction
        v-else-if="fileKind && !unsupported"
        accent
        :busy="busy"
        @click="emit('downloadFile')"
        >{{ i18n('media_download') }} · {{ i18n('media_original') }}</PopupAction
      >
      <template v-else-if="!fileKind && !unsupported && operation?.state !== 'submitted'">
        <PopupAction v-if="pending" :disabled="busy" @click="emit('cancel')">{{
          i18n('media_cancel')
        }}</PopupAction>
        <PopupAction v-if="pending && operation?.error" :busy="busy" @click="emit('refresh')">{{
          i18n('media_retry')
        }}</PopupAction>
        <PopupAction v-if="canInspect" accent :busy="busy" @click="emit('inspect')">{{
          i18n('media_inspect')
        }}</PopupAction>
      </template>
    </footer>
  </section>
</template>

<style scoped>
.media-selection {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
h3 {
  font-size: 15px;
  overflow-wrap: anywhere;
  line-height: 1.45;
}
.media-meta {
  color: var(--color-on-surface-variant);
  font-size: 12px;
}
.media-heading {
  display: grid;
  gap: 4px;
}
.media-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 4px;
  min-width: 0;
}
.media-actions__space {
  flex: 1;
}
.media-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  min-height: 32px;
}
.media-form,
.media-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.media-field {
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
