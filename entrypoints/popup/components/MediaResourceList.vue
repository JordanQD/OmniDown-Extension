<script setup lang="ts" generic="Row extends { key: string }">
import { computed, defineComponent, h, type VNode } from 'vue';
import { ListView } from 'winuionweb';

const props = defineProps<{ rows: Row[] }>();
const slots = defineSlots<{ default: (props: { row: Row }) => VNode[] }>();
const byKey = computed(() => new Map(props.rows.map((row) => [row.key, row])));

// Keep the WinUI item containers when a new discovery snapshot updates a row.
const items = computed<{ Key: string }[]>((previous) => {
  const existing = new Map(previous?.map((item) => [item.Key, item]));
  return props.rows.map(({ key }) => existing.get(key) ?? { Key: key });
});
const Item = defineComponent({
  props: { rowKey: { type: String, required: true } },
  setup(binding) {
    return () => {
      const row = byKey.value.get(binding.rowKey);
      return row ? slots.default({ row }) : null;
    };
  },
});
const itemTemplate = h('template', [h(Item, { rowKey: '{Binding Key}' })]);
</script>

<template>
  <ListView
    class="resource-list"
    role="list"
    v-bind="{
      ItemsSource: items,
      ItemTemplate: itemTemplate,
      SelectionMode: 'None',
      Height: 'Auto',
    }"
  />
</template>

<style scoped>
.resource-list :deep(.win-list-item) {
  min-height: 0;
  padding: 0;
}

.resource-list :deep(.win-list-item-content) {
  width: 100%;
}
</style>
