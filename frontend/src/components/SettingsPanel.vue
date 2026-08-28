<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { appState, type WallpaperMode } from '../state'
import AppIcon from './AppIcon.vue'

const panel = ref<HTMLElement>()

const modes: Array<{ value: WallpaperMode; label: string; icon: string }> = [
  { value: 'banner', label: 'Banner Mode', icon: 'material-symbols:image-outline' },
  { value: 'fullscreen', label: 'Fullscreen Mode', icon: 'material-symbols:wallpaper' },
  { value: 'overlay', label: 'Overlay Mode', icon: 'material-symbols:full-coverage-outline-rounded' },
  { value: 'none', label: 'Hide Wallpaper', icon: 'material-symbols:hide-image-outline' },
]

const hueChanged = computed(() => appState.hue !== 240)
const wallpaperChanged = computed(() => appState.wallpaperMode !== 'banner')
const overlayChanged = computed(
  () =>
    appState.overlayOpacity !== 0.8 ||
    appState.overlayBlur !== 1.5 ||
    appState.overlayCardOpacity !== 0.8,
)
const bannerChanged = computed(
  () => !appState.wavesEnabled || !appState.bannerTitleEnabled,
)
const layoutChanged = computed(() => appState.postListLayout !== 'list')

function rangeProgress(value: number, min: number, max: number): Record<string, string> {
  const progress = ((value - min) / (max - min)) * 100
  return { '--range-progress': `${Math.min(100, Math.max(0, progress))}%` }
}

function closePanel(restoreFocus = false) {
  appState.settingsOpen = false
  if (restoreFocus) {
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('#display-settings-switch')?.focus()
    })
  }
}

function resetOverlay() {
  appState.overlayOpacity = 0.8
  appState.overlayBlur = 1.5
  appState.overlayCardOpacity = 0.8
}

function resetBanner() {
  appState.wavesEnabled = true
  appState.bannerTitleEnabled = true
}

function resetLayout() {
  window.localStorage.removeItem('postListLayout')
  window.sessionStorage.removeItem('postListLayout')
  appState.postListLayout = 'list'
}

function handleDocumentPointer(event: PointerEvent) {
  if (!appState.settingsOpen) return
  const target = event.target as Element
  if (
    panel.value?.contains(target) ||
    target.closest('#display-settings-switch')
  ) {
    return
  }
  closePanel()
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && appState.settingsOpen) {
    closePanel(true)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointer)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointer)
  document.removeEventListener('keydown', handleDocumentKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="panel">
      <div v-if="appState.settingsOpen" class="settings-layer">
        <section id="display-setting" ref="panel" class="settings-panel" role="dialog" aria-modal="false" aria-label="Display settings">
          <div class="setting-section">
            <div class="setting-heading">
              <span>Theme Color</span>
              <button
                type="button"
                :class="{ 'is-reset-hidden': !hueChanged }"
                :disabled="!hueChanged"
                :tabindex="hueChanged ? 0 : -1"
                :aria-hidden="!hueChanged"
                aria-label="Reset theme color"
                @click="appState.hue = 240"
              >
                <AppIcon name="reset" :size="15" />
              </button>
              <code>{{ appState.hue }}</code>
            </div>
            <div class="hue-slider-track">
              <input
                v-model.number="appState.hue"
                id="colorSlider"
                class="hue-slider"
                type="range"
                min="0"
                max="360"
                step="5"
                aria-label="Theme Color"
              />
            </div>
          </div>

          <div class="setting-section">
            <div class="setting-heading">
              <span>Wallpaper</span>
              <button
                type="button"
                :class="{ 'is-reset-hidden': !wallpaperChanged }"
                :disabled="!wallpaperChanged"
                :tabindex="wallpaperChanged ? 0 : -1"
                :aria-hidden="!wallpaperChanged"
                aria-label="Reset wallpaper"
                @click="appState.wallpaperMode = 'banner'"
              >
                <AppIcon name="reset" :size="15" />
              </button>
            </div>
            <div class="wallpaper-options">
              <button
                v-for="mode in modes"
                :key="mode.value"
                type="button"
                :class="{ active: appState.wallpaperMode === mode.value }"
                :aria-pressed="appState.wallpaperMode === mode.value"
                @click="appState.wallpaperMode = mode.value"
              >
                <i><AppIcon :name="mode.icon" :size="19" /></i>
                <span>{{ mode.label }}</span>
                <AppIcon
                  v-if="appState.wallpaperMode === mode.value"
                  name="material-symbols:check-circle"
                  :size="16"
                />
              </button>
            </div>
          </div>

          <div v-if="appState.wallpaperMode === 'overlay'" class="setting-section compact-sliders">
            <div class="setting-heading">
              <span>Wallpaper Effects</span>
              <button
                type="button"
                :class="{ 'is-reset-hidden': !overlayChanged }"
                :disabled="!overlayChanged"
                :tabindex="overlayChanged ? 0 : -1"
                :aria-hidden="!overlayChanged"
                aria-label="Reset wallpaper effects"
                @click="resetOverlay"
              >
                <AppIcon name="reset" :size="15" />
              </button>
            </div>
            <label>
              <span>Wallpaper Opacity <b>{{ Math.round(appState.overlayOpacity * 100) }}%</b></span>
              <input
                v-model.number="appState.overlayOpacity"
                type="range"
                min="0.2"
                max="1"
                step="0.01"
                aria-label="Wallpaper opacity"
                :style="rangeProgress(appState.overlayOpacity, 0.2, 1)"
              />
            </label>
            <label>
              <span>Background Blur <b>{{ appState.overlayBlur.toFixed(1) }}px</b></span>
              <input
                v-model.number="appState.overlayBlur"
                type="range"
                min="0"
                max="12"
                step="0.5"
                aria-label="Background blur"
                :style="rangeProgress(appState.overlayBlur, 0, 12)"
              />
            </label>
            <label>
              <span>Card Opacity <b>{{ Math.round(appState.overlayCardOpacity * 100) }}%</b></span>
              <input
                v-model.number="appState.overlayCardOpacity"
                type="range"
                min="0.2"
                max="1"
                step="0.01"
                aria-label="Card opacity"
                :style="rangeProgress(appState.overlayCardOpacity, 0.2, 1)"
              />
            </label>
          </div>

          <div
            v-if="appState.wallpaperMode === 'banner' || appState.wallpaperMode === 'fullscreen'"
            class="setting-section setting-toggles banner-settings"
          >
            <div class="setting-heading">
              <span>Banner Options</span>
              <button
                type="button"
                :class="{ 'is-reset-hidden': !bannerChanged }"
                :disabled="!bannerChanged"
                :tabindex="bannerChanged ? 0 : -1"
                :aria-hidden="!bannerChanged"
                aria-label="Reset banner options"
                @click="resetBanner"
              >
                <AppIcon name="reset" :size="15" />
              </button>
            </div>
            <label :class="{ active: appState.bannerTitleEnabled }">
              <AppIcon name="title" :size="19" />
              <span>Banner Title</span>
              <input v-model="appState.bannerTitleEnabled" type="checkbox" role="switch" aria-label="Banner title" />
              <i />
            </label>
            <label :class="{ active: appState.wavesEnabled }">
              <AppIcon name="waves" :size="19" />
              <span>Waves Animation</span>
              <input v-model="appState.wavesEnabled" type="checkbox" role="switch" aria-label="Waves animation" />
              <i />
            </label>
          </div>

          <div class="setting-section">
            <div class="setting-heading">
              <span>Layout</span>
              <button
                type="button"
                :class="{ 'is-reset-hidden': !layoutChanged }"
                :disabled="!layoutChanged"
                :tabindex="layoutChanged ? 0 : -1"
                :aria-hidden="!layoutChanged"
                aria-label="Reset post layout"
                @click="resetLayout"
              >
                <AppIcon name="reset" :size="15" />
              </button>
            </div>
            <div class="layout-options">
              <button
                type="button"
                :class="{ active: appState.postListLayout === 'list' }"
                :aria-pressed="appState.postListLayout === 'list'"
                @click="appState.postListLayout = 'list'"
              >
                <AppIcon name="settings-list" :size="17" /> List
                <AppIcon v-if="appState.postListLayout === 'list'" name="material-symbols:check-circle" :size="15" />
              </button>
              <button
                type="button"
                :class="{ active: appState.postListLayout === 'grid' }"
                :aria-pressed="appState.postListLayout === 'grid'"
                @click="appState.postListLayout = 'grid'"
              >
                <AppIcon name="settings-grid" :size="17" /> Grid
                <AppIcon v-if="appState.postListLayout === 'grid'" name="material-symbols:check-circle" :size="15" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
