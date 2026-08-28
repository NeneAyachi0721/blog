<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { friends } from '../data/content'

const query = ref('')
const selectedTag = ref('all')
const copiedUrl = ref<string | null>(null)
let copyResetTimer: number | undefined
// Astro shuffles once while producing the static page. Mirror the order frozen
// in the reference build instead of reshuffling in every visitor's browser.
const sourceFriendOrder = new Map(
  [8, 6, 4, 3, 1, 2, 7, 5].map((id, index) => [id, index]),
)
const shuffledFriends = [...friends].sort(
  (left, right) =>
    (sourceFriendOrder.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
    (sourceFriendOrder.get(right.id) ?? Number.MAX_SAFE_INTEGER),
)

const tags = computed(() => [
  ...new Set(shuffledFriends.flatMap((friend) => friend.tags)),
])

const visibleFriends = computed(() => {
  const keyword = query.value.trim().toLowerCase()

  return shuffledFriends.filter((friend) => {
    const matchesTag = selectedTag.value === 'all' || friend.tags.includes(selectedTag.value)
    const searchableText = [friend.name, friend.description]
      .join(' ')
      .toLowerCase()

    return matchesTag && (!keyword || searchableText.includes(keyword))
  })
})

const visibleFriendIds = computed(
  () => new Set(visibleFriends.value.map((friend) => friend.id)),
)

function displayHost(url: string) {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

async function copyLink(url: string) {
  let copied = false

  try {
    await navigator.clipboard.writeText(url)
    copied = true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = url
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    copied = document.execCommand('copy')
    textarea.remove()
  }

  if (!copied) return

  if (copyResetTimer !== undefined) window.clearTimeout(copyResetTimer)
  copiedUrl.value = url
  copyResetTimer = window.setTimeout(() => {
    if (copiedUrl.value === url) copiedUrl.value = null
    copyResetTimer = undefined
  }, 2000)
}

onBeforeUnmount(() => {
  if (copyResetTimer !== undefined) window.clearTimeout(copyResetTimer)
})
</script>

<template>
  <section class="feature-page friends-page">
    <div class="feature-page__surface friends-page__surface surface-card">
      <PageHeader
        title="Friends"
        subtitle="Discover more great websites"
      />

      <span class="sr-only" data-pagefind-meta="title">Friends</span>

      <div class="friends-controls" data-pagefind-ignore>
        <label class="friends-search">
          <span class="visually-hidden">Search friends</span>
          <input
            id="friend-search"
            v-model="query"
            type="text"
            inputmode="search"
            autocomplete="off"
            placeholder="Search friend's name or description..."
          />
          <AppIcon name="friend-search" :size="20" :stroke-width="2" aria-hidden="true" />
        </label>

        <div class="filter-container friends-filters" role="group" aria-label="Friend tag">
          <button
            class="filter-tag"
            :class="{ active: selectedTag === 'all' }"
            type="button"
            data-tag="all"
            :aria-pressed="selectedTag === 'all'"
            @click="selectedTag = 'all'"
          >
            All
          </button>
          <button
            v-for="tag in tags"
            :key="tag"
            class="filter-tag"
            :class="{ active: selectedTag === tag }"
            type="button"
            :data-tag="tag"
            :aria-pressed="selectedTag === tag"
            @click="selectedTag = tag"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <div
        id="friends-grid"
        v-show="visibleFriends.length"
        class="friends-grid"
        data-pagefind-body
      >
        <article
          v-for="friend in shuffledFriends"
          v-show="visibleFriendIds.has(friend.id)"
          :key="friend.id"
          class="friend-card"
          :data-title="friend.name.toLowerCase()"
          :data-desc="friend.description.toLowerCase()"
          :data-tags="friend.tags.join(',')"
        >
          <div class="friend-card__content">
            <div class="friend-card__identity">
              <div class="friend-card__avatar-shell">
                <img
                  class="friend-card__avatar"
                  :src="friend.image"
                  :alt="friend.name"
                  loading="lazy"
                />
              </div>
              <div class="friend-card__heading">
                <h3>{{ friend.name }}</h3>
                <a :href="friend.url" target="_blank" rel="noopener noreferrer">
                  {{ displayHost(friend.url) }}
                </a>
              </div>
            </div>

            <p class="friend-card__description">{{ friend.description }}</p>

            <div class="friend-card__tags" aria-label="Friend tags">
              <span v-for="tag in friend.tags" :key="tag">{{ tag }}</span>
            </div>

            <div class="friend-card__actions">
              <a
                class="friend-card__visit"
                :href="friend.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <AppIcon name="friend-external" :size="16" :stroke-width="2" />
                <span>Visit</span>
              </a>
              <button
                class="friend-card__copy"
                :class="{ 'is-copied': copiedUrl === friend.url }"
                type="button"
                title="Copy Link"
                :data-url="friend.url"
                :aria-label="copiedUrl === friend.url ? `${friend.name} link copied` : `Copy ${friend.name} link`"
                @click="copyLink(friend.url)"
              >
                <AppIcon :name="copiedUrl === friend.url ? 'check' : 'friend-copy'" :size="16" :stroke-width="2" />
                <span v-if="copiedUrl === friend.url">Copied</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div
        v-show="!visibleFriends.length"
        id="no-results"
        class="empty-state friends-empty"
        role="status"
        aria-live="polite"
      >
        <AppIcon name="friend-sad" :size="64" :stroke-width="2" />
        <p>No matching friends found</p>
      </div>

      <div class="friends-notes" aria-hidden="true"></div>
    </div>
  </section>
</template>
