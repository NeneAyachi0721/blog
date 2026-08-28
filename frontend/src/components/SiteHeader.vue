<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { navGroups, postPath, posts } from '../data/content'
import { appState, toggleTheme } from '../state'
import { mobileTocItems, scrollToTocItem, tocState } from './toc'
import AppIcon from './AppIcon.vue'
import SearchModal from './SearchModal.vue'

const route = useRoute()
const header = ref<HTMLElement>()
const scrolled = ref(false)
const navbarHidden = ref(false)
const openDropdown = ref<number | null>(null)
const mobileGroup = ref<number | null>(null)
const mobileTocOpen = ref(false)

const isHome = computed(
  () =>
    route.name === 'home' ||
    route.name === 'home-page' ||
    route.path === '/' ||
    /^\/\d+\/?$/.test(route.path),
)
const mobilePostItems = computed(() =>
  [...posts]
    .sort(
      (left, right) =>
        Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)) ||
        new Date(`${right.published}T00:00:00`).getTime() -
          new Date(`${left.published}T00:00:00`).getTime(),
    )
    .slice(0, 8),
)

function onScroll() {
  scrolled.value = !isHome.value || window.scrollY > 50
  const bannerBottom = window.innerHeight * 0.65 - 88
  navbarHidden.value =
    appState.wallpaperMode === 'banner' && window.scrollY >= bannerBottom
}

function openSettings() {
  appState.searchOpen = false
  appState.mobileMenuOpen = false
  mobileTocOpen.value = false
  appState.settingsOpen = !appState.settingsOpen
}

function toggleMobileMenu() {
  appState.searchOpen = false
  appState.settingsOpen = false
  mobileTocOpen.value = false
  appState.mobileMenuOpen = !appState.mobileMenuOpen
}

function toggleMobileToc() {
  appState.searchOpen = false
  appState.settingsOpen = false
  appState.mobileMenuOpen = false
  mobileTocOpen.value = !mobileTocOpen.value
}

function closeNavigation() {
  openDropdown.value = null
  mobileGroup.value = null
  appState.mobileMenuOpen = false
  mobileTocOpen.value = false
}

function dropdownLinks(index: number) {
  return Array.from(
    document.querySelectorAll<HTMLAnchorElement>(
      `[data-dropdown-index="${index}"] a[href]`,
    ),
  )
}

async function openAndFocus(index: number, position: 'first' | 'last' = 'first') {
  openDropdown.value = index
  await nextTick()
  const links = dropdownLinks(index)
  const target = position === 'first' ? links[0] : links.at(-1)
  if (!target) return

  // The menu begins with `visibility: hidden`; move focus only after its
  // opening transition has made the links focusable.
  const dropdown = target.closest<HTMLElement>('.nav-dropdown')
  if (dropdown && getComputedStyle(target).visibility !== 'visible') {
    await new Promise<void>((resolve) => {
      let fallbackTimer = 0
      const finish = () => {
        dropdown.removeEventListener('transitionend', finish)
        window.clearTimeout(fallbackTimer)
        resolve()
      }
      dropdown.addEventListener('transitionend', finish, { once: true })
      fallbackTimer = window.setTimeout(finish, 220)
    })
  }
  target.focus({ preventScroll: true })
}

function handleTriggerKeydown(event: KeyboardEvent, index: number) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (openDropdown.value === index) {
      openDropdown.value = null
    } else {
      void openAndFocus(index)
    }
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    void openAndFocus(index)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void openAndFocus(index, 'last')
  } else if (event.key === 'Escape') {
    openDropdown.value = null
  }
}

function handleDropdownKeydown(event: KeyboardEvent, index: number) {
  const links = dropdownLinks(index)
  const current = links.indexOf(document.activeElement as HTMLAnchorElement)
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const direction = event.key === 'ArrowDown' ? 1 : -1
    links[(current + direction + links.length) % links.length]?.focus()
  } else if (event.key === 'Home') {
    event.preventDefault()
    links[0]?.focus()
  } else if (event.key === 'End') {
    event.preventDefault()
    links.at(-1)?.focus()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    openDropdown.value = null
    header.value?.querySelector<HTMLButtonElement>(
      `[data-trigger-index="${index}"]`,
    )?.focus()
  }
}

function handleDocumentPointer(event: PointerEvent) {
  if (openDropdown.value !== null) {
    const activeGroup = header.value?.querySelectorAll<HTMLElement>('.nav-group')[
      openDropdown.value
    ]
    if (!activeGroup?.contains(event.target as Node)) openDropdown.value = null
  }

  if (!header.value?.contains(event.target as Node)) {
    appState.mobileMenuOpen = false
    mobileTocOpen.value = false
  }
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !mobileTocOpen.value) return
  event.preventDefault()
  mobileTocOpen.value = false
  void nextTick(() => document.getElementById('mobile-toc-switch')?.focus())
}

function selectToc(id: string) {
  scrollToTocItem(id)
  mobileTocOpen.value = false
}

function mobileTocPadding(depth: number, active: boolean) {
  const level = Math.min(6, depth + 1)
  const normal = [12, 12, 28, 36, 44, 52, 52]
  const selected = [9, 9, 25, 33, 41, 49, 49]
  return `${(active ? selected : normal)[level]}px`
}

watch(
  () => route.fullPath,
  () => {
    closeNavigation()
    appState.settingsOpen = false
    onScroll()
  },
)

watch(
  () => appState.wallpaperMode,
  () => void nextTick(onScroll),
)

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  document.addEventListener('pointerdown', handleDocumentPointer)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  document.removeEventListener('pointerdown', handleDocumentPointer)
  document.removeEventListener('keydown', handleDocumentKeydown)
})
</script>

<template>
  <header
    ref="header"
    class="site-header"
    :class="{ scrolled, 'navbar-hidden': navbarHidden }"
  >
    <div class="header-shell">
      <RouterLink class="brand" to="/" aria-label="MizukiUI">
        <img src="/assets/home/home.webp" alt="" />
        <span>MizukiUI</span>
      </RouterLink>

      <nav class="desktop-nav" aria-label="Main navigation">
        <div
          v-for="(group, index) in navGroups"
          :key="group.label"
          class="nav-group"
          :class="{ open: openDropdown === index }"
          @mouseenter="group.children && (openDropdown = index)"
          @mouseleave="group.children && (openDropdown = null)"
        >
          <RouterLink v-if="group.to" class="nav-link" :to="group.to">
            <AppIcon :name="group.icon" :size="15" />
            <span>{{ group.label }}</span>
          </RouterLink>
          <button
            v-else
            class="nav-link nav-trigger"
            type="button"
            aria-haspopup="menu"
            :aria-controls="`nav-dropdown-${index}`"
            :aria-expanded="openDropdown === index"
            :data-trigger-index="index"
            @click="openDropdown = openDropdown === index ? null : index"
            @keydown="handleTriggerKeydown($event, index)"
          >
            <AppIcon :name="group.icon" :size="15" />
            <span>{{ group.label }}</span>
            <AppIcon name="chevron-down" :size="13" />
          </button>
          <div
            v-if="group.children"
            :id="`nav-dropdown-${index}`"
            class="nav-dropdown"
            :data-dropdown-index="index"
            @keydown="handleDropdownKeydown($event, index)"
          >
            <div class="dropdown-surface" role="menu">
              <template v-for="item in group.children" :key="item.label">
                <RouterLink
                  v-if="item.to"
                  class="dropdown-link"
                  :to="item.to"
                  role="menuitem"
                  @click="openDropdown = null"
                >
                  <AppIcon :name="item.icon" :size="17" />
                  <span>{{ item.label }}</span>
                </RouterLink>
                <a
                  v-else
                  class="dropdown-link"
                  :href="item.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  @click="openDropdown = null"
                >
                  <AppIcon :name="item.icon" :size="17" />
                  <span>{{ item.label }}</span>
                  <AppIcon name="external" :size="13" />
                </a>
              </template>
            </div>
          </div>
        </div>
      </nav>

      <div class="header-actions">
        <SearchModal />
        <button
          id="mobile-toc-switch"
          class="icon-button mobile-only mobile-toc-switch"
          type="button"
          aria-label="Table of Contents"
          aria-controls="mobile-toc-panel"
          :aria-expanded="mobileTocOpen"
          @click="toggleMobileToc"
        >
          <AppIcon name="toc" :size="22" />
        </button>
        <button
          id="display-settings-switch"
          class="icon-button"
          type="button"
          aria-label="Display Settings"
          aria-controls="display-setting"
          :class="{ active: appState.settingsOpen }"
          :aria-expanded="appState.settingsOpen"
          @click="openSettings"
        >
          <AppIcon name="palette" :size="21" />
        </button>
        <button
          class="icon-button theme-switch-btn"
          type="button"
          aria-label="Light/Dark Mode"
          @click="toggleTheme"
        >
          <span
            class="theme-switch-icon"
            :class="{ 'is-hidden': appState.theme !== 'light' }"
            aria-hidden="true"
          >
            <AppIcon name="sun" />
          </span>
          <span
            class="theme-switch-icon"
            :class="{ 'is-hidden': appState.theme !== 'dark' }"
            aria-hidden="true"
          >
            <AppIcon name="moon" />
          </span>
        </button>
        <button
          id="nav-menu-switch"
          class="icon-button mobile-only mobile-menu-switch"
          type="button"
          aria-label="Menu"
          aria-controls="nav-menu-panel"
          :aria-expanded="appState.mobileMenuOpen"
          @click="toggleMobileMenu"
        >
          <AppIcon name="unfold-more" :size="22" />
        </button>
      </div>
    </div>

    <Transition name="panel">
      <div v-if="mobileTocOpen" id="mobile-toc-panel" class="mobile-toc-panel">
        <header>
          <h3>{{ isHome ? 'Post List' : 'Table of Contents' }}</h3>
          <button type="button" aria-label="Close TOC" @click="mobileTocOpen = false">
            <AppIcon name="x" :size="16" />
          </button>
        </header>
        <div v-if="isHome" class="mobile-post-content">
          <RouterLink
            v-for="post in mobilePostItems"
            :key="post.slug"
            :to="postPath(post)"
            class="mobile-post-item"
            @click="mobileTocOpen = false"
          >
            <strong><AppIcon v-if="post.pinned" name="pin" :size="15" />{{ post.title }}</strong>
          </RouterLink>
        </div>
        <p v-else-if="!mobileTocItems.length" class="mobile-toc-empty">No table of contents</p>
        <div v-else class="mobile-toc-content">
          <button
            v-for="item in mobileTocItems"
            :key="item.id"
            type="button"
            :class="[
              `level-${Math.min(6, item.depth + 1)}`,
              {
                active: tocState.mobileActiveId === item.id,
                'is-overlay-placeholder': item.id === 'page-overlay-title',
              },
            ]"
            :style="{
              paddingLeft: mobileTocPadding(item.depth, tocState.mobileActiveId === item.id),
            }"
            @click="selectToc(item.id)"
          >
            <span v-if="item.depth === 0" class="toc-badge">{{ item.badge }}</span>
            <i v-else :class="item.depth === 1 ? 'dot-square' : 'dot-small'" />
            <span>{{ item.text }}</span>
          </button>
        </div>
      </div>
    </Transition>

    <Transition name="panel">
      <nav
        v-if="appState.mobileMenuOpen"
        id="nav-menu-panel"
        class="mobile-menu-panel"
        aria-label="Mobile navigation"
      >
        <div v-for="(group, index) in navGroups" :key="group.label" class="mobile-menu-group">
          <RouterLink
            v-if="group.to"
            class="mobile-menu-link"
            :to="group.to"
            @click="closeNavigation"
          >
            <AppIcon :name="group.icon" :size="19" />
            <span>{{ group.label }}</span>
            <AppIcon name="chevron-right" :size="16" />
          </RouterLink>
          <template v-else>
            <button
              class="mobile-menu-heading"
              type="button"
              :aria-controls="`mobile-submenu-${index}`"
              :aria-expanded="mobileGroup === index"
              @click="mobileGroup = mobileGroup === index ? null : index"
            >
              <AppIcon :name="group.icon" :size="19" />
              <span>{{ group.label }}</span>
              <AppIcon
                :name="mobileGroup === index ? 'chevron-up' : 'chevron-down'"
                :size="16"
              />
            </button>
            <div
              :id="`mobile-submenu-${index}`"
              class="mobile-submenu"
              :class="{ open: mobileGroup === index }"
              :aria-hidden="mobileGroup !== index"
              :inert="mobileGroup !== index"
            >
              <template v-for="item in group.children" :key="item.label">
                <RouterLink
                  v-if="item.to"
                  class="mobile-menu-link child"
                  :to="item.to"
                  @click="closeNavigation"
                >
                  <AppIcon :name="item.icon" :size="17" />
                  <span>{{ item.label }}</span>
                </RouterLink>
                <a
                  v-else
                  class="mobile-menu-link child"
                  :href="item.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click="closeNavigation"
                >
                  <AppIcon :name="item.icon" :size="17" />
                  <span>{{ item.label }}</span>
                  <AppIcon name="external" :size="14" />
                </a>
              </template>
            </div>
          </template>
        </div>
      </nav>
    </Transition>
  </header>
</template>
