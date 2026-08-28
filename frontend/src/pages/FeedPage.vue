<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { posts } from '../data/content'

type FeedKind = 'RSS' | 'Atom'
type CopyState = 'idle' | 'copied' | 'error'

const route = useRoute()
const copyState = ref<CopyState>('idle')
let feedbackTimer: number | undefined

const feedKind = computed<FeedKind>(() => {
  const routeHint = String(
    route.meta.type ?? route.meta.feedType ?? route.name ?? route.path,
  ).toLowerCase()
  return routeHint.includes('atom') ? 'Atom' : 'RSS'
})

const feedPath = computed(() => (feedKind.value === 'Atom' ? '/atom.xml' : '/rss.xml'))
const feedUrl = computed(() => `https://mizuki.mysqil.com${feedPath.value}`)
const latestPosts = computed(() => posts.filter((post) => !post.encrypted).slice(0, 6))

const feedDescription = computed(() =>
  feedKind.value === 'Atom'
    ? 'Subscribe via Atom to get the latest articles and updates immediately'
    : 'Subscribe via RSS to get the latest articles and updates immediately',
)

const feedDefinition = computed(() =>
  feedKind.value === 'Atom'
    ? 'Atom (Atom Syndication Format) is an XML-based standard for describing feeds and their items. With Atom, you can:'
    : 'RSS (Really Simple Syndication) is a standard format for publishing frequently updated content. With RSS, you can:',
)

const copyLabel = computed(() => {
  if (copyState.value === 'copied') {
    return `${feedKind.value} link copied to clipboard!`
  }
  if (copyState.value === 'error') {
    return 'Copy failed, please copy the link manually'
  }
  return 'Copy'
})

async function copyFeedUrl() {
  window.clearTimeout(feedbackTimer)
  copyState.value = 'idle'

  try {
    await navigator.clipboard.writeText(feedUrl.value)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'error'
  }

  feedbackTimer = window.setTimeout(() => {
    copyState.value = 'idle'
  }, 2000)
}

onBeforeUnmount(() => {
  window.clearTimeout(feedbackTimer)
})
</script>

<template>
  <div class="feed-page" :class="`feed-page--${feedKind.toLowerCase()}`">
    <section class="feed-intro-card surface-card">
      <div class="feed-intro-copy">
        <div class="feed-intro-icon"><AppIcon name="rss-filled" /></div>
        <h1>{{ feedKind }} Feed</h1>
        <p>{{ feedDescription }}</p>
      </div>
    </section>

    <section class="feed-url-card surface-card">
      <div class="feed-url-layout">
        <div class="feed-url-info">
          <div class="feed-url-icon"><AppIcon name="link-filled" /></div>
          <div>
            <h3>{{ feedKind }} Link</h3>
            <p>Copy link to your {{ feedKind }} reader</p>
          </div>
        </div>
        <div class="feed-url-controls">
          <code :id="`${feedKind.toLowerCase()}-feed-url`">{{ feedUrl }}</code>
          <button
            type="button"
            :class="{ 'is-copied': copyState === 'copied' }"
            @click="copyFeedUrl"
          >
            {{ copyLabel }}
          </button>
        </div>
      </div>
    </section>

    <section class="feed-latest-card surface-card">
      <h2><AppIcon name="article-filled" />Latest Posts</h2>
      <div class="feed-post-list">
        <article v-for="post in latestPosts" :key="post.slug" class="feed-post-card">
          <h3>
            <RouterLink :to="`/posts/${post.slug}/`">{{ post.title }}</RouterLink>
          </h3>
          <p v-if="post.publicDescription || post.description">
            {{ post.publicDescription || post.description }}
          </p>
          <div><time :datetime="post.published">{{ post.published }}</time></div>
        </article>
      </div>
    </section>

    <section class="feed-benefits surface-card">
      <h2>
        <AppIcon name="help-outline-filled" />
        <template v-if="feedKind === 'Atom'">What is Atom?</template>
      </h2>
      <div class="feed-benefits-body">
        <p v-if="feedKind === 'Atom'">{{ feedDefinition }}</p>
        <ul>
          <li>Get latest website content in time without manually visiting</li>
          <li>Manage subscriptions to multiple websites in one place</li>
          <li>Avoid missing important updates and articles</li>
          <li>Enjoy an ad-free, clean reading experience</li>
        </ul>
        <p>
          It is recommended to use Feedly, Inoreader or other {{ feedKind }} readers to subscribe to
          this site.
        </p>
      </div>
    </section>
  </div>
</template>
