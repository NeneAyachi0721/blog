<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { albums } from '../data/albums'
import { bannerImages, bannerSubtitles, mobileBannerImages, posts } from '../data/content'
import { appState } from '../state'
import AppIcon from './AppIcon.vue'

// Mizuki's banner carousel interval is configured as 3 seconds. Keep the
// fullscreen wallpaper carousel separate: that one intentionally uses 5s.
const CAROUSEL_INTERVAL = 3000
const route = useRoute()

const randomIndex = (length: number) => (length > 1 ? Math.floor(Math.random() * length) : 0)
const desktopIndex = ref(randomIndex(bannerImages.length))
const mobileIndex = ref(randomIndex(mobileBannerImages.length))
const mobileViewport = ref(
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
)
const typedSubtitle = ref('')
const deleting = ref(false)
const subtitleIndex = ref(0)
const documentHidden = ref(typeof document !== 'undefined' ? document.hidden : false)
const kenBurnsPaused = ref(documentHidden.value)
const suppressFrameTransition = ref(false)
// Mizuki renders inner-page titles on a fresh document load. Route changes
// briefly reset the overlay so the title can replay the original entrance.
const pageOverlayReady = ref(true)
const pageOverlayScrollProgress = ref(0)

let carouselTimer: number | undefined
let typeTimer: number | undefined
let intervalStartedAt = 0
let remainingTime = CAROUSEL_INTERVAL
const pointerPaused = ref(false)
let touchStartX = 0
let touchStartY = 0
let touchIsSwiping = false
let mediaQuery: MediaQueryList | undefined
let overlayScrollFrame: number | undefined
let breakpointTransitionFrame: number | undefined
let standbyImage: HTMLImageElement | undefined
type CarouselGroup = 'mobile' | 'desktop'
const crossfadeLocked: Record<CarouselGroup, boolean> = { mobile: false, desktop: false }
const crossfadeUnlockTimers: Partial<Record<CarouselGroup, number>> = {}

const isHome = computed(() => route.name === 'home' || route.name === 'home-page')
const visible = computed(
  () => appState.wallpaperMode === 'banner' || appState.wallpaperMode === 'fullscreen',
)
const activeIndex = computed(() => (mobileViewport.value ? mobileIndex.value : desktopIndex.value))
const activeDesktopImage = computed(
  () => bannerImages[desktopIndex.value] ?? bannerImages[0] ?? '',
)
const activeMobileImage = computed(
  () => mobileBannerImages[mobileIndex.value] ?? mobileBannerImages[0] ?? '',
)
const activeFrameKey = computed(
  () => `${mobileViewport.value ? 'mobile' : 'desktop'}-${activeIndex.value}`,
)
const pageOverlayStyle = computed(() => ({
  opacity: String(1 - pageOverlayScrollProgress.value),
  transform: `translateY(${-pageOverlayScrollProgress.value * 30}px) scale(${1 - pageOverlayScrollProgress.value * 0.05})`,
}))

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

const archiveCategoryTitle = computed(() => {
  if (route.name !== 'archive') return undefined

  const categoryValue = route.query.category
  const category = Array.isArray(categoryValue) ? categoryValue[0] : categoryValue
  if (typeof category === 'string' && category) return category

  const uncategorizedValue = route.query.uncategorized
  const uncategorized = Array.isArray(uncategorizedValue)
    ? uncategorizedValue[0]
    : uncategorizedValue
  return typeof uncategorized === 'string' && uncategorized ? 'Uncategorized' : undefined
})

const innerTitle = computed(() => {
  if (route.name === 'post' && !currentArticle.value) return '404'
  if (route.name === 'album') {
    const value = route.params.id
    const id = Array.isArray(value) ? value[0] : value
    return albums.find((album) => album.id === id)?.title ?? '404'
  }
  return (
    currentArticle.value?.title ??
    archiveCategoryTitle.value ??
    (route.meta.title as string | undefined) ??
    'Mizuki'
  )
})

function advance(direction = 1) {
  const group: CarouselGroup = mobileViewport.value ? 'mobile' : 'desktop'
  if (crossfadeLocked[group]) return false
  const imageCount = group === 'mobile' ? mobileBannerImages.length : bannerImages.length
  if (imageCount <= 1) return false

  crossfadeLocked[group] = true
  if (mobileViewport.value) {
    mobileIndex.value =
      (mobileIndex.value + direction + mobileBannerImages.length) % mobileBannerImages.length
  } else {
    desktopIndex.value =
      (desktopIndex.value + direction + bannerImages.length) % bannerImages.length
  }
  window.clearTimeout(crossfadeUnlockTimers[group])
  crossfadeUnlockTimers[group] = window.setTimeout(() => {
    crossfadeLocked[group] = false
    delete crossfadeUnlockTimers[group]
  }, 1250)
  return true
}

function stopCarousel(preserveRemaining = true) {
  if (carouselTimer !== undefined) {
    if (preserveRemaining && intervalStartedAt) {
      remainingTime = Math.max(0, remainingTime - (performance.now() - intervalStartedAt))
    }
    window.clearTimeout(carouselTimer)
    carouselTimer = undefined
  }
}

function startCarousel(fromRemaining = false) {
  stopCarousel(false)
  if (pointerPaused.value || document.hidden || bannerImages.length < 2) return
  const delay = fromRemaining && remainingTime > 0 ? remainingTime : CAROUSEL_INTERVAL
  remainingTime = delay
  intervalStartedAt = performance.now()
  carouselTimer = window.setTimeout(() => {
    advance()
    remainingTime = CAROUSEL_INTERVAL
    startCarousel()
  }, delay)
}

function pauseCarousel(pauseMotion = true) {
  pointerPaused.value = true
  if (pauseMotion) kenBurnsPaused.value = true
  stopCarousel(true)
}

function resumeCarousel(resumeMotion = true) {
  pointerPaused.value = false
  if (resumeMotion) kenBurnsPaused.value = false
  startCarousel(true)
}

function handleVisibility() {
  documentHidden.value = document.hidden
  if (document.hidden) {
    kenBurnsPaused.value = true
    stopCarousel(true)
  } else if (!pointerPaused.value) {
    kenBurnsPaused.value = false
    startCarousel(true)
  }
}

function handleTouchStart(event: TouchEvent) {
  touchStartX = event.touches[0]?.clientX ?? 0
  touchStartY = event.touches[0]?.clientY ?? 0
  touchIsSwiping = false
  pauseCarousel(false)
}

function handleTouchMove(event: TouchEvent) {
  const touch = event.touches[0]
  if (!touchStartX || !touchStartY || !touch) return
  const deltaX = Math.abs(touch.clientX - touchStartX)
  const deltaY = Math.abs(touch.clientY - touchStartY)
  if (deltaX > deltaY && deltaX > 30) {
    touchIsSwiping = true
    event.preventDefault()
  }
}

function handleTouchEnd(event: TouchEvent) {
  const end = event.changedTouches[0]
  if (end) {
    const deltaX = touchStartX - end.clientX
    if (touchIsSwiping && Math.abs(deltaX) > 50) {
      if (advance(deltaX > 0 ? 1 : -1)) remainingTime = CAROUSEL_INTERVAL
    }
  }
  touchStartX = 0
  touchStartY = 0
  touchIsSwiping = false
  resumeCarousel(false)
}

function typeNext() {
  window.clearTimeout(typeTimer)
  const source = bannerSubtitles[subtitleIndex.value] ?? ''
  if (!deleting.value) {
    if (typedSubtitle.value.length < source.length) {
      typedSubtitle.value = source.slice(0, typedSubtitle.value.length + 1)
      typeTimer = window.setTimeout(typeNext, 100)
    } else {
      deleting.value = true
      typeTimer = window.setTimeout(typeNext, 2000)
    }
  } else {
    if (typedSubtitle.value.length > 0) {
      typedSubtitle.value = source.slice(0, typedSubtitle.value.length - 1)
      typeTimer = window.setTimeout(typeNext, 50)
    } else {
      deleting.value = false
      subtitleIndex.value = (subtitleIndex.value + 1) % bannerSubtitles.length
      typeTimer = window.setTimeout(typeNext, 100)
    }
  }
}

function preloadStandbyFrame() {
  const src = mobileViewport.value ? activeDesktopImage.value : activeMobileImage.value
  if (!src) return
  standbyImage = new Image()
  standbyImage.decoding = 'async'
  standbyImage.loading = 'eager'
  standbyImage.setAttribute('fetchpriority', 'high')
  standbyImage.src = src
}

function updateViewport(event?: MediaQueryListEvent) {
  const nextMobile = event?.matches ?? mediaQuery?.matches ?? window.innerWidth < 768
  if (nextMobile === mobileViewport.value) return

  // Mizuki keeps desktop and mobile tracks mounted and switches between them
  // immediately at 768px. Suppress only this breakpoint transition; timed
  // carousel changes continue to use the 1.2s crossfade.
  suppressFrameTransition.value = true
  mobileViewport.value = nextMobile
  if (breakpointTransitionFrame !== undefined) {
    window.cancelAnimationFrame(breakpointTransitionFrame)
  }
  breakpointTransitionFrame = window.requestAnimationFrame(() => {
    breakpointTransitionFrame = undefined
    suppressFrameTransition.value = false
  })
  preloadStandbyFrame()
}

function updatePageOverlayScroll() {
  if (overlayScrollFrame !== undefined) return
  overlayScrollFrame = window.requestAnimationFrame(() => {
    overlayScrollFrame = undefined
    const bannerHeight =
      appState.wallpaperMode === 'fullscreen' ? window.innerHeight : window.innerHeight * 0.65
    pageOverlayScrollProgress.value = Math.min(Math.max(window.scrollY / bannerHeight, 0), 1)
  })
}

function revealPageOverlay() {
  pageOverlayReady.value = true
  updatePageOverlayScroll()
}

watch(
  () => route.fullPath,
  () => {
    pageOverlayReady.value = false
    pageOverlayScrollProgress.value = 0
  },
)

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 767px)')
  updateViewport()
  mediaQuery.addEventListener('change', updateViewport)
  document.addEventListener('visibilitychange', handleVisibility)
  document.addEventListener('mizuki:page:view', revealPageOverlay)
  window.addEventListener('scroll', updatePageOverlayScroll, { passive: true })
  window.addEventListener('resize', updatePageOverlayScroll, { passive: true })
  preloadStandbyFrame()
  startCarousel()
  typeNext()
  updatePageOverlayScroll()
})

onBeforeUnmount(() => {
  stopCarousel(false)
  window.clearTimeout(typeTimer)
  Object.values(crossfadeUnlockTimers).forEach((timer) => window.clearTimeout(timer))
  document.removeEventListener('visibilitychange', handleVisibility)
  document.removeEventListener('mizuki:page:view', revealPageOverlay)
  window.removeEventListener('scroll', updatePageOverlayScroll)
  window.removeEventListener('resize', updatePageOverlayScroll)
  mediaQuery?.removeEventListener('change', updateViewport)
  if (overlayScrollFrame !== undefined) window.cancelAnimationFrame(overlayScrollFrame)
  if (breakpointTransitionFrame !== undefined) {
    window.cancelAnimationFrame(breakpointTransitionFrame)
  }
  standbyImage?.removeAttribute('src')
})
</script>

<template>
  <section
    v-if="visible"
    class="hero-banner"
    :class="{
      'is-home': isHome,
      'is-inner': !isHome,
      'is-fullscreen': appState.wallpaperMode === 'fullscreen',
      'is-carousel-paused': kenBurnsPaused || documentHidden,
    }"
    aria-label="Site banner"
  >
    <div
      class="banner-images"
      @mouseenter="pauseCarousel()"
      @mouseleave="resumeCarousel()"
      @touchstart.passive="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend.passive="handleTouchEnd"
    >
      <Transition
        name="banner-frame"
        :css="!suppressFrameTransition"
        :duration="{ enter: 1200, leave: 1250 }"
      >
        <picture :key="activeFrameKey" class="banner-picture active">
          <source media="(max-width: 767px)" :srcset="activeMobileImage" />
          <img
            :src="activeDesktopImage"
            :alt="`${mobileViewport ? 'Mobile' : 'Desktop'} banner image ${activeIndex + 1}`"
            decoding="async"
            loading="eager"
            fetchpriority="high"
          />
        </picture>
      </Transition>
    </div>
    <div class="banner-shade" />

    <div v-show="isHome && appState.bannerTitleEnabled" class="banner-text-overlay">
      <div class="banner-copy">
        <h1 class="banner-title">わたしの部屋</h1>
        <h2 class="banner-subtitle"><span>{{ typedSubtitle }}</span></h2>
      </div>
    </div>

    <div
      v-if="!isHome && pageOverlayReady"
      :key="route.fullPath"
      class="banner-page-overlay"
      :style="pageOverlayStyle"
    >
      <h2 id="page-overlay-title" class="page-overlay-title anim-in">{{ innerTitle }}</h2>
      <div v-if="currentArticle" class="page-overlay-meta anim-in">
        <span><AppIcon name="material-symbols:calendar-month-outline-rounded" :size="17" />{{ currentArticle.published }}</span>
        <span><AppIcon name="material-symbols:folder-outline" :size="17" />{{ currentArticle.category }}</span>
        <span><AppIcon name="material-symbols:ink-pen-outline-rounded" :size="17" />{{ currentArticle.words }} 字</span>
      </div>
    </div>

    <div v-if="appState.wavesEnabled" class="banner-waves" aria-hidden="true">
      <svg viewBox="0 20 150 32" preserveAspectRatio="none">
        <defs>
          <path id="gentle-wave" d="M-160 44c30 0 58-18 88-18s58 18 88 18 58-18 88-18 58 18 88 18v48h-352z" />
        </defs>
        <g class="parallax">
          <use href="#gentle-wave" x="48" y="0" />
          <use href="#gentle-wave" x="48" y="3" />
          <use href="#gentle-wave" x="48" y="5" />
          <use href="#gentle-wave" x="48" y="7" />
        </g>
      </svg>
    </div>
  </section>
</template>
