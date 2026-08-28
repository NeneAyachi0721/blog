<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { postPath, posts, type Post } from '../data/content'
import NotFoundPage from './NotFoundPage.vue'

interface TocHeading {
  id: string
  text: string
  level: number
  number?: number
}

interface MermaidApi {
  initialize: (options: Record<string, unknown>) => void
  render: (
    id: string,
    source: string,
  ) => Promise<{ svg: string; bindFunctions?: (element: Element) => void }>
}

const route = useRoute()
const password = ref('')
const passwordError = ref('')
const unlocking = ref(false)
const unlocked = ref(false)
const decryptedContent = ref('')
const activeHeading = ref('')
const postContentElement = ref<HTMLElement | null>(null)
const shareDialogElement = ref<HTMLElement | null>(null)
const shareOpen = ref(false)
const sharePoster = ref('')
const shareGenerating = ref(false)
const shareCopied = ref(false)
const modifiedTick = ref(Date.now())
let shareReturnFocus: HTMLElement | null = null
let shareBodyOverflow = ''
let mermaidLoader: Promise<MermaidApi> | null = null
let mermaidCounter = 0
let mermaidFullscreenOverlay: HTMLElement | null = null
let mermaidFullscreenReturnFocus: HTMLElement | null = null
let mermaidFullscreenBodyOverflow = ''
let mermaidFullscreenKeydown: ((event: KeyboardEvent) => void) | null = null
let shareCopyTimer = 0
let modifiedTimer = 0

function routeSlug() {
  const value = route.params.slug
  const slug = Array.isArray(value) ? value.join('/') : String(value ?? '')
  return slug.replace(/^\/+|\/+$/g, '')
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(`${value}T00:00:00`))
}

function postTime(post: Post) {
  return new Date(`${post.published}T00:00:00`).getTime()
}

function decodeBase64(value: string) {
  const binary = window.atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

async function decryptPostContent(payload: string, submittedPassword: string) {
  const packed = decodeBase64(payload)
  if (packed.byteLength < 45) throw new Error('Invalid encrypted payload')

  const salt = packed.slice(0, 16)
  const iv = packed.slice(16, 28)
  const authenticationTag = packed.slice(28, 44)
  const ciphertext = packed.slice(44)
  const ciphertextWithTag = new Uint8Array(ciphertext.byteLength + authenticationTag.byteLength)
  ciphertextWithTag.set(ciphertext)
  ciphertextWithTag.set(authenticationTag, ciphertext.byteLength)
  const passwordMaterial = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(submittedPassword),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const encryptionKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: 100_000,
    },
    passwordMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  const plaintext = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    encryptionKey,
    ciphertextWithTag,
  )
  const decoded = new TextDecoder().decode(plaintext)
  const verificationPrefix = 'MIZUKI-VERIFY:'
  if (!decoded.startsWith(verificationPrefix)) throw new Error('Invalid encrypted payload')
  return decoded.slice(verificationPrefix.length)
}

const post = computed(() => {
  const canonicalSlug = route.meta.canonicalSlug
  const requestedSlug =
    typeof canonicalSlug === 'string' && canonicalSlug ? canonicalSlug : routeSlug()
  return posts.find(
    (entry) => entry.slug === requestedSlug || entry.alias === requestedSlug,
  )
})
const readingOrder = computed(() =>
  [...posts].sort(
    (left, right) =>
      Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)) ||
      postTime(right) - postTime(left),
  ),
)
const postIndex = computed(() =>
  readingOrder.value.findIndex((entry) => entry.slug === post.value?.slug),
)
const olderPost = computed(() => readingOrder.value[postIndex.value + 1])
const newerPost = computed(() =>
  postIndex.value > 0 ? readingOrder.value[postIndex.value - 1] : undefined,
)
const renderedContent = computed(() =>
  post.value?.encrypted ? decryptedContent.value : post.value?.content ?? '',
)
const canRead = computed(() =>
  Boolean(post.value && (!post.value.encrypted || (unlocked.value && renderedContent.value))),
)
const articleUrl = computed(() => {
  if (post.value?.sourceLink) return post.value.sourceLink
  return typeof window === 'undefined'
    ? `https://mizuki.mysqil.com${post.value ? postPath(post.value) : '/'}`
    : window.location.href
})

const headings = computed<TocHeading[]>(() => {
  if (!post.value || !canRead.value || typeof window === 'undefined') return []

  const documentFragment = new DOMParser().parseFromString(renderedContent.value, 'text/html')
  const allHeadings = Array.from(
    documentFragment.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]'),
  )
  const minimumLevel = Math.min(
    ...allHeadings.map((heading) => Number(heading.tagName.slice(1))),
  )
  let sectionNumber = 0
  return allHeadings
    .filter((heading) => Number(heading.tagName.slice(1)) < minimumLevel + 2)
    .map((heading) => {
      const level = Number(heading.tagName.slice(1))
      if (level === minimumLevel) sectionNumber += 1
      return {
        id: heading.id,
        text: heading.textContent?.replace(/#+\s*$/, '').trim() || heading.id,
        level,
        number: level === minimumLevel ? sectionNumber : undefined,
      }
    })
})

function tokenize(value: string) {
  const tokens = new Set<string>()
  const segmenter = new Intl.Segmenter('zh', { granularity: 'word' })
  for (const { segment, isWordLike } of segmenter.segment(value)) {
    if (isWordLike) tokens.add(segment.toLocaleLowerCase())
  }
  return tokens
}

function jaccard(left: Set<string>, right: Set<string>) {
  if (!left.size && !right.size) return 0
  let intersection = 0
  left.forEach((token) => {
    if (right.has(token)) intersection += 1
  })
  const union = left.size + right.size - intersection
  return union ? intersection / union : 0
}

const relatedPosts = computed(() => {
  if (!post.value) return []

  const current = post.value
  const candidates = posts.filter(
    (candidate) => candidate.slug !== current.slug && !candidate.encrypted,
  )
  const tagFrequency = new Map<string, number>()
  posts.forEach((entry) => {
    entry.tags.forEach((tag) => tagFrequency.set(tag, (tagFrequency.get(tag) ?? 0) + 1))
  })
  const tagIdf = new Map(
    [...tagFrequency].map(([tag, frequency]) => [
      tag,
      Math.log(posts.length / (1 + frequency)),
    ]),
  )
  const currentTitle = tokenize(current.title)
  const currentDescription = tokenize(current.description)
  const currentTagWeight = current.tags.reduce((sum, tag) => sum + (tagIdf.get(tag) ?? 0), 0)
  const now = Date.now()

  const scored = candidates.map((candidate) => {
    const candidateTags = new Set(candidate.tags)
    const commonTagWeight = current.tags.reduce(
      (sum, tag) => sum + (candidateTags.has(tag) ? (tagIdf.get(tag) ?? 0) : 0),
      0,
    )
    const tagScore = currentTagWeight ? commonTagWeight / currentTagWeight : 0
    const titleScore = jaccard(currentTitle, tokenize(candidate.title))
    const descriptionScore = jaccard(
      currentDescription,
      tokenize(candidate.description),
    )
    const categoryScore = current.category === candidate.category ? 1 : 0
    const ageInDays = (now - postTime(candidate)) / 86_400_000
    const freshnessScore = Math.exp((-Math.LN2 * ageInDays) / 180)
    const totalScore =
      (tagScore + titleScore * 0.6 + descriptionScore * 0.4 +
        categoryScore * 0.3 + freshnessScore * 0.2) /
      2.5
    return { candidate, tagScore, totalScore }
  })

  scored.sort((left, right) => right.totalScore - left.totalScore)
  return [
    ...scored.filter(({ tagScore }) => tagScore > 0),
    ...scored.filter(({ tagScore }) => tagScore === 0),
  ]
    .slice(0, 5)
    .map(({ candidate }) => candidate)
})

const randomPosts = computed(() => {
  if (!post.value) return []
  const currentSlug = post.value.slug
  const candidates = posts.filter(
    (candidate) => candidate.slug !== currentSlug && !candidate.encrypted,
  )
  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[candidates[index], candidates[randomIndex]] = [
      candidates[randomIndex],
      candidates[index],
    ]
  }
  return candidates.slice(0, 5)
})

const lastModifiedText = computed(() => {
  const date = post.value?.updated || post.value?.published
  if (!date) return ''
  let seconds = Math.max(
    0,
    Math.floor((modifiedTick.value - new Date(`${date}T00:00:00`).getTime()) / 1000),
  )
  const days = Math.floor(seconds / 86400)
  seconds %= 86400
  const years = Math.floor(days / 365)
  const months = Math.floor((days % 365) / 30)
  const remainingDays = days % 30
  const hours = Math.floor(seconds / 3600)
  seconds %= 3600
  const minutes = Math.floor(seconds / 60)
  const parts = [
    years ? `${years} y` : '',
    months ? `${months} m` : '',
    remainingDays ? `${remainingDays} d` : '',
    `${hours} h`,
    `${String(minutes).padStart(2, '0')} min`,
    `${String(seconds % 60).padStart(2, '0')} s`,
  ].filter(Boolean)
  return `Time since last edit: ${parts.join(' ')}`
})

function sessionKey() {
  const pathname = typeof window === 'undefined' ? route.path : window.location.pathname
  return `page-password-${pathname}`
}

function enhanceArticleMedia() {
  enhanceExpressiveCodeBlocks()
  void enhanceGithubCards()
  void renderMermaidDiagrams()
}

function enhanceExpressiveCodeBlocks() {
  const codeBlocks = Array.from(
    postContentElement.value?.querySelectorAll<HTMLElement>('.expressive-code') ?? [],
  )

  codeBlocks.forEach((codeBlock) => {
    const frame = codeBlock.querySelector<HTMLElement>('.frame')
    if (!frame || frame.classList.contains('has-title')) return

    codeBlock.classList.add('collapsible')
    if (!codeBlock.classList.contains('collapsed') && !codeBlock.classList.contains('expanded')) {
      codeBlock.classList.add('expanded')
    }

    if (frame.querySelector('.code-collapse, .collapse-toggle-btn')) return

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'collapse-toggle-btn'
    button.setAttribute('aria-label', '折叠/展开代码块')
    button.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="none">
          <path d="M24 0v24H0V0zM12.593 23.258l-.011.002l-.071.035l-.02.004l-.014-.004l-.071-.035q-.016-.005-.024.005l-.004.01l-.017.428l.005.02l.01.013l.104.074l.015.004l.012-.004l.104-.074l.012-.016l.004-.017l-.017-.427q-.004-.016-.017-.018m.265-.113l-.013.002l-.185.093l-.01.01l-.003.011l.018.43l.005.012l.008.007l.201.093q.019.005.029-.008l.004-.014l-.034-.614q-.005-.019-.02-.022m-.715.002a.02.02 0 0 0-.027.006l-.006.014l-.034.614q.001.018.017.024l.015-.002l.201-.093l.01-.008l.004-.011l.017-.43l-.003-.012l-.01-.01z"></path>
          <path fill="currentColor" d="m12 16.172l-4.95-4.95a1 1 0 1 0-1.414 1.414l5.657 5.657a1 1 0 0 0 1.414 0l5.657-5.657a1 1 0 0 0-1.414-1.414z"></path>
        </g>
      </svg>
    `
    frame.appendChild(button)
  })
}

async function enhanceGithubCards() {
  const cards = Array.from(
    postContentElement.value?.querySelectorAll<HTMLAnchorElement>(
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

function loadMermaid() {
  if (!mermaidLoader) {
    const globalWindow = window as typeof window & { mermaid?: MermaidApi }
    const loadScript = (source: string) =>
      new Promise<MermaidApi>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = source
        script.async = true
        script.addEventListener('load', () => {
          if (globalWindow.mermaid) resolve(globalWindow.mermaid)
          else reject(new Error('Mermaid did not expose its browser API'))
        })
        script.addEventListener('error', () => {
          script.remove()
          reject(new Error(`Unable to load Mermaid from ${source}`))
        })
        document.head.appendChild(script)
      })

    mermaidLoader = loadScript(
      'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js',
    ).catch(() =>
      loadScript('https://unpkg.com/mermaid@11/dist/mermaid.min.js'),
    )
  }
  return mermaidLoader
}

function configureMermaid(mermaid: MermaidApi) {
  const isDark = document.documentElement.classList.contains('dark')
  mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? 'dark' : 'default',
    themeVariables: {
      fontFamily: 'inherit',
      fontSize: '16px',
      primaryColor: isDark ? '#ffffff' : '#000000',
      primaryTextColor: isDark ? '#ffffff' : '#000000',
      primaryBorderColor: isDark ? '#ffffff' : '#000000',
      lineColor: isDark ? '#ffffff' : '#000000',
      secondaryColor: isDark ? '#333333' : '#f0f0f0',
      tertiaryColor: isDark ? '#555555' : '#e0e0e0',
    },
    securityLevel: 'loose',
    errorLevel: 'warn',
    logLevel: 'error',
  })
}

function createMermaidTarget(block: HTMLElement, source: string) {
  const container = document.createElement('div')
  container.className = 'mermaid-diagram-container'

  const wrapper = document.createElement('div')
  wrapper.className = 'mermaid-wrapper'

  const diagram = document.createElement('div')
  diagram.className = 'mermaid mermaid-rendered'
  diagram.dataset.mermaidCode = source
  diagram.dataset.mermaidType = source.split(/\s+/, 1)[0] ?? ''
  diagram.setAttribute('aria-live', 'polite')

  const loading = document.createElement('div')
  loading.className = 'mermaid-loading'
  loading.textContent = 'Rendering diagram...'
  diagram.appendChild(loading)
  wrapper.appendChild(diagram)
  container.appendChild(wrapper)
  block.replaceWith(container)

  return diagram
}

function attachMermaidPanZoom(element: HTMLElement, svg: SVGElement) {
  const wrapper = document.createElement('div')
  wrapper.className = 'mermaid-zoom-wrapper'
  wrapper.appendChild(svg)
  element.appendChild(wrapper)

  let scale = 1
  let translateX = 0
  let translateY = 0
  let panning = false
  let startX = 0
  let startY = 0
  let startTranslateX = 0
  let startTranslateY = 0

  const applyTransform = () => {
    wrapper.style.transform =
      `translate(${translateX}px, ${translateY}px) scale(${scale})`
  }
  const resetTransform = () => {
    scale = 1
    translateX = 0
    translateY = 0
    applyTransform()
  }

  wrapper.style.touchAction = 'none'
  wrapper.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    panning = true
    wrapper.setPointerCapture(event.pointerId)
    startX = event.clientX
    startY = event.clientY
    startTranslateX = translateX
    startTranslateY = translateY
  })
  wrapper.addEventListener('pointermove', (event) => {
    if (!panning) return
    translateX = startTranslateX + (event.clientX - startX) / scale
    translateY = startTranslateY + (event.clientY - startY) / scale
    applyTransform()
  })
  const stopPanning = (event?: PointerEvent) => {
    panning = false
    if (event && wrapper.hasPointerCapture(event.pointerId)) {
      wrapper.releasePointerCapture(event.pointerId)
    }
  }
  wrapper.addEventListener('pointerup', stopPanning)
  wrapper.addEventListener('pointercancel', () => stopPanning())
  wrapper.addEventListener('dblclick', resetTransform)

  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      const previousScale = scale
      const zoomFactor = event.deltaY < 0 ? 1.12 : 1 / 1.12
      scale = Math.min(6, Math.max(0.2, +(scale * zoomFactor).toFixed(3)))

      const bounds = wrapper.getBoundingClientRect()
      const cursorX = event.clientX - bounds.left
      const cursorY = event.clientY - bounds.top
      const worldX = cursorX / previousScale - translateX
      const worldY = cursorY / previousScale - translateY
      translateX = cursorX / scale - worldX
      translateY = cursorY / scale - worldY
      applyTransform()
    },
    { passive: false },
  )

  const controls = document.createElement('div')
  controls.className = 'mermaid-zoom-controls'
  const actions = [
    { action: 'zoom-in', label: '+', title: 'Zoom in' },
    { action: 'zoom-out', label: '−', title: 'Zoom out' },
    { action: 'reset', label: '⤾', title: 'Reset' },
  ] as const
  actions.forEach(({ action, label, title }) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'btn-regular rounded-lg h-10 w-10 active:scale-90'
    button.dataset.action = action
    button.title = title
    button.textContent = label
    button.addEventListener('click', () => {
      if (action === 'zoom-in') {
        scale = Math.min(6, +(scale * 1.2).toFixed(3))
        applyTransform()
      } else if (action === 'zoom-out') {
        scale = Math.max(0.2, +(scale / 1.2).toFixed(3))
        applyTransform()
      } else {
        resetTransform()
      }
    })
    controls.appendChild(button)
  })
  element.appendChild(controls)
}

function closeMermaidFullscreen(restoreFocus = true) {
  if (!mermaidFullscreenOverlay) return
  mermaidFullscreenOverlay?.remove()
  mermaidFullscreenOverlay = null
  document.body.classList.remove('mermaid-fullscreen-open')
  document.body.style.overflow = mermaidFullscreenBodyOverflow
  if (mermaidFullscreenKeydown) {
    window.removeEventListener('keydown', mermaidFullscreenKeydown)
    mermaidFullscreenKeydown = null
  }
  if (restoreFocus) mermaidFullscreenReturnFocus?.focus()
  mermaidFullscreenReturnFocus = null
}

function openMermaidFullscreen(svg: SVGElement, trigger: HTMLElement) {
  closeMermaidFullscreen(false)
  mermaidFullscreenReturnFocus = trigger
  mermaidFullscreenBodyOverflow = document.body.style.overflow

  const overlay = document.createElement('div')
  overlay.className = 'mermaid-fullscreen-overlay'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-label', 'Mermaid diagram fullscreen view')

  const stage = document.createElement('div')
  stage.className = 'mermaid-fullscreen-stage'
  const clonedSvg = svg.cloneNode(true) as SVGElement
  stage.appendChild(clonedSvg)
  attachMermaidPanZoom(stage, clonedSvg)

  const closeButton = document.createElement('button')
  closeButton.type = 'button'
  closeButton.className = 'mermaid-fullscreen-close'
  closeButton.title = '关闭全屏'
  closeButton.setAttribute('aria-label', '关闭全屏')
  closeButton.textContent = '✕'
  closeButton.addEventListener('click', () => closeMermaidFullscreen())

  overlay.append(stage, closeButton)
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeMermaidFullscreen()
  })

  mermaidFullscreenKeydown = (event) => {
    if (event.key === 'Escape') closeMermaidFullscreen()
  }
  window.addEventListener('keydown', mermaidFullscreenKeydown)
  document.body.appendChild(overlay)
  document.body.classList.add('mermaid-fullscreen-open')
  document.body.style.overflow = 'hidden'
  mermaidFullscreenOverlay = overlay
  closeButton.focus()
}

function attachMermaidFullscreenButton(
  diagram: HTMLElement,
  svg: SVGElement,
) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className =
    'mermaid-fullscreen-btn btn-regular rounded-lg h-9 w-9'
  button.title = '全屏查看'
  button.setAttribute('aria-label', '全屏查看 Mermaid 图表')
  button.textContent = '⛶'
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    openMermaidFullscreen(svg, button)
  })
  diagram.appendChild(button)
}

function showMermaidError(diagram: HTMLElement) {
  const error = document.createElement('div')
  error.className = 'mermaid-error'

  const message = document.createElement('p')
  message.textContent = 'Failed to render diagram after 3 attempts.'

  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = 'Retry Page'
  retry.addEventListener('click', () => window.location.reload())

  error.append(message, retry)
  diagram.replaceChildren(error)
  diagram.setAttribute('data-mermaid-rendered', 'failed')
}

async function renderMermaidTarget(
  mermaid: MermaidApi,
  diagram: HTMLElement,
  source: string,
) {
  const maxAttempts = 3

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (!diagram.isConnected) return

    try {
      const result = await mermaid.render(`mizuki-mermaid-${++mermaidCounter}`, source)
      if (!diagram.isConnected) return

      const parsed = new DOMParser().parseFromString(result.svg, 'image/svg+xml')
      const svg = parsed.documentElement as unknown as SVGElement
      if (svg.tagName.toLocaleLowerCase() !== 'svg') {
        throw new Error('Mermaid did not return an SVG')
      }

      diagram.replaceChildren(svg)
      svg.setAttribute('width', '100%')
      svg.removeAttribute('height')
      svg.style.minHeight = '300px'
      svg.style.maxWidth = '100%'
      svg.style.height = 'auto'
      svg.style.filter = document.documentElement.classList.contains('dark')
        ? 'brightness(0.9) contrast(1.1)'
        : 'none'

      attachMermaidPanZoom(diagram, svg)
      attachMermaidFullscreenButton(diagram, svg)
      diagram.setAttribute('data-mermaid-rendered', 'done')
      diagram.removeAttribute('aria-live')
      diagram.setAttribute('role', 'group')
      diagram.setAttribute('aria-label', 'Mermaid diagram')
      result.bindFunctions?.(diagram)
      return
    } catch {
      if (attempt === maxAttempts) {
        showMermaidError(diagram)
        return
      }
      await new Promise((resolve) => window.setTimeout(resolve, 500 * attempt))
    }
  }
}

async function renderMermaidDiagrams() {
  const targets: Array<{ diagram: HTMLElement; source: string }> = Array.from(
    postContentElement.value?.querySelectorAll<HTMLElement>(
      '.mermaid[data-mermaid-code]:not([data-mermaid-rendered])',
    ) ?? [],
  ).flatMap((diagram) => {
    const source = diagram.dataset.mermaidCode?.trim()
    if (!source) return []
    diagram.dataset.mermaidRendered = 'pending'
    diagram.setAttribute('aria-live', 'polite')
    return [{ diagram, source }]
  })

  const blocks = Array.from(
    postContentElement.value?.querySelectorAll<HTMLElement>(
      '.expressive-code:has(code.language-mermaid), .article-code:has(code.language-mermaid)',
    ) ?? [],
  )
  for (const block of blocks) {
    const source = block.querySelector('code')?.textContent?.trim()
    if (!source) continue
    const diagram = createMermaidTarget(block, source)
    diagram.dataset.mermaidRendered = 'pending'
    targets.push({ diagram, source })
  }
  if (!targets.length) return

  try {
    const mermaid = await loadMermaid()
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      themeVariables: {
        fontFamily: 'inherit',
        fontSize: '16px',
      },
      securityLevel: 'loose',
      errorLevel: 'warn',
      logLevel: 'error',
    })
    await new Promise((resolve) => window.setTimeout(resolve, 100))
    configureMermaid(mermaid)
    for (let index = 0; index < targets.length; index += 3) {
      await Promise.all(
        targets
          .slice(index, index + 3)
          .map((target) =>
            renderMermaidTarget(mermaid, target.diagram, target.source),
          ),
      )
    }
  } catch {
    targets.forEach(({ diagram }) => {
      if (diagram.isConnected) showMermaidError(diagram)
    })
  }
}

function loadPosterImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = source
  })
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const sourceRatio = image.naturalWidth / image.naturalHeight
  const targetRatio = width / height
  let sourceX = 0
  let sourceY = 0
  let sourceWidth = image.naturalWidth
  let sourceHeight = image.naturalHeight
  if (sourceRatio > targetRatio) {
    sourceWidth = sourceHeight * targetRatio
    sourceX = (image.naturalWidth - sourceWidth) / 2
  } else {
    sourceHeight = sourceWidth / targetRatio
    sourceY = (image.naturalHeight - sourceHeight) / 2
  }
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  )
}

const POSTER_SCALE = 2
const POSTER_WIDTH = 425 * POSTER_SCALE
const POSTER_PADDING = 24 * POSTER_SCALE
const POSTER_CONTENT_WIDTH = POSTER_WIDTH - POSTER_PADDING * 2
const POSTER_FONT_FAMILY = "'Roboto', sans-serif"

function getPosterLines(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const character of text) {
    if (context.measureText(line + character).width < width) {
      line += character
    } else {
      lines.push(line)
      line = character
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawPosterRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath()
  context.moveTo(x + radius, y)
  context.lineTo(x + width - radius, y)
  context.quadraticCurveTo(x + width, y, x + width, y + radius)
  context.lineTo(x + width, y + height - radius)
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  context.lineTo(x + radius, y + height)
  context.quadraticCurveTo(x, y + height, x, y + height - radius)
  context.lineTo(x, y + radius)
  context.quadraticCurveTo(x, y, x + radius, y)
  context.closePath()
}

function parsePosterDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return {
    day: date.getDate().toString().padStart(2, '0'),
    month: (date.getMonth() + 1).toString().padStart(2, '0'),
    year: date.getFullYear().toString(),
  }
}

function calculatePosterDimensions(
  hasCover: boolean,
  title: string,
  description: string,
  context: CanvasRenderingContext2D,
) {
  const coverHeight = (hasCover ? 200 : 120) * POSTER_SCALE
  const titleFontSize = 24 * POSTER_SCALE
  const titleLineHeight = 30 * POSTER_SCALE
  context.font = `700 ${titleFontSize}px ${POSTER_FONT_FAMILY}`
  const titleHeight =
    getPosterLines(context, title, POSTER_CONTENT_WIDTH).length * titleLineHeight

  let descriptionHeight = 0
  if (description) {
    context.font = `${14 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
    descriptionHeight =
      Math.min(
        getPosterLines(context, description, POSTER_CONTENT_WIDTH - 16 * POSTER_SCALE).length,
        6,
      ) *
      25 *
      POSTER_SCALE
  }

  const canvasHeight =
    coverHeight +
    POSTER_PADDING +
    titleHeight +
    16 * POSTER_SCALE +
    descriptionHeight +
    (description ? 24 * POSTER_SCALE : 8 * POSTER_SCALE) +
    24 * POSTER_SCALE +
    80 * POSTER_SCALE +
    POSTER_PADDING

  return { coverHeight, descriptionHeight, canvasHeight }
}

function drawPosterDecoration(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  themeColor: string,
) {
  context.save()
  context.globalAlpha = 0.1
  context.fillStyle = themeColor
  context.beginPath()
  context.arc(width - 25 * POSTER_SCALE, 25 * POSTER_SCALE, 75 * POSTER_SCALE, 0, Math.PI * 2)
  context.fill()
  context.beginPath()
  context.arc(10 * POSTER_SCALE, height - 10 * POSTER_SCALE, 50 * POSTER_SCALE, 0, Math.PI * 2)
  context.fill()
  context.restore()
}

function drawPosterDateBadge(
  context: CanvasRenderingContext2D,
  date: { day: string; month: string; year: string },
  coverHeight: number,
  isDark: boolean,
) {
  const width = 60 * POSTER_SCALE
  const height = 60 * POSTER_SCALE
  const x = POSTER_PADDING
  const y = coverHeight - height

  context.fillStyle = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.3)'
  drawPosterRoundedRect(context, x, y, width, height, 4 * POSTER_SCALE)
  context.fill()
  context.fillStyle = isDark ? '#e5e5e5' : '#ffffff'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `700 ${30 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
  context.fillText(date.day, x + width / 2, y + 24 * POSTER_SCALE)

  context.beginPath()
  context.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.6)'
  context.lineWidth = POSTER_SCALE
  context.moveTo(x + 10 * POSTER_SCALE, y + 42 * POSTER_SCALE)
  context.lineTo(x + width - 10 * POSTER_SCALE, y + 42 * POSTER_SCALE)
  context.stroke()

  context.font = `${10 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
  context.fillText(`${date.year} ${date.month}`, x + width / 2, y + 51 * POSTER_SCALE)
}

async function generateSharePoster() {
  const current = post.value
  if (!current || shareGenerating.value || sharePoster.value) return
  shareGenerating.value = true
  try {
    const QRCode = await import('qrcode')
    const canvas = document.createElement('canvas')
    let context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable')

    const description = current.publicDescription || current.description || ''
    const { coverHeight, descriptionHeight, canvasHeight } = calculatePosterDimensions(
      Boolean(current.cover),
      current.title,
      description,
      context,
    )
    canvas.width = POSTER_WIDTH
    canvas.height = canvasHeight
    context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable')

    const isDark = document.documentElement.classList.contains('dark')
    const colors = {
      background: isDark ? '#1a1a1a' : '#ffffff',
      title: isDark ? '#e5e5e5' : '#111827',
      descriptionBackground: isDark ? '#2a2a2a' : '#e5e7eb',
      descriptionText: isDark ? '#a3a3a3' : '#4b5563',
      separator: isDark ? '#2e2e2e' : '#f3f4f6',
      metaText: isDark ? '#6b6b6b' : '#9ca3af',
      primaryText: isDark ? '#d4d4d4' : '#1f2937',
      qrBackground: isDark ? '#2a2a2a' : '#ffffff',
      qrDark: isDark ? '#ffffff' : '#000000',
      qrLight: isDark ? '#1a1a1a' : '#ffffff',
      avatarBorder: isDark ? '#2a2a2a' : '#ffffff',
    }
    const themeColor =
      getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#558e88'
    const qrTarget = `https://mizuki.mysqil.com${postPath(current)}`
    const qrUrl = await QRCode.toDataURL(qrTarget, {
      margin: 1,
      width: 100 * POSTER_SCALE,
      color: { dark: colors.qrDark, light: colors.qrLight },
    })
    const [qrImage, coverImage, avatarImage] = await Promise.all([
      loadPosterImage(qrUrl),
      current.cover ? loadPosterImage(current.cover).catch(() => null) : Promise.resolve(null),
      loadPosterImage('/assets/images/avatar.webp').catch(() => null),
    ])

    context.fillStyle = colors.background
    context.fillRect(0, 0, canvas.width, canvas.height)
    drawPosterDecoration(context, canvas.width, canvas.height, themeColor)

    if (coverImage) {
      drawCoverImage(context, coverImage, POSTER_WIDTH, coverHeight)
    } else {
      context.save()
      context.fillStyle = themeColor
      context.globalAlpha = 0.2
      context.fillRect(0, 0, POSTER_WIDTH, coverHeight)
      context.restore()
    }

    const posterDate = parsePosterDate(current.published)
    if (posterDate) drawPosterDateBadge(context, posterDate, coverHeight, isDark)

    const titleFontSize = 24 * POSTER_SCALE
    const titleLineHeight = 30 * POSTER_SCALE
    context.textBaseline = 'top'
    context.textAlign = 'left'
    context.fillStyle = colors.title
    context.font = `700 ${titleFontSize}px ${POSTER_FONT_FAMILY}`
    let drawY = coverHeight + POSTER_PADDING
    for (const line of getPosterLines(context, current.title, POSTER_CONTENT_WIDTH)) {
      context.fillText(line, POSTER_PADDING, drawY)
      drawY += titleLineHeight
    }
    drawY += 16 * POSTER_SCALE - (titleLineHeight - titleFontSize)

    if (description) {
      context.fillStyle = colors.descriptionBackground
      drawPosterRoundedRect(
        context,
        POSTER_PADDING,
        drawY - 8 * POSTER_SCALE,
        4 * POSTER_SCALE,
        descriptionHeight + 8 * POSTER_SCALE,
        2 * POSTER_SCALE,
      )
      context.fill()
      context.font = `${14 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
      context.fillStyle = colors.descriptionText
      for (const line of getPosterLines(
        context,
        description,
        POSTER_CONTENT_WIDTH - 16 * POSTER_SCALE,
      ).slice(0, 6)) {
        context.fillText(line, POSTER_PADDING + 16 * POSTER_SCALE, drawY)
        drawY += 25 * POSTER_SCALE
      }
    } else {
      drawY += 8 * POSTER_SCALE
    }

    drawY += 24 * POSTER_SCALE
    context.beginPath()
    context.strokeStyle = colors.separator
    context.lineWidth = POSTER_SCALE
    context.moveTo(POSTER_PADDING, drawY)
    context.lineTo(POSTER_WIDTH - POSTER_PADDING, drawY)
    context.stroke()
    drawY += 16 * POSTER_SCALE

    const footerY = drawY
    const qrSize = 80 * POSTER_SCALE
    const qrX = POSTER_WIDTH - POSTER_PADDING - qrSize
    context.fillStyle = colors.qrBackground
    context.shadowColor = 'rgba(0, 0, 0, 0.1)'
    context.shadowBlur = 4 * POSTER_SCALE
    context.shadowOffsetY = 2 * POSTER_SCALE
    drawPosterRoundedRect(context, qrX, footerY, qrSize, qrSize, 4 * POSTER_SCALE)
    context.fill()
    context.shadowColor = 'transparent'
    context.drawImage(
      qrImage,
      qrX + 2 * POSTER_SCALE,
      footerY + 2 * POSTER_SCALE,
      76 * POSTER_SCALE,
      76 * POSTER_SCALE,
    )

    if (avatarImage) {
      const avatarSize = 64 * POSTER_SCALE
      context.save()
      context.beginPath()
      context.arc(
        POSTER_PADDING + avatarSize / 2,
        footerY + avatarSize / 2,
        avatarSize / 2,
        0,
        Math.PI * 2,
      )
      context.clip()
      context.drawImage(avatarImage, POSTER_PADDING, footerY, avatarSize, avatarSize)
      context.restore()

      context.beginPath()
      context.arc(
        POSTER_PADDING + avatarSize / 2,
        footerY + avatarSize / 2,
        avatarSize / 2,
        0,
        Math.PI * 2,
      )
      context.strokeStyle = colors.avatarBorder
      context.lineWidth = 2 * POSTER_SCALE
      context.stroke()
    }

    const textX = POSTER_PADDING + 80 * POSTER_SCALE
    context.fillStyle = colors.metaText
    context.font = `${12 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
    context.fillText('Author', textX, footerY + 4 * POSTER_SCALE)

    context.fillStyle = colors.primaryText
    context.font = `700 ${20 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
    context.fillText(current.author || 'まつざか ゆき', textX, footerY + 20 * POSTER_SCALE)

    context.fillStyle = colors.metaText
    context.font = `${12 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
    context.fillText('Source', textX, footerY + 44 * POSTER_SCALE)

    context.fillStyle = colors.primaryText
    context.font = `700 ${20 * POSTER_SCALE}px ${POSTER_FONT_FAMILY}`
    context.fillText('Mizuki', textX, footerY + 60 * POSTER_SCALE)
    sharePoster.value = canvas.toDataURL('image/png')
  } finally {
    shareGenerating.value = false
  }
}

function openSharePoster(event: MouseEvent) {
  shareReturnFocus =
    event.currentTarget instanceof HTMLElement
      ? event.currentTarget
      : document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
  shareOpen.value = true
  void generateSharePoster()
}

function closeSharePoster() {
  shareOpen.value = false
}

async function writeClipboardText(value: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return
    }
  } catch {
    // Fall through to the selection-based copy path. Clipboard permissions
    // can be unavailable in embedded browsers and hardened privacy modes.
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.readOnly = true
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  textarea.style.pointerEvents = 'none'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()
  if (!copied) throw new Error('Clipboard copy is unavailable')
}

async function copyShareLink() {
  await writeClipboardText(window.location.href)
  shareCopied.value = true
  window.clearTimeout(shareCopyTimer)
  shareCopyTimer = window.setTimeout(() => {
    shareCopied.value = false
  }, 2000)
}

function downloadSharePoster() {
  if (!sharePoster.value || !post.value) return
  const link = document.createElement('a')
  link.href = sharePoster.value
  link.download = `poster-${post.value.slug}.png`
  link.click()
}

async function handleArticleContentClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return

  const copyButton = event.target.closest<HTMLButtonElement>('.code-copy, .copy-btn')
  if (copyButton) {
    const lineElements = Array.from(
      copyButton.parentElement?.querySelectorAll<HTMLElement>('.ec-line .code') ?? [],
    )
    let code = lineElements.length
      ? lineElements.map((line) => line.textContent ?? '').join('\n')
      : copyButton.parentElement?.querySelector('code')?.textContent ?? ''
    code = code.replace(/\n{3,}/g, (match) => {
      const emptyLineCount = match.length - 1
      return '\n'.repeat(Math.ceil(emptyLineCount / 2) + 1)
    })
    try {
      await writeClipboardText(code)
      copyButton.classList.add('success')
      const isOriginalControl = copyButton.classList.contains('copy-btn')
      if (!isOriginalControl) copyButton.setAttribute('aria-label', 'Copied')
      window.setTimeout(() => {
        copyButton.classList.remove('success')
        if (!isOriginalControl) copyButton.setAttribute('aria-label', 'Copy code')
      }, isOriginalControl ? 1000 : 1500)
    } catch {
      copyButton.setAttribute('aria-label', 'Copy failed')
    }
    return
  }

  const collapseButton = event.target.closest<HTMLButtonElement>(
    '.code-collapse, .collapse-toggle-btn',
  )
  if (collapseButton) {
    const codeBlock = collapseButton.closest<HTMLElement>('.expressive-code')
    if (!codeBlock) return
    const collapsed = codeBlock.classList.toggle('collapsed')
    codeBlock.classList.toggle('expanded', !collapsed)
    return
  }

  const spoiler = event.target.closest<HTMLElement>('.spoiler-inline, .spoiler')
  if (spoiler) {
    const revealed = spoiler.classList.toggle('revealed')
    spoiler.setAttribute('aria-expanded', String(revealed))
    return
  }

}

function handleArticleContentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return

  if (event.target instanceof Element) {
    const spoiler = event.target.closest<HTMLElement>('.spoiler-inline, .spoiler')
    if (spoiler) {
      event.preventDefault()
      const revealed = spoiler.classList.toggle('revealed')
      spoiler.setAttribute('aria-expanded', String(revealed))
      return
    }
  }

}

function handleShareKeydown(event: KeyboardEvent) {
  if (!shareOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeSharePoster()
    return
  }
  if (event.key !== 'Tab') return
  const focusable = Array.from(
    shareDialogElement.value?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  )
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

async function restoreUnlockState() {
  password.value = ''
  passwordError.value = ''
  unlocking.value = false
  activeHeading.value = ''
  decryptedContent.value = ''

  const current = post.value
  if (!current) {
    unlocked.value = false
    return
  }

  if (!current.encrypted) {
    unlocked.value = true
    return
  }

  unlocked.value = false
  if (typeof window === 'undefined' || !current.encryptedContent) return

  const savedPassword = window.sessionStorage.getItem(sessionKey())
  if (!savedPassword) return

  try {
    const content = await decryptPostContent(current.encryptedContent, savedPassword)
    if (post.value?.slug !== current.slug) return
    decryptedContent.value = content
    unlocked.value = true
  } catch {
    window.sessionStorage.removeItem(sessionKey())
  }
}

async function unlockPost() {
  const current = post.value
  if (!current?.encrypted || unlocking.value) return

  if (!current.encryptedContent) {
    passwordError.value = 'This protected article is not available in this build.'
    return
  }

  if (!password.value.trim()) {
    passwordError.value = 'Please enter the password'
    return
  }

  unlocking.value = true
  passwordError.value = ''
  const submittedPassword = password.value

  try {
    const content = await decryptPostContent(current.encryptedContent, submittedPassword)
    decryptedContent.value = content
    unlocked.value = true
    window.sessionStorage.setItem(sessionKey(), submittedPassword)
    await nextTick()
    updateActiveHeading()
  } catch {
    decryptedContent.value = ''
    unlocked.value = false
    passwordError.value = 'Incorrect password, please try again'
    window.sessionStorage.removeItem(sessionKey())
  } finally {
    unlocking.value = false
  }
}

function updateActiveHeading() {
  if (!headings.value.length) {
    activeHeading.value = ''
    return
  }

  const readingLine = window.scrollY + 140
  let current = headings.value[0]?.id ?? ''

  for (const heading of headings.value) {
    const element = document.getElementById(heading.id)
    if (element && element.offsetTop <= readingLine) current = heading.id
  }

  activeHeading.value = current
}

watch(
  () => post.value?.slug,
  async () => {
    closeMermaidFullscreen(false)
    closeSharePoster()
    sharePoster.value = ''
    shareCopied.value = false
    await restoreUnlockState()
    await nextTick()
    enhanceArticleMedia()
    updateActiveHeading()
  },
  { immediate: true },
)

watch(renderedContent, async () => {
  await nextTick()
  enhanceArticleMedia()
})

watch(shareOpen, async (open, wasOpen) => {
  const app = document.querySelector<HTMLElement>('#app')
  if (open && !wasOpen) {
    shareBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    app?.setAttribute('inert', '')
    await nextTick()
    shareDialogElement.value?.focus()
  } else if (!open && wasOpen) {
    document.body.style.overflow = shareBodyOverflow
    app?.removeAttribute('inert')
    shareReturnFocus?.focus()
    shareReturnFocus = null
  }
})

onMounted(() => {
  window.addEventListener('scroll', updateActiveHeading, { passive: true })
  window.addEventListener('keydown', handleShareKeydown)
  enhanceArticleMedia()
  updateActiveHeading()
  modifiedTimer = window.setInterval(() => {
    modifiedTick.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  closeMermaidFullscreen(false)
  window.removeEventListener('scroll', updateActiveHeading)
  window.removeEventListener('keydown', handleShareKeydown)
  window.clearTimeout(shareCopyTimer)
  window.clearInterval(modifiedTimer)
  if (shareOpen.value) {
    document.body.style.overflow = shareBodyOverflow
    document.querySelector<HTMLElement>('#app')?.removeAttribute('inert')
  }
})
</script>

<template>
  <div class="post-page-root" style="display: contents">
    <div v-if="post" class="post-page">
    <div class="post-reading-layout">
      <article class="post-article surface-card">
        <header class="post-article-header">
          <div class="post-reading-stats">
            <span>
              <i><AppIcon name="material-symbols:notes-rounded" :size="17" /></i>
              {{ post.words }} words
            </span>
            <span>
              <i><AppIcon name="material-symbols:schedule-outline-rounded" :size="17" /></i>
              {{ post.minutes }} {{ post.minutes === 1 ? 'minute' : 'minutes' }}
            </span>
          </div>

          <span
            class="post-title"
            data-pagefind-body
            data-pagefind-weight="10"
            data-pagefind-meta="title"
          >
            {{ post.title }}
          </span>

          <div class="post-article-meta">
            <span>
              <i><AppIcon name="material-symbols:calendar-today-outline-rounded" :size="15" /></i>
              {{ formatDate(post.published) }}
            </span>
            <span v-if="post.updated">
              <i><AppIcon name="material-symbols:edit-calendar-outline-rounded" :size="15" /></i>
              {{ formatDate(post.updated) }}
            </span>
            <RouterLink
              :to="{ path: '/archive/', query: { category: post.category } }"
              :aria-label="`View all posts in the ${post.category} category`"
            >
              <i><AppIcon name="material-symbols:book-2-outline-rounded" :size="15" /></i>
              {{ post.category }}
            </RouterLink>
            <span class="post-meta-tags">
              <i><AppIcon name="material-symbols:tag-rounded" :size="15" /></i>
              <template v-for="(tag, index) in post.tags" :key="tag">
                <span v-if="index" class="post-meta-divider">/</span>
                <RouterLink
                  :to="{ path: '/archive/', query: { tag } }"
                  :aria-label="`View all posts with the ${tag.trim()} tag`"
                >{{ tag }}</RouterLink>
              </template>
            </span>
            <span v-if="post.encrypted">
              <i><AppIcon name="material-symbols:lock-outline" :size="15" /></i>
              Encrypted
            </span>
          </div>

          <div v-if="!post.cover" class="post-article-divider" aria-hidden="true" />
        </header>

        <img
          v-if="post.cover"
          id="post-cover"
          class="post-article-cover"
          :src="post.cover"
          :alt="post.title"
        />

        <section v-if="post.encrypted && !unlocked" class="post-unlock-panel">
          <div class="post-unlock-container">
            <div class="post-unlock-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <h2>Password Protected</h2>
            <p>Please enter the password to view the protected content</p>
            <p v-if="post.passwordHint" class="post-password-hint">
              Hint: {{ post.passwordHint }}
            </p>

            <form class="post-unlock-form" @submit.prevent="unlockPost">
              <label class="sr-only" for="post-password">Password</label>
              <input
                id="post-password"
                v-model="password"
                type="password"
                autocomplete="off"
                placeholder="Enter password"
                :disabled="unlocking"
                @input="passwordError = ''"
              />
              <button type="submit" :disabled="unlocking">
                {{ unlocking ? 'Unlocking...' : 'Unlock' }}
              </button>
            </form>

            <p v-if="passwordError" class="post-password-error" role="alert">
              {{ passwordError }}
            </p>
          </div>
        </section>

        <section
          v-else
          ref="postContentElement"
          data-pagefind-body
          :class="[
            'post-markdown',
            'markdown-content',
            { 'post-markdown-encrypted': post.encrypted },
          ]"
          @click="handleArticleContentClick"
          @keydown="handleArticleContentKeydown"
          v-html="renderedContent"
        ></section>

        <section v-if="canRead && !post.encrypted" class="post-share-card">
          <div class="post-share-copy">
            <i><AppIcon name="material-symbols:share" :size="28" /></i>
            <div>
              <strong>Share</strong>
              <p>If this article helped you, please share it with others!</p>
            </div>
          </div>
          <button type="button" aria-label="Generate Share Poster" @click="openSharePoster">
            Share
          </button>
        </section>

        <footer v-if="canRead" class="post-license-card">
          <div class="post-license-heading">
            <strong>{{ post.title }}</strong>
            <a
              :href="articleUrl"
              class="post-license-source"
            >
              {{ articleUrl }}
            </a>
          </div>
          <dl>
            <div><dt>Author</dt><dd>{{ post.author || 'まつざか ゆき' }}</dd></div>
            <div><dt>Published at</dt><dd>{{ formatDate(post.published) }}</dd></div>
            <div>
              <dt>License</dt>
              <dd>
                <a
                  :href="
                    post.licenseName
                      ? post.licenseUrl
                      : 'https://creativecommons.org/licenses/by-nc-sa/4.0/'
                  "
                  target="_blank"
                  rel="noreferrer"
                >
                  {{ post.licenseName || 'CC BY-NC-SA 4.0' }}
                </a>
              </dd>
            </div>
          </dl>
          <span class="post-license-watermark" aria-hidden="true">CC</span>
        </footer>
      </article>
    </div>

    <section class="post-last-modified surface-card">
      <i><AppIcon name="material-symbols:history-rounded" :size="28" /></i>
      <div>
        <strong>{{ lastModifiedText }}</strong>
        <p>Some information may be outdated</p>
      </div>
    </section>

    <nav class="post-navigation" aria-label="Adjacent articles">
      <RouterLink
        v-if="newerPost"
        class="post-navigation-link post-navigation-previous surface-card"
        :to="postPath(newerPost)"
      >
        <AppIcon name="chevron-left" :size="24" />
        <span><strong>{{ newerPost.title }}</strong></span>
      </RouterLink>
      <span v-else class="post-navigation-placeholder"></span>

      <RouterLink
        v-if="olderPost"
        class="post-navigation-link post-navigation-next surface-card"
        :to="postPath(olderPost)"
      >
        <span><strong>{{ olderPost.title }}</strong></span>
        <AppIcon name="chevron-right" :size="24" />
      </RouterLink>
    </nav>

    <section class="post-recommendations">
      <article v-if="relatedPosts.length" class="post-recommend-card surface-card">
        <header>
          <span><AppIcon name="material-symbols:signpost" :size="20" /><strong>Related Posts</strong></span>
          <small>Smart</small>
        </header>
        <div class="post-recommend-list">
          <RouterLink
            v-for="(relatedPost, index) in relatedPosts"
            :key="relatedPost.slug"
            :to="postPath(relatedPost)"
          >
            <b>{{ index + 1 }}</b>
            <span>
              <strong>{{ relatedPost.title }}</strong>
              <span class="post-recommend-meta">
                <em v-if="relatedPost.category">{{ relatedPost.category }}</em>
                <small>{{
                  relatedPost.publicDescription ||
                  relatedPost.description ||
                  formatDate(relatedPost.published)
                }}</small>
              </span>
            </span>
            <AppIcon name="chevron-right" :size="17" />
          </RouterLink>
        </div>
      </article>

      <article class="post-recommend-card surface-card">
        <header>
          <span><AppIcon name="material-symbols:recommend" :size="20" /><strong>Random Posts</strong></span>
          <small>Random</small>
        </header>
        <div class="post-recommend-list">
          <RouterLink
            v-for="(randomPost, index) in randomPosts"
            :key="randomPost.slug"
            :to="postPath(randomPost)"
          >
            <b>{{ index + 1 }}</b>
            <span>
              <strong>{{ randomPost.title }}</strong>
              <span class="post-recommend-meta">
                <em v-if="randomPost.category">{{ randomPost.category }}</em>
                <small>{{ formatDate(randomPost.published) }}</small>
              </span>
            </span>
            <AppIcon name="chevron-right" :size="17" />
          </RouterLink>
        </div>
      </article>
    </section>
  </div>

    <NotFoundPage v-else />

    <Teleport to="body">
      <Transition name="lightbox-fade">
        <div
          v-if="shareOpen"
          class="share-poster-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Share article"
          @click.self="closeSharePoster"
        >
          <div ref="shareDialogElement" class="share-modal-card" tabindex="-1">
            <div class="share-poster-preview">
              <img v-if="sharePoster" :src="sharePoster" alt="Article share poster" />
              <div v-else class="share-poster-loading" role="status">
                <span />
                <p>{{ shareGenerating ? 'Generating poster…' : 'Preparing poster…' }}</p>
              </div>
            </div>
            <footer>
              <button type="button" @click="copyShareLink">
                <AppIcon :name="shareCopied ? 'material-symbols:check' : 'link'" :size="19" />
                {{ shareCopied ? 'Copied' : 'Copy Link' }}
              </button>
              <button type="button" class="primary" :disabled="!sharePoster" @click="downloadSharePoster">
                <AppIcon name="material-symbols:download" :size="19" />
                Save Poster
              </button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
