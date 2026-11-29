<script setup lang="ts">
import { PasswordBox, TextBox } from 'winuionweb';

defineProps<{
  value: string;
  label?: string;
  placeholder?: string;
  password?: boolean;
  invalid?: boolean;
  multiline?: boolean;
  readOnly?: boolean;
}>();
const emit = defineEmits<{ 'update:value': [value: string] }>();

function update(value: string): void {
  emit('update:value', value);
}
</script>

<template>
  <div class="win-field-control">
    <PasswordBox
      v-if="password"
      v-bind="{
        Password: value,
        PlaceholderText: placeholder,
        PasswordRevealMode: 'Peek',
        'AutomationProperties.Name': label,
        Width: '100%',
        MinWidth: 0,
      }"
      v-on="{ 'update:Password': update }"
    />
    <TextBox
      v-else
      v-bind="{
        Text: value,
        PlaceholderText: placeholder,
        BorderBrush: invalid ? 'var(--color-error)' : '',
        AcceptsReturn: multiline,
        TextWrapping: multiline ? 'Wrap' : 'NoWrap',
        IsReadOnly: readOnly,
        'AutomationProperties.Name': label,
        Width: '100%',
        MinWidth: 0,
      }"
      v-on="{ 'update:Text': update }"
    />
  </div>
</template>
