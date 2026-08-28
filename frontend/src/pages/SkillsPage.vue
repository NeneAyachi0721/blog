<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import IconifyIcon from '../components/IconifyIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { skills, type Skill } from '../data/content'

type SkillFilter = 'all' | Skill['category']

const selectedCategory = ref<SkillFilter>('all')

const categoryLabels: Record<Skill['category'], string> = {
  frontend: 'Frontend Development',
  backend: 'Backend Development',
  database: 'Database',
  tools: 'Development Tools',
  other: 'Other Skills',
}

const categoryIcons: Record<Skill['category'], string> = {
  frontend: 'material-symbols:web',
  backend: 'material-symbols:dns',
  database: 'material-symbols:storage',
  tools: 'material-symbols:build',
  other: 'material-symbols:widgets',
}

const levelPercent: Record<Skill['level'], number> = {
  Beginner: 40,
  Intermediate: 60,
  Advanced: 80,
  Expert: 100,
}

const levelLabels: Record<Skill['level'], string> = {
  Beginner: 'Beginner',
  Intermediate: 'Intermediate',
  Advanced: 'Advanced',
  Expert: 'Expert Level',
}

// Keep the original Iconify names so every skill uses the same brand mark as
// Mizuki. The text symbol remains visible while an external icon is loading or
// when the Iconify service is unavailable.
const skillIcons: Record<string, string> = {
  JavaScript: 'logos:javascript',
  TypeScript: 'logos:typescript-icon',
  React: 'logos:react',
  'Vue.js': 'logos:vue',
  Angular: 'logos:angular-icon',
  'Next.js': 'logos:nextjs-icon',
  'Nuxt.js': 'logos:nuxt-icon',
  Astro: 'logos:astro-icon',
  'Tailwind CSS': 'logos:tailwindcss-icon',
  'Sass/SCSS': 'logos:sass',
  Webpack: 'logos:webpack',
  Vite: 'logos:vitejs',
  'Node.js': 'logos:nodejs-icon',
  Python: 'logos:python',
  Java: 'logos:java',
  'C#': 'devicon:csharp',
  Go: 'logos:go',
  Rust: 'logos:rust',
  'C++': 'logos:c-plusplus',
  C: 'logos:c',
  Kotlin: 'logos:kotlin-icon',
  Swift: 'logos:swift',
  Ruby: 'logos:ruby',
  PHP: 'logos:php',
  'Express.js': 'simple-icons:express',
  'Spring Boot': 'logos:spring-icon',
  Django: 'logos:django-icon',
  MySQL: 'logos:mysql-icon',
  PostgreSQL: 'logos:postgresql',
  Redis: 'logos:redis',
  MongoDB: 'logos:mongodb-icon',
  SQLite: 'simple-icons:sqlite',
  Firebase: 'simple-icons:firebase',
  Git: 'logos:git-icon',
  'VS Code': 'logos:visual-studio-code',
  WebStorm: 'logos:webstorm',
  'IntelliJ IDEA': 'logos:intellij-idea',
  PyCharm: 'logos:pycharm',
  Rider: 'logos:rider',
  GoLand: 'logos:goland',
  Docker: 'logos:docker-icon',
  Kubernetes: 'logos:kubernetes',
  Nginx: 'logos:nginx',
  'Apache HTTP Server': 'logos:apache',
  OpenResty: 'simple-icons:nginx',
  'Apache Tomcat': 'logos:tomcat',
  AWS: 'logos:aws',
  Linux: 'logos:linux-tux',
  Postman: 'logos:postman-icon',
  Figma: 'logos:figma',
  Photoshop: 'logos:adobe-photoshop',
  GraphQL: 'logos:graphql',
  Elasticsearch: 'logos:elasticsearch',
  Jest: 'logos:jest',
  Cypress: 'logos:cypress-icon',
}

function formatExperience(value: string) {
  const years = Number(value.match(/(\d+)y/)?.[1] ?? 0)
  const months = Number(value.match(/(\d+)m/)?.[1] ?? 0)
  return [
    years ? `${years} years` : '',
    months ? `${months} months` : '',
  ].filter(Boolean).join(' ')
}

const categories = computed(() => {
  const values = [...new Set(skills.map((skill) => skill.category))]

  return [
    { value: 'all' as const, label: 'All', icon: 'material-symbols:apps', count: skills.length },
    ...values.map((value) => ({
      value,
      label: categoryLabels[value],
      icon: categoryIcons[value],
      count: skills.filter((skill) => skill.category === value).length,
    })),
  ]
})

function matchesCategory(skill: Skill) {
  return selectedCategory.value === 'all' || skill.category === selectedCategory.value
}

const hasVisibleSkills = computed(() => skills.some(matchesCategory))
</script>

<template>
  <section class="feature-page skills-page">
    <div class="feature-page__surface skills-page__surface surface-card">
      <PageHeader
        title="Skills"
        subtitle="My technical skills and expertise"
      />

      <div class="filter-tabs skills-filters" role="group" aria-label="Skill category">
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
        id="skills-grid"
        class="skills-grid"
      >
        <article
          v-for="skill in skills"
          :key="skill.name"
          v-show="matchesCategory(skill)"
          class="skill-card"
          :data-category="skill.category"
          :class="`skill-card--${skill.category}`"
        >
          <div class="skill-card__heading">
            <div
              class="skill-card__symbol"
              :style="{ color: skill.color, backgroundColor: `${skill.color}20` }"
              aria-hidden="true"
            >
              <IconifyIcon
                :icon="skill.icon ?? skillIcons[skill.name] ?? 'material-symbols:code'"
                :fallback="skill.name.charAt(0)"
                :color="skill.color"
                :size="20"
              />
            </div>
            <div class="skill-card__title">
              <div class="skill-card__title-row">
                <h3>{{ skill.name }}</h3>
                <span class="level-badge">{{ levelLabels[skill.level] }}</span>
              </div>
              <p>{{ formatExperience(skill.experience) }}</p>
            </div>
          </div>

          <p class="skill-card__description">{{ skill.description }}</p>

          <div
            class="skill-meter"
            role="progressbar"
            :aria-label="`${skill.name} proficiency`"
            :aria-valuenow="levelPercent[skill.level]"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span
              class="skill-meter__fill"
              :style="{
                width: `${levelPercent[skill.level]}%`,
                backgroundColor: skill.color,
              }"
            />
          </div>

        </article>
      </div>

      <div id="no-results" v-show="!hasVisibleSkills" class="empty-state feature-filter-empty skills-empty">
        <AppIcon name="material-symbols:search-off-rounded" :size="60" />
        <p>No matching skills</p>
      </div>
    </div>
  </section>
</template>
