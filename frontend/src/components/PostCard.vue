<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { postPath, type Post } from '../data/content'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ post: Post }>()

const hidesHomeContent = computed(
  () => props.post.hideHomeContent ?? Boolean(props.post.encryptedContent),
)

const cardDescription = computed(() => {
  if (hidesHomeContent.value) {
    return props.post.publicDescription || 'This post is encrypted'
  }

  return props.post.description || props.post.homeDescription || ''
})

const isExcerptFallback = computed(
  () => !hidesHomeContent.value && !props.post.description && Boolean(props.post.homeDescription),
)
const categoryLabel = computed(() => props.post.category?.trim() || 'Uncategorized')

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(`${value}T00:00:00`))
}
</script>

<template>
  <article
    class="post-card post-list"
    :class="{ 'has-cover': Boolean(post.cover) }"
  >
    <div class="post-card-content">
      <header>
        <RouterLink :to="postPath(post)">
          <h2>
            <AppIcon v-if="post.pinned" class="pin-badge" name="pin" :size="20" />
            <span>{{ post.title }}</span>
            <AppIcon
              v-if="post.encrypted && post.encryptedContent"
              class="lock-badge"
              name="post-lock"
              :size="20"
            />
            <AppIcon class="post-title-chevron" name="post-chevron-right" :size="27" />
          </h2>
        </RouterLink>
      </header>
      <div class="post-meta">
        <span><i><AppIcon name="post-calendar" :size="20" /></i>{{ formatDate(post.published) }}</span>
        <span>
          <i><AppIcon name="post-book" :size="20" /></i>
          <RouterLink
            :to="{ path: '/archive/', query: { category: categoryLabel } }"
            :aria-label="`View all posts in the ${categoryLabel} category`"
          >
            {{ categoryLabel }}
          </RouterLink>
        </span>
        <span v-if="post.words">
          <i><AppIcon name="post-article" :size="20" /></i>
          {{ post.words }} {{ post.words === 1 ? 'word' : 'words' }}
        </span>
      </div>
      <p :class="{ 'excerpt-fallback': isExcerptFallback }">
        {{ cardDescription }}
      </p>
      <div class="post-tags">
        <RouterLink
          v-for="tag in post.tags"
          :key="tag"
          :to="{ path: '/archive/', query: { tag: tag.trim() } }"
          :aria-label="`View all posts tagged with ${tag.trim()}`"
        ># {{ tag.trim() }}</RouterLink>
        <span v-if="post.tags.length === 0" class="post-no-tags">No tags</span>
      </div>
    </div>
    <RouterLink
      v-if="post.cover"
      class="post-cover post-list-cover"
      :to="postPath(post)"
      :aria-label="post.title"
    >
      <img :src="post.cover" alt="Cover Image of the Post" loading="lazy" />
      <AppIcon name="post-chevron-right" :size="48" />
    </RouterLink>
    <RouterLink
      v-if="!post.cover"
      class="post-enter"
      :to="postPath(post)"
      :aria-label="post.title"
    >
      <AppIcon name="post-chevron-right" :size="31" />
    </RouterLink>
  </article>
</template>
