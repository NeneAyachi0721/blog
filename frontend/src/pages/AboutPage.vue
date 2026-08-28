<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { aboutContent } from '../data/content'

const contentElement = ref<HTMLElement | null>(null)

async function enhanceGithubCards() {
  const cards = Array.from(
    contentElement.value?.querySelectorAll<HTMLAnchorElement>(
      '.card-github[data-repository]:not([data-loaded])',
    ) ?? [],
  )

  await Promise.all(
    cards.map(async (card) => {
      const repository = card.dataset.repository
      if (!repository) return
      card.dataset.loaded = 'pending'

      try {
        const response = await fetch(`https://api.github.com/repos/${repository}`, {
          referrerPolicy: 'no-referrer',
        })
        if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
        const data = (await response.json()) as {
          description?: string | null
          language?: string | null
          forks?: number
          stargazers_count?: number
          license?: { spdx_id?: string | null } | null
          owner?: { avatar_url?: string | null }
        }
        const compact = new Intl.NumberFormat('en-US', {
          notation: 'compact',
          maximumFractionDigits: 1,
        })
        const description = card.querySelector<HTMLElement>('.gc-description')
        const language = card.querySelector<HTMLElement>('.gc-language')
        const forks = card.querySelector<HTMLElement>('.gc-forks')
        const stars = card.querySelector<HTMLElement>('.gc-stars')
        const license = card.querySelector<HTMLElement>('.gc-license')
        const avatar = card.querySelector<HTMLElement>('.gc-avatar')
        if (description) {
          description.textContent =
            data.description?.replace(/:[a-zA-Z0-9_]+:/g, '') || 'Description not set'
        }
        if (language) language.textContent = data.language || 'Unknown'
        if (forks) forks.textContent = compact.format(data.forks ?? 0)
        if (stars) stars.textContent = compact.format(data.stargazers_count ?? 0)
        if (license) license.textContent = data.license?.spdx_id || 'no-license'
        if (avatar && data.owner?.avatar_url) {
          avatar.style.backgroundImage = `url("${data.owner.avatar_url}")`
          avatar.style.backgroundColor = 'transparent'
        }
        card.classList.remove('fetch-waiting')
        card.dataset.loaded = 'true'
      } catch {
        card.classList.add('fetch-error')
        card.dataset.loaded = 'failed'
      }
    }),
  )
}

onMounted(() => void enhanceGithubCards())
</script>

<template>
  <section class="feature-page about-page">
    <div class="feature-page__surface about-page__surface surface-card">
      <PageHeader title="About" />
      <span class="sr-only" data-pagefind-meta="title">About</span>
      <article
        ref="contentElement"
        class="markdown-content"
        data-pagefind-body
        v-html="aboutContent"
      ></article>
    </div>
  </section>
</template>
