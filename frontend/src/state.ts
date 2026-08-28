import { reactive, watch } from 'vue'

export type ThemeMode = 'light' | 'dark'
export type WallpaperMode = 'banner' | 'fullscreen' | 'overlay' | 'none'
export type PostListLayout = 'list' | 'grid'

interface AppState {
  theme: ThemeMode
  hue: number
  wallpaperMode: WallpaperMode
  wavesEnabled: boolean
  bannerTitleEnabled: boolean
  overlayOpacity: number
  overlayBlur: number
  overlayCardOpacity: number
  postListLayout: PostListLayout
  searchOpen: boolean
  settingsOpen: boolean
  mobileMenuOpen: boolean
  sidebarOpen: boolean
}

function parseStoredValue<T>(value: string | null, fallback: T): T {
  if (value === null) return fallback

  try {
    return JSON.parse(value) as T
  } catch {
    // Mizuki stores string settings such as "light" and "banner" without
    // JSON encoding. Keep accepting that format for drop-in compatibility.
    return value as T
  }
}

const stored = <T>(key: string, fallback: T, legacyKey = key): T => {
  if (typeof window === 'undefined') return fallback
  const namespaced = window.localStorage.getItem(`mizuki-vue:${key}`)
  return namespaced !== null
    ? parseStoredValue(namespaced, fallback)
    : parseStoredValue(window.localStorage.getItem(legacyKey), fallback)
}

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

const validTheme = (value: unknown): ThemeMode =>
  value === 'dark' || value === 'light' ? value : 'light'

const validWallpaper = (value: unknown): WallpaperMode =>
  value === 'banner' || value === 'fullscreen' || value === 'overlay' || value === 'none'
    ? value
    : 'banner'

const validLayout = (value: unknown): PostListLayout => (value === 'grid' ? 'grid' : 'list')

const validBoolean = (value: unknown, fallback: boolean) => {
  if (value === true || value === 'true') return true
  if (value === false || value === 'false') return false
  return fallback
}

const legacyCardOpacity = stored('cardOpacity', 0.8)
const legacyWallpaperBlur = stored('wallpaperBlur', 1.5)

export const appState = reactive<AppState>({
  // Mizuki's DEFAULT_THEME is light; it intentionally does not follow the OS.
  theme: validTheme(stored('theme', 'light')),
  hue: clamp(stored('hue', 240), 0, 360, 240),
  wallpaperMode: validWallpaper(stored('wallpaperMode', 'banner')),
  wavesEnabled: validBoolean(stored('wavesEnabled', true), true),
  bannerTitleEnabled: validBoolean(stored('bannerTitleEnabled', true), true),
  overlayOpacity: clamp(stored('overlayOpacity', 0.8), 0.2, 1, 0.8),
  overlayBlur: clamp(stored('overlayBlur', legacyWallpaperBlur), 0, 12, 1.5),
  overlayCardOpacity: clamp(stored('overlayCardOpacity', legacyCardOpacity), 0.2, 1, 0.8),
  postListLayout: validLayout(
    typeof window === 'undefined'
      ? 'list'
      : window.sessionStorage.getItem('postListLayout') ??
          window.localStorage.getItem('postListLayout') ??
          'list',
  ),
  searchOpen: false,
  settingsOpen: false,
  mobileMenuOpen: false,
  sidebarOpen: false,
})

function applyAppearance() {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const isDark = appState.theme === 'dark'
  root.classList.toggle('dark', isDark)
  root.setAttribute('data-theme', isDark ? 'github-dark' : 'github-light')
  root.setAttribute('data-waves-enabled', String(appState.wavesEnabled))
  root.setAttribute('data-banner-title-enabled', String(appState.bannerTitleEnabled))
  root.style.setProperty('--hue', String(appState.hue))
  root.style.setProperty('--wallpaper-opacity', String(appState.overlayOpacity))
  root.style.setProperty('--wallpaper-blur', `${appState.overlayBlur}px`)
  root.style.setProperty('--card-transparent-opacity', String(appState.overlayCardOpacity))
  // These aliases are consumed by the Vue reconstruction's existing CSS.
  root.style.setProperty('--card-opacity', String(appState.overlayCardOpacity))
  root.dataset.wallpaper = appState.wallpaperMode
  root.style.colorScheme = appState.theme
}

function persistLegacy(key: string, value: unknown) {
  window.localStorage.setItem(key, String(value))
}

if (typeof window !== 'undefined') {
  applyAppearance()
  watch(
    () => ({
      theme: appState.theme,
      hue: appState.hue,
      wallpaperMode: appState.wallpaperMode,
      wavesEnabled: appState.wavesEnabled,
      bannerTitleEnabled: appState.bannerTitleEnabled,
      overlayOpacity: appState.overlayOpacity,
      overlayBlur: appState.overlayBlur,
      overlayCardOpacity: appState.overlayCardOpacity,
      postListLayout: appState.postListLayout,
    }),
    (appearance) => {
      applyAppearance()
      for (const [key, value] of Object.entries(appearance)) {
        window.localStorage.setItem(`mizuki-vue:${key}`, JSON.stringify(value))
        persistLegacy(key, value)
      }
      window.sessionStorage.setItem('postListLayout', appearance.postListLayout)
      window.dispatchEvent(
        new CustomEvent('layoutChange', {
          detail: { layout: appearance.postListLayout },
        }),
      )
    },
    { deep: true },
  )
}

let themeChanging = false

export function toggleTheme() {
  if (themeChanging) return

  themeChanging = true
  const nextTheme: ThemeMode = appState.theme === 'light' ? 'dark' : 'light'
  const update = () => {
    appState.theme = nextTheme
    applyAppearance()
  }

  const root = document.documentElement
  const transitionDocument = document as Document & {
    startViewTransition?: (callback: () => void) => { finished: Promise<void> }
  }
  if (
    transitionDocument.startViewTransition &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    root.classList.add('is-theme-transitioning', 'use-view-transition')
    transitionDocument
      .startViewTransition(update)
      .finished.finally(() => {
        root.classList.remove('is-theme-transitioning', 'use-view-transition')
      })
  } else {
    root.classList.add('is-theme-transitioning')
    update()
    requestAnimationFrame(() => root.classList.remove('is-theme-transitioning'))
  }

  window.setTimeout(() => {
    themeChanging = false
  }, 50)
}

export function cycleWallpaperMode() {
  const modes: WallpaperMode[] = ['banner', 'fullscreen', 'overlay', 'none']
  const next = (modes.indexOf(appState.wallpaperMode) + 1) % modes.length
  appState.wallpaperMode = modes[next]
}

export function closeOverlays() {
  appState.searchOpen = false
  appState.settingsOpen = false
  appState.mobileMenuOpen = false
  appState.sidebarOpen = false
}
