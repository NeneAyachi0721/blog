<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { categoryCounts, postPath, posts, type Post } from '../data/content'

const route = useRoute()
const categoryScroll = ref<HTMLElement | null>(null)
const showCategoryFadeLeft = ref(false)
const showCategoryFadeRight = ref(false)

function updateCategoryScrollFades() {
  const scroller = categoryScroll.value
  if (!scroller) return

  const hasOverflow = scroller.scrollWidth > scroller.clientWidth + 1
  const atStart = scroller.scrollLeft <= 1
  const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1
  showCategoryFadeLeft.value = hasOverflow && !atStart
  showCategoryFadeRight.value = hasOverflow && !atEnd
}

function handleCategoryWheel(event: WheelEvent) {
  const scroller = categoryScroll.value
  if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return
  event.preventDefault()
  scroller.scrollLeft += event.deltaY
}

function centerActiveCategory() {
  const scroller = categoryScroll.value
  const active = scroller?.querySelector<HTMLElement>('a.active')
  if (!scroller || !active) {
    updateCategoryScrollFades()
    return
  }

  scroller.scrollTo({
    left: Math.max(
      0,
      active.offsetLeft - scroller.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2,
    ),
    behavior: 'smooth',
  })
  window.setTimeout(updateCategoryScrollFades, 320)
}

function queryValues(value: unknown) {
  const values = Array.isArray(value) ? value : [value]
  return values.filter((entry): entry is string => typeof entry === 'string')
}

function firstQueryValue(value: unknown) {
  return queryValues(value)[0] ?? ''
}

function postTime(post: Post) {
  return new Date(`${post.published}T00:00:00`).getTime()
}

function formatArchiveDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const selectedTags = computed(() => queryValues(route.query.tag))
const selectedCategories = computed(() => queryValues(route.query.category))
const selectedTag = computed(() => selectedTags.value[0] ?? '')
const selectedCategory = computed(() => selectedCategories.value[0] ?? '')
const selectedUncategorized = computed(() => Boolean(firstQueryValue(route.query.uncategorized)))

function categoryLocation(category: string) {
  return category === 'Uncategorized'
    ? { path: '/archive/', query: { uncategorized: 'true' } }
    : { path: '/archive/', query: { category } }
}

function isCategoryActive(category: string) {
  return category === 'Uncategorized'
    ? selectedUncategorized.value
    : selectedCategory.value === category
}

onMounted(() => {
  window.addEventListener('resize', updateCategoryScrollFades)
  void nextTick(centerActiveCategory)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateCategoryScrollFades)
})

watch(
  [selectedCategory, selectedTag, selectedUncategorized],
  () => void nextTick(centerActiveCategory),
)

const filteredPosts = computed(() =>
  [...posts]
    .filter(
      (post) =>
        !selectedTags.value.length ||
        post.tags.some((tag) => selectedTags.value.includes(tag)),
    )
    .filter(
      (post) =>
        !selectedCategories.value.length ||
        selectedCategories.value.includes(post.category),
    )
    .filter((post) => !selectedUncategorized.value || !post.category.trim())
    .sort((left, right) => postTime(right) - postTime(left)),
)

const archiveGroups = computed(() => {
  const groups = new Map<string, Post[]>()

  for (const post of filteredPosts.value) {
    const year = post.published.slice(0, 4)
    const group = groups.get(year) ?? []
    group.push(post)
    groups.set(year, group)
  }

  return Array.from(groups, ([year, entries]) => ({ year, entries }))
})
</script>

<template>
  <div class="archive-page">
    <section class="category-bar surface-card">
      <div class="category-bar-inner" aria-label="Post categories">
        <RouterLink class="category-home-link" to="/" aria-label="Home">
          <AppIcon name="home" :size="18" />
        </RouterLink>
        <RouterLink
          class="category-archive-link"
          to="/archive/"
          :class="{ active: !selectedCategory && !selectedTag && !selectedUncategorized }"
        >
          Archive <small>{{ posts.length }}</small>
        </RouterLink>
        <span class="category-divider" aria-hidden="true"></span>
        <div class="category-scroll-area">
          <span
            class="category-scroll-fade category-scroll-fade--left"
            :data-visible="showCategoryFadeLeft || undefined"
            aria-hidden="true"
          ></span>
          <div
            ref="categoryScroll"
            class="category-scroll"
            @scroll="updateCategoryScrollFades"
            @wheel="handleCategoryWheel"
          >
            <RouterLink
              v-for="(count, category) in categoryCounts"
              :key="category"
              :to="categoryLocation(category)"
              :class="{ active: isCategoryActive(category) }"
            >
              {{ category }} <small>{{ count }}</small>
            </RouterLink>
          </div>
          <span
            class="category-scroll-fade category-scroll-fade--right"
            :data-visible="showCategoryFadeRight || undefined"
            aria-hidden="true"
          ></span>
        </div>
      </div>
    </section>

    <section class="archive-timeline surface-card" aria-live="polite">
      <section
        v-for="group in archiveGroups"
        :key="group.year"
        class="archive-year-group"
      >
        <header class="archive-year-heading">
          <div class="archive-year-value">{{ group.year }}</div>
          <span class="archive-year-marker" aria-hidden="true"></span>
          <span>{{ group.entries.length }} {{ group.entries.length === 1 ? 'post' : 'posts' }}</span>
        </header>

        <ol class="archive-post-list">
          <li v-for="post in group.entries" :key="post.slug">
            <RouterLink
              class="archive-post-row"
              :to="postPath(post)"
              :aria-label="post.title"
            >
              <time :datetime="post.published">{{ formatArchiveDate(post.published) }}</time>
              <span class="archive-post-dot" aria-hidden="true"></span>
              <span class="archive-post-title">{{ post.title }}</span>
              <span class="archive-post-tags">
                {{ post.tags.map((tag) => `#${tag}`).join(' ') }}
              </span>
            </RouterLink>
          </li>
        </ol>
      </section>
    </section>
  </div>
</template>
