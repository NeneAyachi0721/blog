<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    icon: string
    fallback?: string
    color?: string
    size?: number
  }>(),
  {
    fallback: '●',
    color: '',
    size: 20,
  },
)

const loaded = ref(false)
const failed = ref(false)

const source = computed(() => {
  const separator = props.icon.indexOf(':')
  const collection = separator > 0 ? props.icon.slice(0, separator) : 'mdi'
  const name = separator > 0 ? props.icon.slice(separator + 1) : props.icon
  const base = `https://api.iconify.design/${encodeURIComponent(collection)}/${encodeURIComponent(name)}.svg`
  return props.color ? `${base}?color=${encodeURIComponent(props.color)}` : base
})

watch(source, () => {
  loaded.value = false
  failed.value = false
})
</script>

<template>
  <span
    class="iconify-image"
    :style="{ width: `${size}px`, height: `${size}px`, color }"
    aria-hidden="true"
  >
    <span v-if="!loaded || failed" class="iconify-image__fallback">{{ fallback }}</span>
    <img
      v-show="loaded && !failed"
      :src="source"
      alt=""
      :width="size"
      :height="size"
      loading="eager"
      @load="loaded = true"
      @error="failed = true"
    />
  </span>
</template>

<style scoped>
.iconify-image {
  position: relative;
  display: inline-grid;
  flex: none;
  place-items: center;
}

.iconify-image__fallback {
  font-family: inherit;
  font-size: 1em;
  font-weight: inherit;
  line-height: inherit;
}

.iconify-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
