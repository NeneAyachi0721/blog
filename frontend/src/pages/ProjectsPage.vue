<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { projects, type Project } from '../data/content'

type ProjectFilter = 'all' | Project['category']

const selectedCategory = ref<ProjectFilter>('all')

const categoryLabels: Record<Project['category'], string> = {
  web: 'Web Applications',
  mobile: 'Mobile Applications',
  desktop: 'Desktop Applications',
  other: 'Other',
}

const categoryIcons: Record<Project['category'], string> = {
  web: 'material-symbols:language',
  mobile: 'material-symbols:smartphone',
  desktop: 'material-symbols:desktop-windows',
  other: 'material-symbols:widgets',
}

const statusLabels: Record<Project['status'], string> = {
  completed: 'Completed',
  'in-progress': 'In Progress',
  planned: 'Planned',
}

const categories = computed(() => {
  const values = [...new Set(projects.map((project) => project.category))]

  return [
    { value: 'all' as const, label: 'All', icon: 'material-symbols:apps', count: projects.length },
    ...values.map((value) => ({
      value,
      label: categoryLabels[value],
      icon: categoryIcons[value],
      count: projects.filter((project) => project.category === value).length,
    })),
  ]
})

function matchesCategory(project: Project) {
  return selectedCategory.value === 'all' || project.category === selectedCategory.value
}

const hasVisibleProjects = computed(() => projects.some(matchesCategory))
</script>

<template>
  <section class="feature-page projects-page">
    <div class="feature-page__surface projects-page__surface surface-card">
      <PageHeader
        title="Projects"
        subtitle="My development project portfolio"
      />

      <div class="filter-tabs projects-filters" role="group" aria-label="Project category">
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
        id="projects-grid"
        class="projects-grid"
      >
        <article
          v-for="project in projects"
          :key="project.id"
          v-show="matchesCategory(project)"
          class="project-card"
          :data-category="project.category"
          :class="[
            `project-card--${project.category}`,
            `project-card--${project.status}`,
            { 'is-featured': project.featured },
          ]"
        >
          <div
            v-if="project.image && project.showImage !== false"
            class="project-card__media"
          >
            <img :src="project.image" :alt="project.title" loading="lazy" />
            <span v-if="project.featured" class="project-card__featured" title="Featured project">
              <AppIcon name="material-symbols:star-rounded" :size="18" />
            </span>
          </div>

          <div class="project-card__body">
            <div class="project-card__heading">
              <h3>{{ project.title }}</h3>
              <span class="status-badge" :class="`status-badge--${project.status}`">
                {{ statusLabels[project.status] }}
              </span>
            </div>

            <p class="project-card__description">{{ project.description }}</p>

            <ul class="tag-list project-card__technologies" aria-label="Technology stack">
              <li v-for="technology in project.techStack.slice(0, 4)" :key="technology">
                {{ technology }}
              </li>
              <li v-if="project.techStack.length > 4" class="project-card__technology-overflow">
                +{{ project.techStack.length - 4 }}
              </li>
            </ul>

            <div class="project-card__actions">
              <a
                v-if="project.visitUrl"
                class="action-link action-link--primary"
                :href="project.visitUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <AppIcon name="external" :size="16" />
                <span>Visit Project</span>
              </a>
              <a
                class="action-link"
                :href="project.sourceCode"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`${project.title} GitHub`"
              >
                <AppIcon name="github" :size="16" />
                <span v-if="!project.visitUrl">GitHub</span>
              </a>
            </div>
          </div>
        </article>
      </div>

      <div id="no-results" v-show="!hasVisibleProjects" class="empty-state feature-filter-empty projects-empty">
        <AppIcon name="material-symbols:search-off-rounded" :size="60" />
        <p>No matching projects</p>
      </div>
    </div>
  </section>
</template>
