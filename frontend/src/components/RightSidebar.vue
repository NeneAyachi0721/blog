<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { categoryCounts, postPath, posts, siteTotalWords } from '../data/content'
import {
  currentTrack,
  formatTime,
  musicModeLabel,
  musicState,
  nextTrack,
  previousTrack,
  seekTo,
  selectTrack,
  setVolume,
  toggleMode,
  toggleMute,
  togglePlayback,
} from '../music'
import AppIcon from './AppIcon.vue'

type CalendarView = 'day' | 'month' | 'year'

const route = useRoute()
const today = ref(new Date())
const currentYear = ref(today.value.getFullYear())
const currentMonth = ref(today.value.getMonth())
const selectedDate = ref<string | null>(null)
const calendarView = ref<CalendarView>('day')
const sidebarPlaylistOpen = ref(false)
const categoriesExpanded = ref(false)
const yearPicker = ref<HTMLElement | null>(null)
let dateCheckTimer: number | undefined
let sidebarVolumeDragging = false
let sidebarSeekDragging = false
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

const postDateMap = computed(() => {
  const map = new Map<string, typeof posts>()
  posts.forEach((post) => {
    const list = map.get(post.published) ?? []
    map.set(post.published, [...list, post])
  })
  return map
})

const monthLabel = computed(() => `${currentYear.value} ${monthNames[currentMonth.value]}`)
const categoryEntries = computed(() => Object.entries(categoryCounts))
const categoriesCollapsible = computed(() => categoryEntries.value.length >= 5)
const sidebarModeIcon = computed(() => {
  if (musicState.shuffled) return 'music-shuffle'
  if (musicState.repeatMode === 1) return 'music-repeat-one'
  return 'music-repeat'
})

const calendarDays = computed(() => {
  const firstDay = (new Date(currentYear.value, currentMonth.value, 1).getDay() + 6) % 7
  const total = new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
  return [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: total }, (_, index) => index + 1),
  ]
})

const displayedPosts = computed(() => {
  if (selectedDate.value) {
    const selectedPosts = postDateMap.value.get(selectedDate.value)
    if (selectedPosts?.length) return selectedPosts
  }
  const prefix = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}-`
  return posts.filter((post) => post.published.startsWith(prefix))
})

const yearRange = computed(() => {
  const postYears = posts.map((post) => Number(post.published.slice(0, 4))).filter(Number.isFinite)
  const min = Math.min(today.value.getFullYear(), ...postYears)
  const max = Math.max(today.value.getFullYear() + 5, ...postYears)
  return Array.from({ length: max - min + 1 }, (_, index) => min + index)
})

const totalWords = computed(() => siteTotalWords)
const runningDays = computed(() =>
  Math.ceil(Math.abs(today.value.getTime() - new Date('2025-01-01').getTime()) / 86400000),
)
const lastUpdateDays = computed(() => {
  const latest = Math.max(...posts.map((post) => new Date(`${post.published}T00:00:00Z`).getTime()))
  return Number.isFinite(latest)
    ? Math.floor(Math.abs(today.value.getTime() - latest) / 86400000)
    : 0
})
const backToTodayVisible = computed(
  () =>
    currentYear.value !== today.value.getFullYear() ||
    currentMonth.value !== today.value.getMonth() ||
    selectedDate.value !== null,
)

function moveMonth(offset: number) {
  const next = new Date(currentYear.value, currentMonth.value + offset, 1)
  currentYear.value = next.getFullYear()
  currentMonth.value = next.getMonth()
  selectedDate.value = null
}

function hasPost(day: number | null) {
  return day ? postDateMap.value.has(dateKey(currentYear.value, currentMonth.value, day)) : false
}

function postCount(day: number | null) {
  return day ? (postDateMap.value.get(dateKey(currentYear.value, currentMonth.value, day))?.length ?? 0) : 0
}

function monthHasPost(month: number) {
  const prefix = `${currentYear.value}-${String(month + 1).padStart(2, '0')}-`
  return posts.some((post) => post.published.startsWith(prefix))
}

function yearHasPost(year: number) {
  return posts.some((post) => post.published.startsWith(`${year}-`))
}

function isToday(day: number | null) {
  return (
    day === today.value.getDate() &&
    currentMonth.value === today.value.getMonth() &&
    currentYear.value === today.value.getFullYear()
  )
}

function isSelected(day: number | null) {
  return day ? selectedDate.value === dateKey(currentYear.value, currentMonth.value, day) : false
}

function selectDay(day: number | null) {
  if (!day) return
  const key = dateKey(currentYear.value, currentMonth.value, day)
  selectedDate.value = selectedDate.value === key ? null : key
}

function handleCalendarTitle() {
  if (calendarView.value === 'day') calendarView.value = 'month'
  else if (calendarView.value === 'month') calendarView.value = 'year'
  else calendarView.value = 'day'
}

function selectMonth(month: number) {
  currentMonth.value = month
  selectedDate.value = null
  calendarView.value = 'day'
}

function selectYear(year: number) {
  currentYear.value = year
  calendarView.value = 'month'
}

function backToToday() {
  currentYear.value = today.value.getFullYear()
  currentMonth.value = today.value.getMonth()
  selectedDate.value = null
  calendarView.value = 'day'
}

function pointerRatio(event: PointerEvent) {
  const element = event.currentTarget as HTMLElement
  const rect = element.getBoundingClientRect()
  return Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
}

function updateSidebarVolume(event: PointerEvent) {
  setVolume(pointerRatio(event))
}

function startSidebarVolume(event: PointerEvent) {
  sidebarVolumeDragging = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  updateSidebarVolume(event)
}

function moveSidebarVolume(event: PointerEvent) {
  if (sidebarVolumeDragging) updateSidebarVolume(event)
}

function endSidebarVolume() {
  sidebarVolumeDragging = false
}

function handleSidebarVolumeKey(event: KeyboardEvent) {
  let next = musicState.muted ? 0 : musicState.volume
  if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next -= 0.05
  else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next += 0.05
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = 1
  else if (event.key === 'Enter') {
    event.preventDefault()
    toggleMute()
    return
  } else return
  event.preventDefault()
  setVolume(Math.max(0, Math.min(1, next)))
}

function updateSidebarSeek(event: PointerEvent) {
  if (musicState.duration > 0) seekTo(pointerRatio(event) * musicState.duration)
}

function startSidebarSeek(event: PointerEvent) {
  sidebarSeekDragging = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  updateSidebarSeek(event)
}

function moveSidebarSeek(event: PointerEvent) {
  if (sidebarSeekDragging) updateSidebarSeek(event)
}

function endSidebarSeek() {
  sidebarSeekDragging = false
}

function handleSidebarSeekKey(event: KeyboardEvent) {
  let next = musicState.currentTime
  if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next -= 5
  else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next += 5
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = musicState.duration
  else if (event.key === 'Enter' || event.key === ' ') next = musicState.duration / 2
  else return
  event.preventDefault()
  seekTo(Math.max(0, Math.min(musicState.duration, next)))
}

watch(
  () => route.fullPath,
  () => {
    if (route.name !== 'post') return
    const value = route.params.slug
    const slug = (Array.isArray(value) ? value.join('/') : String(value ?? '')).replace(
      /^\/+|\/+$/g,
      '',
    )
    const post = posts.find((item) => item.slug === slug)
    if (!post) return
    const date = new Date(`${post.published}T00:00:00`)
    currentYear.value = date.getFullYear()
    currentMonth.value = date.getMonth()
    selectedDate.value = null
  },
  { immediate: true },
)

watch(calendarView, async (view) => {
  if (view !== 'year') return
  await nextTick()
  window.setTimeout(() => {
    yearPicker.value?.querySelector<HTMLElement>('button.active')?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })
  }, 50)
})

onMounted(() => {
  dateCheckTimer = window.setInterval(() => {
    today.value = new Date()
  }, 3600000)
})

onBeforeUnmount(() => window.clearInterval(dateCheckTimer))
</script>

<template>
  <aside class="sidebar right-sidebar" aria-label="Site widgets">
    <div class="sidebar-top-stack">
      <section class="widget stats-widget reveal-card">
      <div class="widget-title">
        <span class="title-mark" />
        <AppIcon name="timeline" :size="18" />
        <h3>Site Statistics</h3>
      </div>
      <dl class="stat-list">
        <div>
          <dt><AppIcon name="stats-article" :size="17" /><span>Posts</span></dt>
          <dd><strong>{{ posts.length }}</strong></dd>
        </div>
        <div>
          <dt><AppIcon name="stats-folder" :size="17" /><span>Categories</span></dt>
          <dd><strong>{{ Object.keys(categoryCounts).length }}</strong></dd>
        </div>
        <div>
          <dt><AppIcon name="stats-label" :size="17" /><span>Tags</span></dt>
          <dd><strong>{{ new Set(posts.flatMap((post) => post.tags)).size }}</strong></dd>
        </div>
        <div>
          <dt><AppIcon name="stats-text" :size="17" /><span>Total Words</span></dt>
          <dd><strong>{{ totalWords.toLocaleString() }}</strong></dd>
        </div>
        <div>
          <dt><AppIcon name="stats-calendar-clock" :size="17" /><span>Running Days</span></dt>
          <dd><strong>{{ runningDays }}</strong><span>days</span></dd>
        </div>
        <div>
          <dt><AppIcon name="stats-heart" :size="17" /><span>Last Activity</span></dt>
          <dd><strong>{{ lastUpdateDays }}</strong><span>days ago</span></dd>
        </div>
      </dl>
      </section>

      <section class="widget calendar-widget reveal-card">
      <div class="calendar-header">
        <button type="button" class="calendar-title" aria-label="Select month or year" @click="handleCalendarTitle">
          {{ monthLabel }}
        </button>
        <div class="calendar-actions">
          <button v-if="backToTodayVisible" type="button" aria-label="Back to today" @click="backToToday">
            <AppIcon name="reset" :size="18" />
          </button>
          <button type="button" aria-label="Previous month" :class="{ invisible: calendarView !== 'day' }" @click="moveMonth(-1)"><AppIcon name="calendar-arrow-left" :size="17" /></button>
          <button type="button" aria-label="Next month" :class="{ invisible: calendarView !== 'day' }" @click="moveMonth(1)"><AppIcon class="calendar-arrow-next" name="calendar-arrow-left" :size="17" /></button>
        </div>
      </div>

      <div class="calendar-body">
        <div class="calendar-day-view">
          <div class="calendar-grid weekday-grid">
            <span v-for="day in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']" :key="day">{{ day }}</span>
          </div>
          <div class="calendar-grid">
            <button
              v-for="(day, index) in calendarDays"
              :key="index"
              type="button"
              :disabled="!day"
              :class="{
                today: isToday(day),
                selected: isSelected(day),
                'has-post': hasPost(day),
                empty: !day,
              }"
              @click="selectDay(day)"
            >
              {{ day }}
              <span v-if="postCount(day) > 1" class="calendar-post-count">{{ postCount(day) }}</span>
            </button>
          </div>
          <div class="calendar-posts" :class="{ empty: displayedPosts.length === 0 }">
            <RouterLink
              v-for="post in displayedPosts"
              :key="post.slug"
              :to="postPath(post)"
              :class="{ current: route.path === postPath(post) }"
            >
              <strong>{{ post.title }}</strong>
              <span>{{ Number(post.published.slice(5, 7)) }}-{{ Number(post.published.slice(8, 10)) }}</span>
            </RouterLink>
          </div>
        </div>

        <div v-if="calendarView !== 'day'" class="calendar-selection-panel">
          <div v-if="calendarView === 'month'" class="calendar-picker month-picker">
            <button
              v-for="(month, index) in monthNames"
              :key="month"
              type="button"
              :class="{ active: currentMonth === index }"
              :data-month="index"
              @click="selectMonth(index)"
            >
              <span>{{ month }}</span><i :class="{ visible: monthHasPost(index) }" />
            </button>
          </div>
          <div v-else ref="yearPicker" class="calendar-picker year-picker">
            <button
              v-for="year in yearRange"
              :key="year"
              type="button"
              :class="{ active: currentYear === year }"
              :data-year="year"
              @click="selectYear(year)"
            >
              <span>{{ year }}</span><i :class="{ visible: yearHasPost(year) }" />
            </button>
          </div>
        </div>
      </div>
      </section>
    </div>

    <div class="sidebar-sticky-stack">
      <section class="widget categories-widget reveal-card">
      <div class="widget-title">
        <span class="title-mark" />
        <AppIcon name="folder" :size="18" />
        <h3>Categories</h3>
      </div>
      <div
        class="category-list"
        :class="{ 'category-list-collapsed': categoriesCollapsible && !categoriesExpanded }"
      >
        <RouterLink
          v-for="[category, count] in categoryEntries"
          :key="category"
          :to="{ path: '/archive/', query: { category } }"
          :aria-label="`View all posts in the ${category.trim()} category`"
        >
          <span>{{ category }}</span><b>{{ count }}</b>
        </RouterLink>
      </div>
      <div v-if="categoriesCollapsible && !categoriesExpanded" class="category-expand-wrap">
        <button type="button" class="category-expand-button" @click="categoriesExpanded = true">
          <AppIcon name="more" :size="24" />
          <span>More</span>
        </button>
      </div>
      </section>

      <section class="widget sidebar-music reveal-card">
      <div class="widget-title">
        <span class="title-mark" />
        <AppIcon name="music" :size="18" />
        <h3>Music Player</h3>
      </div>
      <div class="sidebar-track">
        <div class="sidebar-cover">
          <img :src="currentTrack.cover" :alt="currentTrack.title" :class="{ spinning: musicState.playing }" />
          <span v-if="musicState.loading" class="music-loading" />
        </div>
        <div class="sidebar-track-info">
          <div class="sidebar-title-row"><strong>{{ currentTrack.title }}</strong></div>
          <div class="sidebar-artist-row"><span>{{ currentTrack.artist }}</span></div>
          <div class="sidebar-track-meta">
            <div class="sidebar-time-label">
              <span>{{ formatTime(musicState.currentTime) }}</span>
              <span class="divider">/</span>
              <span>{{ formatTime(musicState.duration) }}</span>
            </div>
            <div class="sidebar-volume">
              <button
                type="button"
                :aria-label="musicState.muted ? 'Unmute' : 'Mute'"
                @click="toggleMute"
              >
                <AppIcon :name="musicState.muted || musicState.volume === 0 ? 'music-volume-off' : 'music-volume'" :size="14" />
              </button>
              <div
                class="sidebar-volume-slider"
                role="slider"
                tabindex="0"
                aria-label="Volume"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="Math.round((musicState.muted ? 0 : musicState.volume) * 100)"
                @pointerdown="startSidebarVolume"
                @pointermove="moveSidebarVolume"
                @pointerup="endSidebarVolume"
                @pointercancel="endSidebarVolume"
                @keydown="handleSidebarVolumeKey"
              >
                <span :style="{ width: `${(musicState.muted ? 0 : musicState.volume) * 100}%` }" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        class="sidebar-music-progress"
        role="slider"
        tabindex="0"
        aria-label="Playback progress"
        aria-valuemin="0"
        :aria-valuemax="Math.round(musicState.duration || 0)"
        :aria-valuenow="Math.round(musicState.currentTime)"
        @pointerdown="startSidebarSeek"
        @pointermove="moveSidebarSeek"
        @pointerup="endSidebarSeek"
        @pointercancel="endSidebarSeek"
        @keydown="handleSidebarSeekKey"
      >
        <span
          :style="{
            width: `${musicState.duration > 0 ? (musicState.currentTime / musicState.duration) * 100 : 0}%`,
          }"
        />
      </div>
      <div class="sidebar-music-controls">
        <button
          type="button"
          :class="{ 'active-mode': musicState.shuffled || musicState.repeatMode > 0 }"
          :aria-label="musicModeLabel"
          :title="musicModeLabel"
          @click="toggleMode"
        >
          <AppIcon :name="sidebarModeIcon" :size="17" />
        </button>
        <button type="button" aria-label="Previous track" @click="previousTrack"><AppIcon name="music-previous" :size="17" /></button>
        <button class="primary-control" type="button" :aria-label="musicState.playing ? 'Pause' : 'Play'" @click="togglePlayback">
          <AppIcon :name="musicState.playing ? 'music-pause' : 'music-play'" :size="17" />
        </button>
        <button type="button" aria-label="Next track" @click="nextTrack()"><AppIcon name="music-next" :size="17" /></button>
        <button type="button" aria-label="Playlist" @click="sidebarPlaylistOpen = !sidebarPlaylistOpen"><AppIcon name="music-queue" :size="14" /></button>
      </div>
      <div class="sidebar-playlist-drawer" :class="{ open: sidebarPlaylistOpen }">
        <div class="sidebar-playlist-inner">
          <div class="sidebar-playlist-shell">
            <div class="sidebar-playlist" role="listbox" aria-label="Playlist" aria-multiselectable="false">
              <button
                v-for="(track, index) in musicState.playlist"
                :key="track.id"
                type="button"
                class="sidebar-playlist-item"
                :class="{ active: musicState.currentIndex === index }"
                role="option"
                :aria-selected="musicState.currentIndex === index"
                :aria-label="`Play ${track.title} - ${track.artist}`"
                @click="selectTrack(index)"
              >
                <span class="sidebar-playlist-cover"><img :src="track.cover" :alt="track.title" loading="lazy" /></span>
                <span class="sidebar-playlist-copy">
                  <strong>{{ track.title }}</strong>
                  <small>{{ track.artist }}</small>
                </span>
                <AppIcon
                  v-if="musicState.currentIndex === index && musicState.playing"
                  name="music-playing"
                  :size="18"
                  class="sidebar-now-playing"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
      </section>
    </div>
  </aside>
</template>
