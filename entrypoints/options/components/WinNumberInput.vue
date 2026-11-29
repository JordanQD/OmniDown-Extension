<script setup lang="ts">
import { NumberBox } from 'winuionweb';

const props = defineProps<{
  value: number | null | undefined;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  hideSpin?: boolean;
}>();
const emit = defineEmits<{ 'update:value': [value: number | null] }>();

function update(value: number): void {
  if (!Number.isFinite(value)) emit('update:value', null);
  else emit('update:value', props.precision === 0 ? Math.round(value) : value);
}
</script>

<template>
  <div class="win-field-control win-number-control">
    <NumberBox
      v-bind="{
        Value: value ?? NaN,
        Minimum: min ?? -Infinity,
        Maximum: max ?? Infinity,
        SmallChange: step ?? 1,
        SpinButtonPlacementMode: hideSpin ? 'Hidden' : 'Inline',
        'AutomationProperties.Name': label,
        Width: '100%',
        MinWidth: 0,
      }"
      v-on="{ 'update:Value': update }"
    />
    <span v-if="$slots.suffix" class="win-number-suffix"><slot name="suffix" /></span>
  </div>
</template>

<style scoped>
.win-number-control {
  display: flex;
  align-items: center;
  gap: 8px;
}

.win-number-suffix {
  flex: none;
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
