<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { timeline, type TimelineItem } from '../data/content'

type TimelineFilter = 'all' | TimelineItem['type']

const selectedType = ref<TimelineFilter>('all')

const typeLabels: Record<TimelineItem['type'], string> = {
  education: 'Education',
  work: 'Work Experience',
  project: 'Project Experience',
  achievement: 'Achievements',
}

const typeIcons: Record<TimelineItem['type'], string> = {
  education: 'material-symbols:school',
  work: 'material-symbols:work',
  project: 'material-symbols:code',
  achievement: 'material-symbols:emoji-events',
}

const linkIcons: Record<string, string> = {
  certificate: 'material-symbols:verified',
  project: 'material-symbols:open-in-new',
  website: 'material-symbols:language',
}

const types = (['education', 'work', 'project', 'achievement'] as const).map((value) => ({
  value,
  label: typeLabels[value],
  icon: typeIcons[value],
  count: timeline.filter((item) => item.type === value).length,
}))

function matchesType(item: TimelineItem) {
  return selectedType.value === 'all' || item.type === selectedType.value
}

const hasVisibleItems = computed(() => timeline.some(matchesType))

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'short',
  }).format(new Date(value))
}

function dateRange(item: TimelineItem) {
  return `${formatDate(item.startDate)} - ${item.endDate ? formatDate(item.endDate) : 'Present'}`
}

function duration(item: TimelineItem) {
  const start = new Date(item.startDate)
  const end = item.endDate ? new Date(item.endDate) : new Date()
  const months = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30))
  if (months < 12) return `${months} months`
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  return remainingMonths ? `${years} years ${remainingMonths} months` : `${years} years`
}
</script>

<template>
  <section class="feature-page timeline-page">
    <div class="feature-page__surface timeline-page__surface surface-card">
      <PageHeader title="Timeline" subtitle="My growth journey and important milestones" />

      <div class="filter-tabs timeline-filters" role="group" aria-label="Timeline type">
        <button
          class="filter-tab"
          :class="{ 'is-active': selectedType === 'all' }"
          type="button"
          data-filter-value="all"
          data-filter-attr="type"
          :aria-pressed="selectedType === 'all'"
          @click="selectedType = 'all'"
        >
          <AppIcon name="material-symbols:apps" :size="16" />
          <span>All</span>
          <span class="filter-tab-count">({{ timeline.length }})</span>
        </button>
        <button
          v-for="type in types"
          :key="type.value"
          class="filter-tab"
          :class="{ 'is-active': selectedType === type.value }"
          type="button"
          :data-filter-value="type.value"
          data-filter-attr="type"
          :aria-pressed="selectedType === type.value"
          @click="selectedType = type.value"
        >
          <AppIcon :name="type.icon" :size="16" />
          <span>{{ type.label }}</span>
          <span class="filter-tab-count">({{ type.count }})</span>
        </button>
      </div>

      <div id="timeline-list" class="timeline-list">
        <article
          v-for="item in timeline"
          :key="item.id"
          v-show="matchesType(item)"
          class="timeline-entry"
          :data-type="item.type"
          :class="[`timeline-entry--${item.type}`, { 'is-current': !item.endDate }]"
        >
          <div class="timeline-entry__rail" aria-hidden="true">
            <span
              class="timeline-entry__node"
              :style="{ backgroundColor: !item.endDate ? '#22c55e' : item.color }"
            >
              <AppIcon :name="item.icon || typeIcons[item.type]" :size="11" :stroke-width="2.4" />
            </span>
          </div>

          <div class="timeline-entry__card">
            <div class="timeline-entry__heading">
              <div class="timeline-entry__icon" :style="{ color: item.color }">
                <AppIcon :name="item.icon || typeIcons[item.type]" :size="21" />
              </div>
              <div class="timeline-entry__title">
                <div class="timeline-entry__title-line">
                  <h3>{{ item.title }}</h3>
                  <AppIcon
                    v-if="item.featured"
                    class="timeline-entry__featured"
                    name="material-symbols:star-rounded"
                    :size="16"
                    aria-label="Featured"
                  />
                </div>
                <p v-if="item.organization">
                  {{ item.organization }}<template v-if="item.position"> · {{ item.position }}</template>
                </p>
              </div>
              <div class="timeline-entry__badges">
                <span v-if="!item.endDate" class="status-badge status-badge--current">
                  Current Status
                </span>
                <span class="type-badge">{{ typeLabels[item.type] }}</span>
              </div>
            </div>

            <p class="timeline-entry__description">{{ item.description }}</p>

            <ul v-if="item.skills?.length" class="tag-list timeline-entry__tags" aria-label="Related skills">
              <li v-for="skill in item.skills" :key="skill">{{ skill }}</li>
            </ul>

            <section v-if="item.achievements?.length" class="timeline-entry__achievements">
              <h4>Achievements</h4>
              <ul>
                <li v-for="achievement in item.achievements" :key="achievement">
                  <AppIcon name="material-symbols:check-circle" :size="14" />
                  <span>{{ achievement }}</span>
                </li>
              </ul>
            </section>

            <footer class="timeline-entry__meta">
              <span><AppIcon name="material-symbols:calendar-month-outline" :size="12" /> {{ dateRange(item) }}</span>
              <span><AppIcon name="material-symbols:schedule-outline" :size="12" /> {{ duration(item) }}</span>
              <span v-if="item.location"><AppIcon name="material-symbols:location-on-outline" :size="12" /> {{ item.location }}</span>
            </footer>

            <div v-if="item.links?.length" class="timeline-entry__links">
              <a
                v-for="link in item.links"
                :key="link.url"
                :href="link.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <AppIcon :name="linkIcons[link.type] || 'material-symbols:description'" :size="14" />
                {{ link.name }}
              </a>
            </div>
          </div>
        </article>
      </div>

      <div id="no-results" v-show="!hasVisibleItems" class="empty-state feature-filter-empty timeline-empty">
        <AppIcon name="material-symbols:search-off-rounded" :size="60" />
        <p>No matching items</p>
      </div>
    </div>
  </section>
</template>
