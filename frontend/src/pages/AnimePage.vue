<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { animeList, type Anime } from '../data/content'

type AnimeStatus = 'all' | Anime['status']

const selectedStatus = ref<AnimeStatus>('all')

const statusOptions: Array<{ value: AnimeStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'watching', label: 'Watching' },
  { value: 'planned', label: 'Planned' },
  { value: 'completed', label: 'Completed' },
]

const statusLabels: Record<Anime['status'], string> = {
  watching: 'Watching',
  completed: 'Completed',
  planned: 'Planned',
}

const statusIcons: Record<Anime['status'], string> = {
  watching: '▶',
  completed: '✓',
  planned: '❤',
}

const visibleAnime = computed(() => {
  return selectedStatus.value === 'all'
    ? animeList
    : animeList.filter((anime) => anime.status === selectedStatus.value)
})

function progressPercentage(anime: Anime) {
  if (!anime.totalEpisodes) return 0
  return Math.min(100, Math.round((anime.progress / anime.totalEpisodes) * 100))
}

function progressWidth(anime: Anime) {
  if (!anime.totalEpisodes) return 0
  return Math.min(100, (anime.progress / anime.totalEpisodes) * 100)
}

function resetFilters() {
  selectedStatus.value = 'all'
}
</script>

<template>
  <div class="page-view anime-page">
    <PageHeader
      title="My Anime List"
      subtitle="Record my anime journey"
    />

    <section class="surface-card filter-panel anime-filter-panel" aria-label="Anime filters">
      <div class="filter-tabs anime-status-tabs">
        <button
          v-for="option in statusOptions"
          :key="option.value"
          type="button"
          class="filter-chip"
          :class="{ active: selectedStatus === option.value }"
          :aria-pressed="selectedStatus === option.value"
          @click="selectedStatus = option.value"
        >
          <span>{{ option.label }}</span>
        </button>
      </div>
    </section>

    <section class="anime-results" aria-live="polite">
      <TransitionGroup v-if="visibleAnime.length" name="card-list" tag="div" class="anime-grid">
        <article
          v-for="anime in visibleAnime"
          :key="anime.title"
          class="surface-card anime-card"
        >
          <div class="anime-cover">
            <a
              class="anime-cover-link"
              :href="anime.link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img :src="anime.cover" :alt="anime.title" loading="lazy" />
              <span class="anime-cover-hover" aria-hidden="true">
                <span class="anime-cover-play"><AppIcon name="anime-play" :size="24" /></span>
              </span>
            </a>
            <span class="anime-status" :class="`status-${anime.status}`">
              <span aria-hidden="true">{{ statusIcons[anime.status] }}</span>
              {{ statusLabels[anime.status] }}
            </span>
            <span class="anime-rating" :aria-label="`Rated ${anime.rating} out of 10`">
              <AppIcon name="anime-star" :size="12" />
              {{ anime.rating }}
            </span>
            <div v-if="anime.status === 'watching'" class="anime-progress">
              <div
                class="progress-track"
                role="progressbar"
                :aria-label="`${anime.title} episode progress`"
                :aria-valuenow="anime.progress"
                aria-valuemin="0"
                :aria-valuemax="anime.totalEpisodes"
              >
                <span
                  class="progress-value"
                  :style="{ width: `${progressWidth(anime)}%` }"
                ></span>
              </div>
              <strong>
                {{ anime.progress }}/{{ anime.totalEpisodes }} ({{ progressPercentage(anime) }}%)
              </strong>
            </div>
          </div>

          <div class="anime-card-body">
            <h3>{{ anime.title }}</h3>

            <p class="anime-description">{{ anime.description }}</p>

            <div class="anime-details">
              <dl class="anime-metadata">
                <div>
                  <dt>Year</dt>
                  <dd>{{ anime.year }}</dd>
                </div>
                <div>
                  <dt>Studio</dt>
                  <dd>{{ anime.studio }}</dd>
                </div>
              </dl>

              <div class="anime-genres" aria-label="Genres">
                <span v-for="genre in anime.genres" :key="genre">{{ genre }}</span>
              </div>
            </div>
          </div>
        </article>
      </TransitionGroup>

      <div v-else class="surface-card empty-state">
        <AppIcon name="film" :size="38" />
        <h2>No anime data available</h2>
        <button type="button" @click="resetFilters">Reset filters</button>
      </div>
    </section>
  </div>
</template>
