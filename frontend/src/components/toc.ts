import { computed, reactive } from 'vue'

export interface TocItem {
  id: string
  text: string
  level: number
  depth: number
  badge: string
}

const japaneseBadges = [
  'ア',
  'イ',
  'ウ',
  'エ',
  'オ',
  'カ',
  'キ',
  'ク',
  'ケ',
  'コ',
  'サ',
  'シ',
  'ス',
  'セ',
  'ソ',
  'タ',
  'チ',
  'ツ',
  'テ',
  'ト',
  'ナ',
  'ニ',
  'ヌ',
  'ネ',
  'ノ',
  'ハ',
  'ヒ',
  'フ',
  'ヘ',
  'ホ',
  'マ',
  'ミ',
  'ム',
  'メ',
  'モ',
  'ヤ',
  'ユ',
  'ヨ',
  'ラ',
  'リ',
  'ル',
  'レ',
  'ロ',
  'ワ',
  'ヲ',
  'ン',
]

export const tocState = reactive({
  items: [] as TocItem[],
  activeId: '',
  activeIds: [] as string[],
  mobileActiveId: '',
})

function decodeTocText(value: string) {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_match, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/#+\s*$/, '')
    .trim()
}

export function setTocFromHtml(html: string) {
  const headings = Array.from(
    html.matchAll(/<h([1-6])\b[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h\1>/gi),
    (match) => ({
      id: match[2],
      text: decodeTocText(match[3]),
      level: Number(match[1]),
    }),
  )

  if (!headings.length) {
    tocState.items = []
    tocState.activeId = ''
    tocState.activeIds = []
    tocState.mobileActiveId = ''
    return
  }

  const minLevel = Math.min(...headings.map((heading) => heading.level))
  let topLevelIndex = 0
  tocState.items = headings
    .map((heading) => {
      const depth = heading.level - minLevel
      const badge = depth === 0 ? japaneseBadges[topLevelIndex++] ?? String(topLevelIndex) : ''
      return { ...heading, depth, badge }
    })
    .filter((item) => item.depth < 3)
  tocState.activeId = ''
  tocState.activeIds = []
  tocState.mobileActiveId = ''
}

// Mizuki's desktop and floating TOCs treat the shallowest article heading as
// level zero, while the top mobile TOC uses the configured absolute depth
// (H1-H2) and only badges H1 entries. Keep both views of the same headings so
// each surface follows the original component's semantics.
export const mobileTocItems = computed(() => {
  let h1Index = 0

  const articleItems = tocState.items
    .filter((item) => item.level <= 2)
    .map((item) => {
      if (item.level !== 1) {
        return { ...item, depth: item.level - 1, badge: '' }
      }

      const badgeIndex = h1Index++
      return {
        ...item,
        depth: 0,
        badge: japaneseBadges[badgeIndex] ?? String(badgeIndex + 1),
      }
    })

  // Mizuki keeps its banner overlay heading mounted on every inner page. At
  // mobile widths that overlay is hidden and its text is intentionally blank,
  // but the global MobileTOC query still exposes it as the first H2 entry.
  // Preserve that observable structure without mixing it into desktop TOCs.
  return [
    {
      id: 'page-overlay-title',
      text: '',
      level: 2,
      depth: 1,
      badge: '',
    },
    ...articleItems,
  ]
})

export function refreshToc() {
  const container = document.querySelector('.markdown-content')
  if (!container) {
    tocState.items = []
    tocState.activeId = ''
    tocState.activeIds = []
    updateMobileActiveToc()
    return
  }

  const headings = Array.from(
    container.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]'),
  )
  if (!headings.length) {
    tocState.items = []
    tocState.activeId = ''
    tocState.activeIds = []
    updateMobileActiveToc()
    return
  }

  const minLevel = Math.min(...headings.map((heading) => Number(heading.tagName.slice(1))))
  let topLevelIndex = 0
  tocState.items = headings
    .map((heading) => {
      const level = Number(heading.tagName.slice(1))
      const depth = level - minLevel
      const badge = depth === 0 ? japaneseBadges[topLevelIndex++] ?? String(topLevelIndex) : ''
      return {
        id: heading.id,
        text: (heading.textContent ?? '').replace(/#+\s*$/, '').trim(),
        level,
        depth,
        badge,
      }
    })
    .filter((item) => item.depth < 3)

  updateActiveToc()
}

export function updateActiveToc() {
  const visibleIds: string[] = []
  let closestId = ''
  let closestDistance = Number.POSITIVE_INFINITY
  let floatingActiveId = ''
  const scrollTop = window.scrollY
  const floatingOffset = 150

  for (const item of tocState.items) {
    const heading = document.getElementById(item.id)
    if (!heading) continue
    const absoluteTop = heading.getBoundingClientRect().top + scrollTop
    if (absoluteTop < scrollTop + floatingOffset) floatingActiveId = item.id
    else break
  }

  for (const item of tocState.items) {
    const heading = document.getElementById(item.id)
    if (!heading) continue
    const rect = heading.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) visibleIds.push(item.id)
    const distance = Math.abs(rect.top)
    if (distance < closestDistance) {
      closestDistance = distance
      closestId = item.id
    }
  }
  tocState.activeIds = visibleIds.length ? visibleIds : closestId ? [closestId] : []
  tocState.activeId = floatingActiveId
  updateMobileActiveToc()
}

function updateMobileActiveToc() {
  let activeId = ''
  const scrollTop = window.scrollY
  document.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]').forEach((heading) => {
    if (scrollTop >= heading.offsetTop - 100) activeId = heading.id
  })
  tocState.mobileActiveId = activeId
}

export function scrollToTocItem(id: string) {
  const heading = document.getElementById(id)
  if (!heading) return
  const top = heading.getBoundingClientRect().top + window.scrollY - 80
  window.scrollTo({ top, behavior: 'smooth' })
}

export const scrollToToc = scrollToTocItem
