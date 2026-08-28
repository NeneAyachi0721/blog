<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { aiTools } from '../data/content'

type AIToolCategory = 'chat' | 'coding' | 'image'
type AIToolFrequency = 'daily' | 'weekly' | 'occasional' | 'experimental'

type ToolFilter = 'all' | AIToolCategory

const selectedCategory = ref<ToolFilter>('all')

const categoryLabels: Record<AIToolCategory, string> = {
  chat: 'Chat Assistants',
  coding: 'Coding',
  image: 'Image',
}

const categoryIcons: Record<AIToolCategory, string> = {
  chat: 'material-symbols:forum-outline',
  coding: 'material-symbols:code',
  image: 'material-symbols:image-outline',
}

const frequencyLabels: Record<AIToolFrequency, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  occasional: 'Occasional',
  experimental: 'Experimental',
}

const frequencyPercent: Record<AIToolFrequency, number> = {
  daily: 100,
  weekly: 70,
  occasional: 40,
  experimental: 20,
}

const categories = computed(() => {
  const values = [...new Set(aiTools.map((tool) => tool.category))]

  return [
    { value: 'all' as const, label: 'All', icon: 'material-symbols:apps', count: aiTools.length },
    ...values.map((value) => ({
      value,
      label: categoryLabels[value],
      icon: categoryIcons[value],
      count: aiTools.filter((tool) => tool.category === value).length,
    })),
  ]
})

function matchesCategory(tool: (typeof aiTools)[number]) {
  return selectedCategory.value === 'all' || tool.category === selectedCategory.value
}

const hasVisibleTools = computed(() => aiTools.some(matchesCategory))
</script>

<template>
  <section class="feature-page ai-tools-page">
    <div class="feature-page__surface ai-tools-page__surface surface-card">
      <PageHeader
        title="AI Tools I Use"
        subtitle="AI assistants and services that are part of my daily workflow"
      />

      <div class="filter-tabs ai-tools-filters" role="group" aria-label="AI tool category">
        <button
          v-for="category in categories"
          :key="category.value"
          class="filter-tab"
          :class="{ 'is-active': selectedCategory === category.value }"
          type="button"
          :data-filter-value="category.value"
          data-filter-attr="category"
          :aria-pressed="selectedCategory === category.value"
          @click="selectedCategory = category.value"
        >
          <AppIcon :name="category.icon" :size="16" />
          <span>{{ category.label }}</span>
          <span class="filter-tab-count">({{ category.count }})</span>
        </button>
      </div>

      <div
        id="ai-tools-grid"
        class="ai-tools-grid"
      >
        <article
          v-for="tool in aiTools"
          :key="tool.id"
          v-show="matchesCategory(tool)"
          class="ai-tool-card"
          :data-category="tool.category"
          :class="`ai-tool-card--${tool.category}`"
        >
          <div class="ai-tool-card__heading">
            <div
              class="ai-tool-card__icon"
              :style="{ color: tool.color, backgroundColor: `${tool.color}20` }"
            >
              <AppIcon :name="tool.icon" :size="20" />
            </div>
            <div class="ai-tool-card__title">
              <div class="ai-tool-card__title-row">
                <h3>{{ tool.name }}</h3>
                <span class="frequency-badge" :class="`frequency-badge--${tool.frequency}`">
                  {{ frequencyLabels[tool.frequency] }}
                </span>
              </div>
              <p v-if="tool.usage">{{ tool.usage }}</p>
            </div>
          </div>

          <p class="ai-tool-card__description">{{ tool.description }}</p>

          <ul v-if="tool.tags?.length" class="tag-list ai-tool-card__tags" aria-label="Tool tags">
            <li v-for="tag in tool.tags" :key="tag">{{ tag }}</li>
          </ul>

          <div
            class="frequency-meter"
            role="progressbar"
            :aria-label="`${tool.name} usage frequency`"
            :aria-valuenow="frequencyPercent[tool.frequency]"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span
              class="frequency-meter__fill"
              :style="{
                width: `${frequencyPercent[tool.frequency]}%`,
                backgroundColor: tool.color,
              }"
            />
          </div>

          <div class="ai-tool-card__footer">
            <a
              v-if="tool.url"
              :href="tool.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Visit</span>
              <AppIcon name="ai-external" :size="12" :stroke-width="2" />
            </a>
          </div>
        </article>
      </div>

      <div id="no-results" v-show="!hasVisibleTools" class="empty-state feature-filter-empty ai-tools-empty">
        <AppIcon name="material-symbols:search-off-rounded" :size="60" />
        <p>No matching AI tools</p>
      </div>

    </div>
  </section>
</template>
