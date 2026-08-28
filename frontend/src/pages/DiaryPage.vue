<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import { diaryEntries, type DiaryEntry } from '../data/content'
import { initializeFancybox } from '../fancybox'

interface MemoAttachment {
  name?: string
  filename?: string
  type?: string
  externalLink?: string
}

interface MemoLocation {
  placeholder?: string
  name?: string
}

interface MemoRecord {
  name?: string
  id?: string | number
  state?: string
  visibility?: string
  content?: string
  createTime?: string
  pinned?: boolean
  tags?: string[]
  attachments?: MemoAttachment[]
  resources?: MemoAttachment[]
  location?: MemoLocation
}

const entries = ref<DiaryEntry[]>([...diaryEntries])
const selectedTag = ref('all')
const diaryApiUrl = import.meta.env.VITE_DIARY_API_URL?.trim() ?? ''

const tags = computed(() =>
  [...new Set(entries.value.flatMap((entry) => entry.tags ?? []))].sort((left, right) =>
    left.localeCompare(right),
  ),
)

const visibleEntries = computed(() =>
  selectedTag.value === 'all'
    ? entries.value
    : entries.value.filter((entry) => entry.tags?.includes(selectedTag.value)),
)

function relativeTime(value: string) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000)
  if (minutes < 60) return `${minutes}minutes ago`
  if (minutes < 1_440) return `${Math.floor(minutes / 60)}hours ago`
  return `${Math.floor(minutes / 1_440)}days ago`
}

function tagCount(tag: string) {
  return tag === 'all'
    ? entries.value.length
    : entries.value.filter((entry) => entry.tags?.includes(tag)).length
}

function attachmentUrl(attachment: MemoAttachment, baseUrl: string) {
  if (attachment.externalLink) return attachment.externalLink
  if (!attachment.name || !attachment.filename) return undefined
  return `${baseUrl}/file/${attachment.name}/${attachment.filename}`
}

function transformMemos(memos: MemoRecord[], baseUrl: string): DiaryEntry[] {
  return memos
    .filter((memo) => memo.visibility === 'PUBLIC' && memo.state === 'NORMAL')
    .map((memo, index) => {
      const attachments = memo.attachments ?? memo.resources ?? []
      const images = attachments
        .filter((attachment) => attachment.type?.startsWith('image/'))
        .map((attachment) => attachmentUrl(attachment, baseUrl))
        .filter((url): url is string => Boolean(url))

      return {
        id: memo.name ?? memo.id ?? `memo-${index}`,
        content: memo.content ?? '',
        date: memo.createTime ?? new Date(0).toISOString(),
        tags: memo.tags?.length ? memo.tags : undefined,
        images: images.length ? images : undefined,
        location: memo.location?.placeholder ?? memo.location?.name,
        pinned: Boolean(memo.pinned),
      }
    })
    .sort((left, right) => {
      if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
      return new Date(right.date).getTime() - new Date(left.date).getTime()
    })
    .slice(0, 30)
}

async function loadRemoteDiary() {
  if (!diaryApiUrl) return

  try {
    const response = await fetch(diaryApiUrl)
    if (!response.ok) throw new Error(`Diary API returned ${response.status}`)
    const payload: unknown = await response.json()
    const memos = Array.isArray(payload)
      ? payload
      : typeof payload === 'object' && payload !== null && 'memos' in payload
        ? (payload as { memos?: unknown }).memos
        : undefined
    if (!Array.isArray(memos) || memos.length === 0) return

    const baseUrl = diaryApiUrl.replace(/\/api\/.*$/, '')
    const remoteEntries = transformMemos(memos as MemoRecord[], baseUrl)
    if (!remoteEntries.length) return

    entries.value = remoteEntries
    selectedTag.value = 'all'
    await nextTick()
    await initializeFancybox()
  } catch {
    // Mizuki keeps the local diary visible when the optional Memos endpoint is unavailable.
  }
}

watch(
  () => visibleEntries.value.map((entry) => entry.id).join('|'),
  async () => {
    await nextTick()
    await initializeFancybox()
  },
  { flush: 'post' },
)

onMounted(() => {
  void loadRemoteDiary()
})
</script>

<template>
  <div class="page-view surface-card diary-page">
    <div class="diary-banner-shell">
      <section class="diary-banner">
        <div class="diary-banner__row">
          <div class="diary-banner__copy">
            <h1>Diary</h1>
            <p>Share life, anytime, anywhere</p>
          </div>
          <div class="diary-count">
            <strong>{{ entries.length }}</strong>
            <span>entries</span>
          </div>
        </div>
      </section>
    </div>

    <div class="diary-body">
      <div
        v-if="entries.length && tags.length"
        class="filter-tabs gallery-filter-tabs diary-filter-tabs"
        role="group"
        aria-label="Diary tags"
      >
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

      <div class="diary-list">
        <article
          v-for="(entry, entryIndex) in visibleEntries"
          :key="entry.id"
          class="moment-card"
        >
          <div class="moment-card__body">
            <p class="diary-content">{{ entry.content }}</p>

            <div
              v-if="entry.images?.length"
              class="diary-images"
              :class="{
                'diary-images-single': entry.images.length === 1,
                'diary-images-double': entry.images.length === 2,
                'diary-images-triple': entry.images.length === 3,
                'diary-images-grid': entry.images.length >= 4,
              }"
            >
              <figure v-for="(image, imageIndex) in entry.images" :key="image">
                <a
                  :href="image"
                  :data-fancybox="`diary-${entryIndex}-${imageIndex}`"
                >
                  <img
                    :src="image"
                    alt="diary moment image"
                    loading="lazy"
                    decoding="async"
                    :data-gallery="`diary-${entryIndex}-${imageIndex}`"
                  />
                </a>
              </figure>
            </div>

            <div v-if="entry.tags?.length" class="diary-tags">
              <span v-for="tag in entry.tags" :key="tag">{{ tag }}</span>
            </div>

            <hr class="diary-divider" />

            <footer class="diary-entry-footer">
              <span>
                <AppIcon name="material-symbols:schedule" :size="14" />
                <time :datetime="entry.date">{{ relativeTime(entry.date) }}</time>
              </span>
              <div>
                <span v-if="entry.location">
                  <AppIcon name="material-symbols:location-on" :size="14" />
                  {{ entry.location }}
                </span>
                <span v-if="entry.mood">{{ entry.mood }}</span>
              </div>
            </footer>
          </div>
        </article>
      </div>

      <div v-if="!visibleEntries.length" class="diary-empty" role="status">
        <AppIcon name="material-symbols:edit-note" :size="60" />
        <p>No matching moments</p>
      </div>

      <p class="diary-tip">Only show the latest 30 diary entries</p>
    </div>
  </div>
</template>
