<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { aboutContent, posts } from '../data/content'
import { appState } from '../state'
import AppIcon from './AppIcon.vue'

interface SearchResult {
  title: string
  excerpt: string
  path: string
  icon: string
  meta: string
}

interface SearchDocument {
  title: string
  path: string
  icon: string
  meta: string
  body: string
  searchable: string
  order: number
}

interface PagefindResultData {
  url: string
  excerpt: string
  meta?: { title?: string }
}

interface PagefindApi {
  options: (options: { excerptLength: number }) => Promise<void>
  search: (query: string) => Promise<{
    results: Array<{ data: () => Promise<PagefindResultData> }>
  }>
}

const route = useRoute()
const root = ref<HTMLElement>()
const desktopInput = ref<HTMLInputElement>()
const desktopQuery = ref('')
const mobileQuery = ref('')
const debouncedDesktop = ref('')
const debouncedMobile = ref('')
const desktopExpanded = ref(false)
let desktopTimer: number | undefined
let mobileTimer: number | undefined
let blurTimer: number | undefined
let focusTimer: number | undefined
let windowJustFocused = false
let pagefindPromise: Promise<PagefindApi | null> | undefined
let desktopSearchRequest = 0
let mobileSearchRequest = 0

function htmlToText(html: string) {
  if (typeof document === 'undefined') {
    return html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, ' ')
      .replace(/<[^>]+>/gu, ' ')
      .replace(/&nbsp;/giu, ' ')
      .replace(/&(?:amp|#38);/giu, '&')
      .replace(/&(?:lt|#60);/giu, '<')
      .replace(/&(?:gt|#62);/giu, '>')
      .replace(/&(?:quot|#34);/giu, '"')
      .replace(/&#(?:39|x27);/giu, "'")
      .replace(/\s+/gu, ' ')
      .trim()
  }

  const template = document.createElement('template')
  template.innerHTML = html
  return (template.content.textContent ?? '').replace(/\s+/g, ' ').trim()
}

function wordTokens(value: string) {
  return (
    value
      .replace(/([\p{Ll}\d])([\p{Lu}])/gu, '$1 $2')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .match(/[\p{Letter}\p{Number}]+/gu) ?? []
  )
}

function stemWord(word: string) {
  if (word.length <= 4) return word
  return word
    .replace(/ion$/u, '')
    .replace(/(?:ingly|edly|ing|ed)$/u, '')
    .replace(/s$/u, '')
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function makeExcerpt(body: string, stems: Set<string>) {
  const matches = Array.from(body.matchAll(/[\p{Letter}\p{Number}]+/gu))
  const hitIndex = matches.findIndex((match) =>
    stems.has(stemWord(match[0].toLocaleLowerCase())),
  )
  const startWord = Math.max(0, (hitIndex < 0 ? 0 : hitIndex) - 5)
  const endWord = Math.min(matches.length, startWord + 20)
  if (!matches.length) return ''

  const start = matches[startWord].index ?? 0
  const last = matches[Math.max(startWord, endWord - 1)]
  const end = (last.index ?? 0) + last[0].length
  const excerpt = body.slice(start, end)
  let cursor = 0
  let highlighted = ''
  for (const match of excerpt.matchAll(/[\p{Letter}\p{Number}]+/gu)) {
    const index = match.index ?? 0
    highlighted += escapeHtml(excerpt.slice(cursor, index))
    const word = escapeHtml(match[0])
    highlighted += stems.has(stemWord(match[0].toLocaleLowerCase()))
      ? `<mark>${word}</mark>`
      : word
    cursor = index + match[0].length
  }
  return highlighted + escapeHtml(excerpt.slice(cursor))
}

const searchDocuments: SearchDocument[] = (() => {
  let order = 0
  const documents: SearchDocument[] = []
  const aboutBody = htmlToText(aboutContent)
  documents.push({
    title: 'わたしの部屋',
    path: '/about/',
    icon: 'user',
    meta: 'Page',
    body: aboutBody,
    searchable: `わたしの部屋 About ${aboutBody}`,
    order: order++,
  })

  for (const post of posts.filter((item) => !item.draft)) {
    const body = post.encrypted ? post.title : htmlToText(post.content)
    const paths = post.alias
      ? [`/posts/${post.alias}/`, `/posts/${post.slug}/`]
      : [`/posts/${post.slug}/`]

    for (const path of paths) {
      documents.push({
        title: post.title,
        path,
        icon: post.encrypted ? 'lock' : 'file',
        meta: `${post.category} · ${post.published}`,
        body,
        searchable: [
          post.title,
          post.publicDescription ?? post.description,
          post.category,
          ...post.tags,
          body,
        ].join(' '),
        order: order++,
      })
    }
  }
  return documents
})()

function searchLocal(query: string): SearchResult[] {
  const queryWords = wordTokens(query)
  const queryStems = new Set(queryWords.map(stemWord))
  const camelCaseQuery = /[\p{Ll}\d][\p{Lu}]/u.test(query) && !/[\s_-]/u.test(query)
  if (!queryStems.size) return []

  return searchDocuments
    .map((document) => {
      const titleTokens = wordTokens(document.title).map(stemWord)
      const documentTokens = wordTokens(document.searchable).map(stemWord)
      const counts = new Map<string, number>()
      for (const token of documentTokens) {
        counts.set(token, (counts.get(token) ?? 0) + 1)
      }

      const matched = Array.from(queryStems).filter((stem) => counts.has(stem))
      if (!matched.length || (!camelCaseQuery && matched.length !== queryStems.size)) return null

      const normalizedTitle = wordTokens(document.title).join(' ')
      const normalizedQuery = queryWords.join(' ')
      const titleMatches = matched.filter((stem) => titleTokens.includes(stem)).length
      const frequency = matched.reduce(
        (total, stem) => total + Math.min(20, counts.get(stem) ?? 0),
        0,
      )
      const score =
        (normalizedTitle === normalizedQuery ? 200 : 0) +
        titleMatches * 30 +
        matched.length * 10 +
        frequency

      return {
        score,
        order: document.order,
        result: {
          title: document.title,
          excerpt: makeExcerpt(document.body || document.title, queryStems),
          path: document.path,
          icon: document.icon,
          meta: document.meta,
        } satisfies SearchResult,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((item) => item.result)
}

const desktopResults = ref<SearchResult[]>([])
const mobileResults = ref<SearchResult[]>([])

async function loadPagefind() {
  if (!import.meta.env.PROD || typeof window === 'undefined') return null
  if (!pagefindPromise) {
    pagefindPromise = (async () => {
      try {
        const moduleUrl = new URL('/pagefind/pagefind.js', window.location.origin).href
        const pagefind = (await import(/* @vite-ignore */ moduleUrl)) as PagefindApi
        await pagefind.options({ excerptLength: 20 })
        return pagefind
      } catch {
        return null
      }
    })()
  }
  return pagefindPromise
}

async function searchExact(query: string) {
  if (!query.trim()) return []
  const pagefind = await loadPagefind()
  if (!pagefind) return searchLocal(query)

  try {
    const response = await pagefind.search(query)
    const values = await Promise.all(response.results.map((entry) => entry.data()))
    return values.map((entry) => ({
      title: entry.meta?.title || 'Mizuki',
      excerpt: entry.excerpt,
      path: entry.url,
      icon: 'file',
      meta: 'Page',
    }))
  } catch {
    return searchLocal(query)
  }
}

async function updateDesktopResults(query: string) {
  const request = ++desktopSearchRequest
  const results = await searchExact(query)
  if (request === desktopSearchRequest && query === debouncedDesktop.value) {
    desktopResults.value = results
  }
}

async function updateMobileResults(query: string) {
  const request = ++mobileSearchRequest
  const results = await searchExact(query)
  if (request === mobileSearchRequest && query === debouncedMobile.value) {
    mobileResults.value = results
  }
}

function setSearchingClass(active: boolean) {
  const header = root.value?.closest('.site-header')
  header?.classList.toggle('is-searching', active)
  if (!active && !root.value?.matches(':hover')) {
    header?.querySelector<HTMLElement>('.desktop-nav')?.style.setProperty('opacity', '1')
  }
}

function handleDesktopPointerEnter() {
  if (
    window.matchMedia('(min-width: 1280px)').matches &&
    window.matchMedia('(hover: hover)').matches
  ) {
    root.value
      ?.closest('.site-header')
      ?.querySelector<HTMLElement>('.desktop-nav')
      ?.style.setProperty('opacity', '0')
  }
  expandDesktop()
}

function handleDesktopPointerLeave() {
  collapseDesktopIfEmpty()
  const header = root.value?.closest('.site-header')
  if (!header?.classList.contains('is-searching')) {
    header?.querySelector<HTMLElement>('.desktop-nav')?.style.setProperty('opacity', '1')
  }
}

function expandDesktop(force = false) {
  if (windowJustFocused && !force) return
  window.clearTimeout(blurTimer)
  desktopExpanded.value = true
  setSearchingClass(true)
  void loadPagefind()
  void nextTick(() => desktopInput.value?.focus())
}

function collapseDesktopIfEmpty() {
  if (!desktopQuery.value) {
    desktopExpanded.value = false
    setSearchingClass(false)
  }
}

function handleDesktopBlur() {
  window.clearTimeout(blurTimer)
  blurTimer = window.setTimeout(() => {
    desktopExpanded.value = false
    setSearchingClass(false)
  }, 200)
}

function toggleMobile() {
  appState.settingsOpen = false
  appState.mobileMenuOpen = false
  appState.searchOpen = !appState.searchOpen
  if (appState.searchOpen) void loadPagefind()
}

function selectResult(view: 'desktop' | 'mobile') {
  if (view === 'desktop') {
    desktopQuery.value = ''
    debouncedDesktop.value = ''
    desktopResults.value = []
    desktopExpanded.value = false
    setSearchingClass(false)
  } else {
    mobileQuery.value = ''
    debouncedMobile.value = ''
    mobileResults.value = []
    appState.searchOpen = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (desktopExpanded.value) {
    desktopExpanded.value = false
    setSearchingClass(false)
  }
  if (appState.searchOpen) appState.searchOpen = false
}

function handleWindowFocus() {
  windowJustFocused = true
  window.clearTimeout(focusTimer)
  focusTimer = window.setTimeout(() => {
    windowJustFocused = false
  }, 500)
}

function handleDocumentPointer(event: PointerEvent) {
  if (!appState.searchOpen) return
  const target = event.target as Node
  const panel = root.value?.querySelector<HTMLElement>('.mobile-search-panel')
  const trigger = root.value?.querySelector<HTMLElement>('.mobile-search-switch')
  if (!panel?.contains(target) && !trigger?.contains(target)) {
    appState.searchOpen = false
  }
}

watch(desktopQuery, (value) => {
  window.clearTimeout(desktopTimer)
  desktopTimer = window.setTimeout(() => {
    debouncedDesktop.value = value
    void updateDesktopResults(value)
  }, 300)
})

watch(mobileQuery, (value) => {
  window.clearTimeout(mobileTimer)
  mobileTimer = window.setTimeout(() => {
    debouncedMobile.value = value
    void updateMobileResults(value)
  }, 300)
})

watch(
  () => route.fullPath,
  () => {
    appState.searchOpen = false
    desktopExpanded.value = false
    setSearchingClass(false)
  },
)

onMounted(() => {
  window.addEventListener('focus', handleWindowFocus)
  window.addEventListener('keydown', handleKeydown)
  document.addEventListener('pointerdown', handleDocumentPointer)
})

onBeforeUnmount(() => {
  window.clearTimeout(desktopTimer)
  window.clearTimeout(mobileTimer)
  window.clearTimeout(blurTimer)
  window.clearTimeout(focusTimer)
  window.removeEventListener('focus', handleWindowFocus)
  window.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('pointerdown', handleDocumentPointer)
  setSearchingClass(false)
})
</script>

<template>
  <div ref="root" class="header-search">
    <div class="desktop-search-slot">
      <div
        class="desktop-search-control"
        :class="{ expanded: desktopExpanded }"
        @mouseenter="handleDesktopPointerEnter"
        @mouseleave="handleDesktopPointerLeave"
        @click="expandDesktop(true)"
      >
        <AppIcon name="search" :size="20" />
        <input
          ref="desktopInput"
          v-model="desktopQuery"
          type="text"
          placeholder="Search"
          aria-label="Search"
          @focus="expandDesktop(true)"
          @blur="handleDesktopBlur"
        />
      </div>

      <Transition name="panel">
        <div
          v-if="desktopExpanded && debouncedDesktop && desktopResults.length"
          class="search-panel desktop-search-results"
        >
          <RouterLink
            v-for="result in desktopResults"
            :key="result.path"
            :to="result.path"
            @mousedown.prevent
            @click="selectResult('desktop')"
          >
            <span>
              <strong>
                {{ result.title }}
                <AppIcon class="search-result-chevron" name="chevron-right" :size="12" />
              </strong>
              <small v-html="result.excerpt"></small>
            </span>
          </RouterLink>
        </div>
      </Transition>
    </div>

    <button
      id="search-switch"
      class="icon-button mobile-search-switch"
      type="button"
      aria-label="Search Panel"
      aria-controls="search-panel"
      :aria-expanded="appState.searchOpen"
      @click="toggleMobile"
    >
      <AppIcon name="search" :size="22" />
    </button>

    <Transition name="panel">
      <div v-if="appState.searchOpen" id="search-panel" class="search-panel mobile-search-panel">
        <div class="mobile-search-input">
          <AppIcon name="search" :size="20" />
          <input
            v-model="mobileQuery"
            type="search"
            placeholder="Search"
            aria-label="Search"
          />
        </div>
        <RouterLink
          v-for="result in mobileResults"
          :key="result.path"
          :to="result.path"
          @click="selectResult('mobile')"
        >
          <span>
            <strong>
              {{ result.title }}
              <AppIcon class="search-result-chevron" name="chevron-right" :size="12" />
            </strong>
            <small v-html="result.excerpt"></small>
          </span>
        </RouterLink>
      </div>
    </Transition>
  </div>
</template>
