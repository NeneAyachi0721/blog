<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import PostCard from '../components/PostCard.vue'
import { categoryCounts, posts } from '../data/content'
import { appState } from '../state'

const pageSize = 8
const layout = computed(() => appState.postListLayout)

const sortedPosts = computed(() =>
  [...posts].sort((left, right) => {
    if (left.pinned && !right.pinned) return -1
    if (!left.pinned && right.pinned) return 1

    if (left.pinned && right.pinned) {
      if (left.priority !== undefined && right.priority !== undefined) {
        if (left.priority !== right.priority) return left.priority - right.priority
      } else if (left.priority !== undefined) {
        return -1
      } else if (right.priority !== undefined) {
        return 1
      }
    }

    return (
      new Date(`${right.published}T00:00:00`).getTime() -
      new Date(`${left.published}T00:00:00`).getTime()
    )
  }),
)
const visiblePosts = computed(() => sortedPosts.value.slice(0, pageSize))
</script>

<template>
  <div class="home-page">
    <section class="category-bar surface-card">
      <div class="category-bar-inner">
        <RouterLink class="active category-home-link" to="/" aria-label="Home">
          <AppIcon name="home" :size="18" />
        </RouterLink>
        <RouterLink to="/archive/">
          Archive <small>{{ posts.length }}</small>
        </RouterLink>
        <span class="category-divider" aria-hidden="true"></span>
        <div class="category-scroll-area">
          <span class="category-scroll-fade category-scroll-fade--left" aria-hidden="true"></span>
          <div class="category-scroll" aria-label="Post categories">
            <RouterLink
              v-for="(count, category) in categoryCounts"
              :key="category"
              :to="{ path: '/archive/', query: { category } }"
            >
              {{ category }} <small>{{ count }}</small>
            </RouterLink>
          </div>
          <span class="category-scroll-fade category-scroll-fade--right" aria-hidden="true"></span>
        </div>
      </div>
    </section>

    <section class="post-list" :class="`layout-${layout}`">
      <template v-for="(post, index) in visiblePosts" :key="post.slug">
        <PostCard
          :post="post"
          class="post-card-item"
          :style="{ '--post-delay': `${150 + index * 50}ms` }"
        />
        <div class="post-mobile-divider" aria-hidden="true"></div>
      </template>
    </section>

    <nav class="post-pagination" aria-label="Pagination">
      <a href="" class="disabled" aria-label="上一页" aria-disabled="true" @click.prevent>
        <AppIcon name="chevron-left" :size="24" />
      </a>
      <div aria-current="page">1</div>
      <a href="" class="disabled" aria-label="下一页" aria-disabled="true" @click.prevent>
        <AppIcon name="chevron-right" :size="24" />
      </a>
    </nav>
  </div>
</template>
