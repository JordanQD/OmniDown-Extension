<script setup lang="ts" generic="T extends string | number | null">
import { ComboBox } from 'winuionweb';
import { computed } from 'vue';

const props = defineProps<{
  value: T;
  options: readonly { value: T; label: string }[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{ 'update:value': [value: T] }>();
const selectedItem = computed(() => props.options.find(({ value }) => value === props.value));

function update(_sender: unknown, { AddedItems }: { AddedItems: unknown[] }): void {
  const [item] = AddedItems;
  if (!item || typeof item !== 'object' || !('value' in item)) return;
  const selected = props.options.find(({ value }) => value === item.value);
  if (selected && selected.value !== props.value) emit('update:value', selected.value);
}
</script>

<template>
  <div class="win-field-control">
    <ComboBox
      v-bind="{
        ItemsSource: options,
        SelectedItem: selectedItem,
        DisplayMemberPath: 'label',
        PlaceholderText: placeholder ?? label,
        IsEnabled: !disabled,
        Width: '100%',
        MinWidth: 0,
        MaxDropDownHeight: 360,
      }"
      v-on="{ SelectionChanged: update }"
    />
  </div>
</template>
