<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { tagCounts } from '../data/content'
import { scrollToTocItem, tocState } from './toc'
import AppIcon from './AppIcon.vue'

const announcementVisible = ref(
  typeof window === 'undefined' || window.localStorage.getItem('announcementClosed') !== 'true',
)
const bio = '世界は大きい、君は行かなければならない'
const typedBio = ref(bio.slice(0, 1))
const tagsExpanded = ref(false)
const tocList = ref<HTMLElement | null>(null)
const tocIndicatorStyle = ref({ top: '0px', height: '0px', opacity: '0' })
let bioTimer: number | undefined

const tags = computed(() =>
  Object.entries(tagCounts)
    .sort(([left], [right]) => left.localeCompare(right, undefined, { sensitivity: 'base' })),
)
const tagsCollapsible = computed(() => tags.value.length >= 20)

function closeAnnouncement() {
  announcementVisible.value = false
  window.localStorage.setItem('announcementClosed', 'true')
}

async function syncTocIndicator() {
  await nextTick()
  const list = tocList.value
  if (!list) return
  const activeButtons = Array.from(list.querySelectorAll<HTMLElement>('button.active'))
  if (!activeButtons.length) {
    tocIndicatorStyle.value = { top: '0px', height: '0px', opacity: '0' }
    return
  }

  const first = activeButtons[0]
  const last = activeButtons[activeButtons.length - 1]
  tocIndicatorStyle.value = {
    top: `${first.offsetTop}px`,
    height: `${last.offsetTop + last.offsetHeight - first.offsetTop}px`,
    opacity: '1',
  }

  const listRect = list.getBoundingClientRect()
  const firstRect = first.getBoundingClientRect()
  if (firstRect.top < listRect.top || firstRect.bottom > listRect.bottom) {
    list.scrollTo({
      top: first.offsetTop - list.clientHeight / 2 + first.offsetHeight / 2,
      behavior: 'smooth',
    })
  }
}

watch(() => tocState.activeIds.join('|'), syncTocIndicator, { flush: 'post' })

onMounted(() => {
  let index = typedBio.value.length
  bioTimer = window.setInterval(() => {
    typedBio.value = bio.slice(0, ++index)
    if (index >= bio.length) window.clearInterval(bioTimer)
  }, 80)
  window.addEventListener('resize', syncTocIndicator, { passive: true })
  void syncTocIndicator()
})

onBeforeUnmount(() => {
  window.clearInterval(bioTimer)
  window.removeEventListener('resize', syncTocIndicator)
})
</script>

<template>
  <aside class="sidebar left-sidebar" aria-label="Profile, announcements and tags">
    <div class="sidebar-top-stack">
      <section class="widget profile-widget reveal-card">
      <RouterLink class="profile-art" to="/about/" aria-label="About まつざか ゆき">
        <div class="profile-halo" />
        <img src="/assets/images/avatar.webp" alt="まつざか ゆき" />
        <span class="profile-hover-layer" aria-hidden="true">
          <AppIcon name="address-card" :size="41" />
        </span>
      </RouterLink>
      <h2>まつざか ゆき</h2>
      <p class="profile-bio">{{ typedBio }}</p>
      <div class="social-row" aria-label="Social links">
        <a
          href="https://space.bilibili.com/701864046"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="Bilibili"
        >
          <AppIcon name="bilibili" :size="18" />
        </a>
        <a
          href="https://gitee.com/matsuzakayuki"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="Gitee"
        >
          <AppIcon name="git-brand" :size="18" />
        </a>
        <a
          href="https://github.com/matsuzaka-yuki"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="GitHub"
        >
          <AppIcon name="github" :size="18" />
        </a>
        <a
          href="https://codeberg.org"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="Codeberg"
        >
          <AppIcon name="codeberg" :size="18" />
        </a>
        <a
          href="https://discord.gg/MqW6TcQtVM"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="Discord"
        >
          <AppIcon name="discord" :size="18" />
        </a>
      </div>
      </section>

      <section v-if="announcementVisible" class="widget announcement-widget reveal-card">
        <div class="widget-title">
          <span class="title-mark" />
          <AppIcon name="info" :size="18" />
          <h3>Announcement</h3>
        </div>
        <p>ブログへようこそ！これはサンプルの告知です</p>
        <div class="announcement-actions">
          <RouterLink class="text-link" to="/about/">
            Learn More
          </RouterLink>
          <button
            class="widget-dismiss"
            type="button"
            aria-label="Close announcement"
            @click="closeAnnouncement"
          >
            <AppIcon name="x" :size="15" />
          </button>
        </div>
      </section>

      <section class="widget tags-widget reveal-card">
      <div class="widget-title">
        <span class="title-mark" />
        <AppIcon name="tag" :size="18" />
        <h3>Tags</h3>
      </div>
      <div
        class="tag-cloud"
        :class="{ 'tag-cloud-collapsed': tagsCollapsible && !tagsExpanded }"
      >
        <RouterLink
          v-for="[tag] in tags"
          :key="tag"
          :to="{ path: '/archive/', query: { tag } }"
          class="soft-chip"
        >
          {{ tag }}
        </RouterLink>
      </div>
      <div v-if="tagsCollapsible && !tagsExpanded" class="tag-expand-wrap">
        <button type="button" class="tag-expand-button" @click="tagsExpanded = true">
          <AppIcon name="more" :size="24" />
          <span>More</span>
        </button>
      </div>
      </section>
    </div>

    <div class="sidebar-sticky-stack">
      <section
        class="widget sidebar-toc reveal-card"
        :class="{ 'sidebar-toc-empty': !tocState.items.length }"
      >
        <div class="widget-title">
          <span class="title-mark" />
          <AppIcon name="toc" :size="18" />
          <h3>Table of Contents</h3>
        </div>
        <nav
          v-if="tocState.items.length"
          ref="tocList"
          class="sidebar-toc-list"
          aria-label="Table of contents"
        >
          <span
            class="sidebar-toc-active-indicator"
            :style="tocIndicatorStyle"
            aria-hidden="true"
          />
          <button
            v-for="item in tocState.items"
            :key="item.id"
            type="button"
            :class="{ active: tocState.activeIds.includes(item.id) }"
            :style="{ paddingLeft: item.depth === 0 ? '.62rem' : item.depth === 1 ? '1.08rem' : '1.62rem' }"
            :title="item.text"
            :aria-label="item.text"
            @click="scrollToTocItem(item.id)"
          >
            <span v-if="item.depth === 0" class="toc-badge">{{ item.badge }}</span>
            <i v-else :class="{ 'toc-dot-small': item.depth >= 2 }" />
            <span>{{ item.text }}</span>
          </button>
        </nav>
        <div v-else class="sidebar-toc-empty-state">No table of contents</div>
      </section>
    </div>
  </aside>
</template>
