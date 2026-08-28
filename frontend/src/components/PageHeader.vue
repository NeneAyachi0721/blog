<script setup lang="ts">
withDefaults(defineProps<{ title: string; subtitle?: string; eyebrow?: string }>(), {
  subtitle: '',
  eyebrow: '',
})
</script>

<template>
  <header class="page-heading">
    <span v-if="eyebrow" class="page-eyebrow">{{ eyebrow }}</span>
    <h1>{{ title }}</h1>
    <p v-if="subtitle">{{ subtitle }}</p>
  </header>
</template>
