<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { albums } from '../data/albums'

const selectedTag = ref('all')
const tags = [...new Set(albums.flatMap((album) => album.tags))].sort()
const visibleAlbums = computed(() =>
  selectedTag.value === 'all'
    ? albums
    : albums.filter((album) => album.tags.includes(selectedTag.value)),
)

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN').format(new Date(`${value}T00:00:00`))
}

function tagCount(tag: string) {
  return tag === 'all'
    ? albums.length
    : albums.filter((album) => album.tags.includes(tag)).length
}
</script>

<template>
  <section class="feature-page gallery-page">
    <div class="feature-page__surface gallery-page__surface surface-card">
      <PageHeader title="Albums" subtitle="Record beautiful moments in life" />

      <div class="filter-tabs gallery-filter-tabs" role="group" aria-label="Album tags">
        <button
          v-for="tag in ['all', ...tags]"
          :key="tag"
          class="filter-tab"
          :class="{ 'is-active': selectedTag === tag }"
          type="button"
          :aria-pressed="selectedTag === tag"
          @click="selectedTag = tag"
        >
          <AppIcon v-if="tag === 'all'" name="grid" :size="14" />
          <span>{{ tag === 'all' ? 'All' : tag }}</span>
          <span class="filter-tab-count">({{ tagCount(tag) }})</span>
        </button>
      </div>

      <div v-if="visibleAlbums.length" id="albums-grid" class="albums-grid">
        <RouterLink
          v-for="album in visibleAlbums"
          :key="album.id"
          :to="`/albums/${album.id}/`"
          class="album-card"
        >
          <div class="album-card__cover">
            <img :src="album.cover" :alt="album.title" loading="lazy" decoding="async" />
            <div class="album-card__badges">
              <span v-if="album.encrypted" aria-label="Password protected">
                <AppIcon name="gallery-lock" :size="13" />
              </span>
              <span>{{ album.photoCount }} photos</span>
            </div>
            <div class="album-card__overlay">
              <h3>{{ album.title }}</h3>
              <p>{{ album.description }}</p>
              <div class="album-card__meta">
                <time :datetime="album.date">{{ formatDate(album.date) }}</time>
                <span><AppIcon name="gallery-location" :size="13" /> {{ album.location }}</span>
              </div>
              <div class="album-card__tags">
                <span v-for="tag in album.tags.slice(0, 4)" :key="tag">{{ tag }}</span>
              </div>
            </div>
          </div>
        </RouterLink>
      </div>

      <div v-else class="empty-state">
        <AppIcon name="material-symbols:search-off-rounded" :size="36" />
        <p>No matching albums</p>
      </div>
    </div>
  </section>
</template>
