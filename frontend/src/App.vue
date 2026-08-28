<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AppIcon from './components/AppIcon.vue'
import HeroBanner from './components/HeroBanner.vue'
import LeftSidebar from './components/LeftSidebar.vue'
import MusicPlayer from './components/MusicPlayer.vue'
import PioCompanion from './components/PioCompanion.vue'
import RightSidebar from './components/RightSidebar.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import {
  refreshToc,
  scrollToTocItem,
  tocState,
  updateActiveToc,
} from './components/toc'
import { albums } from './data/albums'
import { bannerImages, mobileBannerImages, posts } from './data/content'
import { musicState } from './music'
import { enhanceMath } from './markdown'
import { appState, closeOverlays } from './state'

const SITE_URL = 'https://mizuki.mysqil.com/'
const DEFAULT_IMAGE = '/assets/desktop-banner/1.webp'

function readOverlayImageIndex() {
  const imageCount = Math.min(bannerImages.length, mobileBannerImages.length)
  if (typeof window === 'undefined' || imageCount === 0) return 0
  try {
    const storedIndex = Number.parseInt(
      window.sessionStorage.getItem('mizuki_wallpaper_index') ?? '0',
      10,
    )
    return Number.isFinite(storedIndex) && storedIndex >= 0 && storedIndex < imageCount
      ? storedIndex
      : 0
  } catch {
    return 0
  }
}

const route = useRoute()
const router = useRouter()
const pageProgress = ref(0)
const progressVisible = ref(false)
const showBackTop = ref(false)
const floatingTocOpen = ref(false)
type FloatingControlKey = 'music' | 'toc' | 'home' | 'top'
type FloatingControlVisibility = Record<FloatingControlKey, boolean>

const floatingControlOrder: FloatingControlKey[] = ['music', 'toc', 'home', 'top']
const lockedFloatingControlVisibility = ref<FloatingControlVisibility | null>(null)
const overlayImageIndex = ref(readOverlayImageIndex())
const overlayMobile = ref(false)
const progressStartedAt = ref(0)
let progressFrame: number | undefined
let progressFinishTimer: number | undefined
let tocRefreshTimer: number | undefined
let tocObserver: MutationObserver | undefined
let overlayTimer: number | undefined
const overlayPreloadLinks: HTMLLinkElement[] = []

const hasHero = computed(
  () => appState.wallpaperMode === 'banner' || appState.wallpaperMode === 'fullscreen',
)
const isHome = computed(() => route.name === 'home' || route.name === 'home-page')
const floatingTocItems = computed(() => tocState.items)
const liveFloatingControlVisibility = computed<FloatingControlVisibility>(() => ({
  music: true,
  toc: floatingTocItems.value.length > 0,
  home: !isHome.value,
  top: showBackTop.value,
}))
const floatingControlVisibility = computed(
  () => lockedFloatingControlVisibility.value ?? liveFloatingControlVisibility.value,
)
const floatingControlVisibleCount = computed(() =>
  Math.max(
    1,
    floatingControlOrder.filter((key) => floatingControlVisibility.value[key]).length,
  ),
)

const currentArticle = computed(() => {
  if (route.name !== 'post' && typeof route.meta.canonicalSlug !== 'string') {
    return undefined
  }
  const value = route.params.slug
  const routeSlug = (Array.isArray(value) ? value.join('/') : String(value ?? '')).replace(
    /^\/+|\/+$/g,
    '',
  )
  const slug =
    typeof route.meta.canonicalSlug === 'string' ? route.meta.canonicalSlug : routeSlug
  return posts.find((post) => post.slug === slug || post.alias === slug)
})

const currentAlbum = computed(() => {
  if (route.name !== 'album') return undefined
  const value = route.params.id
  const id = Array.isArray(value) ? value[0] : value
  return albums.find((album) => album.id === id)
})
const isMissingContent = computed(
  () =>
    (route.name === 'post' && !currentArticle.value) ||
    (route.name === 'album' && !currentAlbum.value),
)

const pageTitle = computed(() => {
  if (isMissingContent.value) return '404 - Mizuki'
  if (currentArticle.value) return `${currentArticle.value.title} - Mizuki`
  if (currentAlbum.value) return `${currentAlbum.value.title} - Mizuki`
  const title = route.meta.title as string | undefined
  return title ? `${title} - Mizuki` : 'Mizuki - One demo website'
})

const routeDescriptions: Record<string, string> = {
  home: 'Mizuki - One demo website',
  'home-page': 'Mizuki - One demo website',
  archive: 'Archive - Mizuki',
  about: 'About - Mizuki',
  friends: 'Friends',
  anime: 'Record my anime journey',
  diary: 'Share life, anytime, anywhere',
  albums: 'Record beautiful moments in life',
  devices: 'My Devices - Mizuki',
  projects: 'My development project portfolio',
  skills: 'My technical skills and expertise',
  timeline: 'My growth journey and important milestones',
  'ai-tools': 'AI assistants and services that are part of my daily workflow',
  rss: 'RSS Feed - Mizuki',
  atom: 'Atom Feed - Mizuki',
  '404': 'Sorry, the page you visited does not exist or has been moved.',
  'not-found': 'Sorry, the page you visited does not exist or has been moved.',
}

const pageDescription = computed(
  () =>
    isMissingContent.value
      ? 'Sorry, the page you visited does not exist or has been moved.'
      : currentArticle.value?.publicDescription ??
        currentArticle.value?.description ??
        currentAlbum.value?.description ??
        routeDescriptions[String(route.name ?? '')] ??
        pageTitle.value,
)

function absoluteUrl(path: string) {
  return new URL(path.replace(/^\/+/, ''), SITE_URL).href
}

function pagePath(path: string) {
  if (path === '/') return '/'
  return `${path.replace(/\/+$/, '')}/`
}

function ensureMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  Object.entries(attributes).forEach(([name, value]) => element?.setAttribute(name, value))
}

function updateMetadata() {
  const metadataPath =
    isMissingContent.value || route.name === '404' || route.name === 'not-found'
      ? '/404/'
      : route.path
  const pageUrl = new URL(pagePath(metadataPath), SITE_URL).href
  const image = absoluteUrl(
    currentArticle.value?.ogImage || currentArticle.value?.cover || DEFAULT_IMAGE,
  )
  const title = pageTitle.value
  const description = pageDescription.value

  document.title = title
  document
    .querySelector<HTMLMetaElement>('meta[name="description"]')
    ?.setAttribute('content', description)
  ensureMeta('meta[name="author"]', { name: 'author', content: 'まつざか ゆき' })
  ensureMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'Mizuki' })
  ensureMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  ensureMeta('meta[property="og:description"]', {
    property: 'og:description',
    content: description,
  })
  ensureMeta('meta[property="og:type"]', {
    property: 'og:type',
    content: currentArticle.value ? 'article' : 'website',
  })
  ensureMeta('meta[property="og:url"]', { property: 'og:url', content: pageUrl })
  ensureMeta('meta[property="og:image"]', { property: 'og:image', content: image })
  ensureMeta('meta[property="og:image:width"]', { property: 'og:image:width', content: '1200' })
  ensureMeta('meta[property="og:image:height"]', { property: 'og:image:height', content: '630' })
  ensureMeta('meta[name="twitter:card"]', {
    name: 'twitter:card',
    content: 'summary_large_image',
  })
  ensureMeta('meta[property="twitter:url"]', {
    property: 'twitter:url',
    content: pageUrl,
  })
  ensureMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  ensureMeta('meta[name="twitter:description"]', {
    name: 'twitter:description',
    content: description,
  })
  ensureMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })

  if (currentArticle.value) {
    let schema = document.head.querySelector<HTMLScriptElement>('#blogposting-schema')
    if (!schema) {
      schema = document.createElement('script')
      schema.id = 'blogposting-schema'
      schema.type = 'application/ld+json'
      document.head.appendChild(schema)
    }
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: currentArticle.value.title,
      description,
      keywords: currentArticle.value.tags,
      author: {
        '@type': 'Person',
        name: 'まつざか ゆき',
        url: SITE_URL,
      },
      datePublished: currentArticle.value.published,
      inLanguage: 'en',
    })
  } else {
    document.head.querySelector('#blogposting-schema')?.remove()
  }
}

function animateProgress() {
  const elapsed = performance.now() - progressStartedAt.value
  pageProgress.value = Math.min(95, (elapsed / 6000) * 95)
  if (pageProgress.value < 95) progressFrame = requestAnimationFrame(animateProgress)
}

function startPageProgress() {
  window.clearTimeout(progressFinishTimer)
  if (progressFrame !== undefined) cancelAnimationFrame(progressFrame)
  pageProgress.value = 0
  progressVisible.value = true
  progressStartedAt.value = performance.now()
  progressFrame = requestAnimationFrame(animateProgress)
}

function finishPageProgress() {
  if (progressFrame !== undefined) cancelAnimationFrame(progressFrame)
  pageProgress.value = 100
  progressFinishTimer = window.setTimeout(() => {
    progressVisible.value = false
    pageProgress.value = 0
  }, 300)
}

function queueTocRefresh() {
  window.clearTimeout(tocRefreshTimer)
  tocRefreshTimer = window.setTimeout(() => {
    refreshToc()
    const main = document.querySelector('#main-content')
    if (main) void enhanceMath(main)
  }, 60)
}

function updateScroll() {
  const main = document.querySelector<HTMLElement>('#main-content')
  const contentTop = main ? main.getBoundingClientRect().top + window.scrollY : 0
  showBackTop.value = window.scrollY > contentTop + window.innerHeight / 4
  updateActiveToc()
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function floatingControlClasses(key: FloatingControlKey) {
  const visibility = floatingControlVisibility.value
  const index = floatingControlOrder.indexOf(key)
  const visible = visibility[key]
  const hasVisiblePredecessor = floatingControlOrder
    .slice(0, index)
    .some((controlKey) => visibility[controlKey])

  return {
    'is-collapsed': !visible,
    'is-stacked': visible && hasVisiblePredecessor,
  }
}

function syncFloatingControlCount() {
  if (typeof document === 'undefined') return
  document.documentElement.style.setProperty(
    '--fab-visible-count',
    String(floatingControlVisibleCount.value),
  )
}

function selectFloatingToc(id: string) {
  scrollToTocItem(id)
  floatingTocOpen.value = false
}

async function keepFloatingTocActiveItemVisible() {
  if (!floatingTocOpen.value || !tocState.activeId) return
  await nextTick()

  const content = document.querySelector<HTMLElement>('.floating-toc-panel-content')
  const activeItem = content?.querySelector<HTMLElement>('button.active')
  if (!content || !activeItem) return

  const contentRect = content.getBoundingClientRect()
  const itemRect = activeItem.getBoundingClientRect()
  if (itemRect.top < contentRect.top || itemRect.bottom > contentRect.bottom) {
    activeItem.scrollIntoView({ block: 'nearest' })
  }
}

function handleKeyboard(event: KeyboardEvent) {
  if (event.key !== 'Escape' || appState.searchOpen) return
  closeOverlays()
  floatingTocOpen.value = false
}

function handleDocumentPointer(event: PointerEvent) {
  const target = event.target as Element
  if (!target.closest('.floating-toc-wrapper')) floatingTocOpen.value = false
}

function updateOverlayViewport() {
  overlayMobile.value = window.innerWidth < 768
}

function preloadOverlayDefaults() {
  if (overlayPreloadLinks.length > 0) return

  const defaultImages = [
    { href: bannerImages[0], media: '(min-width: 768px)' },
    { href: mobileBannerImages[0], media: '(max-width: 767px)' },
  ]

  defaultImages.forEach(({ href, media }) => {
    if (!href) return
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'image'
    link.href = href
    link.media = media
    link.setAttribute('fetchpriority', 'high')
    document.head.appendChild(link)
    overlayPreloadLinks.push(link)
  })
}

function updateOverlayCarousel() {
  window.clearInterval(overlayTimer)
  overlayTimer = undefined
  const imageCount = Math.min(bannerImages.length, mobileBannerImages.length)
  if (document.hidden || imageCount === 0) return
  overlayImageIndex.value = readOverlayImageIndex()
  if (imageCount < 2) return
  overlayTimer = window.setInterval(() => {
    overlayImageIndex.value = (overlayImageIndex.value + 1) % imageCount
    window.sessionStorage.setItem('mizuki_wallpaper_index', String(overlayImageIndex.value))
  }, 5000)
}

function handleOverlayVisibility() {
  updateOverlayCarousel()
}

const removeBeforeHook = router.beforeEach(() => {
  startPageProgress()
})
const removeAfterHook = router.afterEach(() => {
  requestAnimationFrame(finishPageProgress)
})

watch(
  () => musicState.expanded,
  (expanded) => {
    lockedFloatingControlVisibility.value = expanded
      ? { ...liveFloatingControlVisibility.value }
      : null
  },
  { flush: 'sync' },
)

watch(floatingControlVisibleCount, syncFloatingControlCount, { immediate: true })

watch(
  [() => floatingTocOpen.value, () => tocState.activeId],
  () => void keepFloatingTocActiveItemVisible(),
  { flush: 'post' },
)

watch(
  () => route.fullPath,
  async (_fullPath, previousPath) => {
    if (typeof window === 'undefined') return
    updateMetadata()
    closeOverlays()
    floatingTocOpen.value = false
    await nextTick()
    queueTocRefresh()
    if (previousPath) {
      document.querySelector<HTMLElement>('#main-content')?.focus({ preventScroll: true })
    }
    updateScroll()
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll, { passive: true })
  window.addEventListener('keydown', handleKeyboard)
  document.addEventListener('pointerdown', handleDocumentPointer)
  document.addEventListener('visibilitychange', handleOverlayVisibility)
  window.addEventListener('resize', updateOverlayViewport, { passive: true })
  preloadOverlayDefaults()
  updateOverlayViewport()
  updateOverlayCarousel()
  const main = document.querySelector<HTMLElement>('#main-content')
  if (main) {
    tocObserver = new MutationObserver(queueTocRefresh)
    tocObserver.observe(main, { childList: true, subtree: true })
  }
  updateScroll()
  queueTocRefresh()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', updateScroll)
  window.removeEventListener('keydown', handleKeyboard)
  document.removeEventListener('pointerdown', handleDocumentPointer)
  document.removeEventListener('visibilitychange', handleOverlayVisibility)
  window.removeEventListener('resize', updateOverlayViewport)
  window.clearInterval(overlayTimer)
  overlayPreloadLinks.splice(0).forEach((link) => link.remove())
  window.clearTimeout(progressFinishTimer)
  window.clearTimeout(tocRefreshTimer)
  if (progressFrame !== undefined) cancelAnimationFrame(progressFrame)
  tocObserver?.disconnect()
  document.documentElement.style.removeProperty('--fab-visible-count')
  removeBeforeHook()
  removeAfterHook()
})
</script>

<template>
  <div class="app-shell" :class="{ 'has-hero': hasHero, 'is-home': isHome }">
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div
      class="page-progress"
      :class="{ visible: progressVisible }"
      :style="{ transform: `scaleX(${pageProgress / 100})`, opacity: progressVisible ? 1 : 0 }"
    />
    <div v-if="appState.wallpaperMode === 'overlay'" class="overlay-wallpaper" aria-hidden="true">
      <img
        v-for="(image, index) in (overlayMobile ? mobileBannerImages : bannerImages)"
        :key="image"
        :src="image"
        alt=""
        decoding="async"
        :loading="index === 0 ? 'eager' : 'lazy'"
        :fetchpriority="index === 0 ? 'high' : undefined"
        :class="{ active: index === overlayImageIndex }"
      />
    </div>

    <div class="top-row">
      <SiteHeader />
    </div>

    <HeroBanner />

    <div v-if="!hasHero" class="navbar-spacer" />

    <div class="page-stage" :class="{ 'overlay-stage': appState.wallpaperMode === 'overlay' }">
      <div class="site-grid" :data-layout-mode="appState.postListLayout">
        <LeftSidebar />

        <main id="main-content" class="main-column" tabindex="-1">
          <RouterView v-slot="{ Component }">
            <Transition name="route" mode="out-in">
              <component :is="Component" :key="route.fullPath" />
            </Transition>
          </RouterView>
          <SiteFooter class="desktop-site-footer" />
        </main>

        <RightSidebar />
        <SiteFooter class="mobile-site-footer" />
      </div>
    </div>

    <div class="floating-controls" :class="{ 'music-open': musicState.expanded }">
      <div
        class="floating-control-item"
        :class="floatingControlClasses('music')"
        data-control-key="music"
      >
        <button
          class="floating-button music-fab"
          :class="{ active: musicState.expanded, playing: musicState.playing, loading: musicState.loading }"
          type="button"
          :aria-label="musicState.expanded ? `Collapse music player: ${musicState.playlist[musicState.currentIndex].title}` : `Open music player: ${musicState.playlist[musicState.currentIndex].title}`"
          :title="musicState.expanded ? `收起音乐控制中心：${musicState.playlist[musicState.currentIndex].title}` : `打开音乐控制中心：${musicState.playlist[musicState.currentIndex].title}`"
          :aria-expanded="musicState.expanded"
          @click="musicState.expanded = !musicState.expanded"
        >
          <span v-if="musicState.loading" class="music-fab-spinner" aria-hidden="true" />
          <AppIcon v-else name="music" :size="20" />
          <i v-if="musicState.playing" class="music-fab-dot" />
        </button>
      </div>

      <div
        class="floating-control-item"
        :class="floatingControlClasses('toc')"
        data-control-key="toc"
      >
        <div class="floating-toc-wrapper">
          <Transition name="panel">
            <nav v-if="floatingTocOpen" class="floating-toc-panel" aria-label="Table of contents">
              <div class="floating-toc-header">
                <h3>Table of Contents</h3>
                <button
                  class="floating-toc-close"
                  type="button"
                  aria-label="Close TOC"
                  @click.stop="floatingTocOpen = false"
                >
                  <AppIcon name="material-symbols:close" :size="18" />
                </button>
              </div>
              <div class="floating-toc-panel-content">
                <button
                  v-for="item in floatingTocItems"
                  :key="item.id"
                  type="button"
                  :class="{
                    active: tocState.activeId === item.id,
                    'toc-level-0': item.depth === 0,
                  }"
                  :style="{ paddingLeft: `${0.5 + item.depth}rem` }"
                  @click="selectFloatingToc(item.id)"
                >
                  <span v-if="item.depth === 0" class="toc-badge">{{ item.badge }}</span>
                  <i v-else :class="item.depth > 1 ? 'toc-dot-small' : 'toc-dot'" />
                  <span class="toc-text">{{ item.text }}</span>
                </button>
              </div>
            </nav>
          </Transition>
          <button
            id="floating-toc-btn"
            class="floating-button"
            :class="{ active: floatingTocOpen }"
            type="button"
            aria-label="Table of contents"
            :aria-expanded="floatingTocOpen"
            :aria-hidden="!floatingControlVisibility.toc || undefined"
            :tabindex="floatingControlVisibility.toc ? undefined : -1"
            @click.stop="floatingTocOpen = !floatingTocOpen"
          >
            <AppIcon name="material-symbols:format-list-bulleted-rounded" :size="21" />
          </button>
        </div>
      </div>

      <div
        class="floating-control-item"
        :class="floatingControlClasses('home')"
        data-control-key="home"
      >
        <RouterLink
          id="back-to-home-btn"
          class="floating-button"
          to="/"
          aria-label="Back home"
          :aria-hidden="!floatingControlVisibility.home || undefined"
          :tabindex="floatingControlVisibility.home ? undefined : -1"
        >
          <AppIcon name="material-symbols:home-outline-rounded" :size="21" />
        </RouterLink>
      </div>

      <div
        class="floating-control-item"
        :class="floatingControlClasses('top')"
        data-control-key="top"
      >
        <button
          id="back-to-top-btn"
          class="floating-button"
          type="button"
          aria-label="Back to top"
          :aria-hidden="!floatingControlVisibility.top || undefined"
          :tabindex="floatingControlVisibility.top ? undefined : -1"
          @click="scrollToTop"
        >
          <AppIcon name="arrow-up" :size="22" />
        </button>
      </div>
    </div>

    <PioCompanion />
    <SettingsPanel />
    <MusicPlayer />
  </div>
</template>
