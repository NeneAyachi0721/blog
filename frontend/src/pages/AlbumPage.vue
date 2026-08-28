<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import {
  albums,
  decryptAlbumPhotos,
  type AlbumPhoto,
  type AlbumRecord,
} from '../data/albums'
import { initializeFancybox } from '../fancybox'
import NotFoundPage from './NotFoundPage.vue'

const props = defineProps<{ id?: string }>()

const albumBrowser = ref<HTMLElement | null>(null)
const albumPasswordInput = ref<HTMLInputElement | null>(null)
const albumPassword = ref('')
const passwordError = ref('')
const encryptedAlbumUnlocked = ref(false)
const albumUnlocking = ref(false)
const decryptedAlbumPhotos = ref<AlbumPhoto[]>([])

const albumId = computed(() => props.id?.trim() || 'AcgExample')
const album = computed(() => albums.find((entry) => entry.id === albumId.value))
const isEncryptedAlbum = computed(() => Boolean(album.value?.encrypted))
const albumExists = computed(() => Boolean(album.value))

const emptyAlbum: AlbumRecord = {
  id: '',
  title: '',
  description: '',
  cover: '',
  date: '1970-01-01',
  location: '',
  tags: [],
  photoCount: 0,
  encrypted: false,
  photos: [],
}

const albumDetails = computed(() => {
  const current = album.value ?? emptyAlbum
  return {
    ...current,
    eyebrow: current.encrypted ? 'Encrypted album' : 'Photo album',
    formattedDate: new Intl.DateTimeFormat('zh-CN').format(
      new Date(`${current.date}T00:00:00`),
    ),
  }
})
const albumPhotoCount = computed(() => albumDetails.value.photoCount)

const photos = computed<AlbumPhoto[]>(() => {
  const current = album.value
  if (!current) return []
  if (!current.encrypted) return current.photos
  return encryptedAlbumUnlocked.value ? decryptedAlbumPhotos.value : []
})

const visiblePhotos = computed(() => photos.value)

function albumStorageKey() {
  return `page-password-${window.location.pathname}`
}

function clearSavedPassword() {
  try {
    window.sessionStorage.removeItem(albumStorageKey())
  } catch {
    // Storage can be unavailable in private browsing modes.
  }
}

async function applyAlbumPassword(candidate: string, persist: boolean) {
  const current = album.value
  if (!current?.encrypted) return false

  albumUnlocking.value = true
  passwordError.value = ''
  try {
    const decryptedPhotos = await decryptAlbumPhotos(current, candidate)
    decryptedAlbumPhotos.value = decryptedPhotos
    encryptedAlbumUnlocked.value = true

    if (persist) {
      try {
        window.sessionStorage.setItem(albumStorageKey(), candidate)
      } catch {
        // The album remains unlocked for this mounted view if storage is unavailable.
      }
    }

    await nextTick()
    albumBrowser.value
      ?.querySelector<HTMLButtonElement>('.album-photo')
      ?.focus({ preventScroll: true })
    return true
  } catch {
    decryptedAlbumPhotos.value = []
    encryptedAlbumUnlocked.value = false
    passwordError.value = 'Incorrect password, please try again'
    clearSavedPassword()
    await nextTick()
    albumPasswordInput.value?.focus()
    return false
  } finally {
    albumUnlocking.value = false
  }
}

async function syncEncryptedAlbumUnlock() {
  decryptedAlbumPhotos.value = []
  encryptedAlbumUnlocked.value = false
  if (!isEncryptedAlbum.value) {
    return
  }

  let savedPassword = ''
  try {
    savedPassword = window.sessionStorage.getItem(albumStorageKey()) ?? ''
  } catch {
    return
  }

  if (savedPassword) await applyAlbumPassword(savedPassword, false)
}

async function unlockEncryptedAlbum() {
  const candidate = albumPassword.value.trim()

  if (!candidate) {
    passwordError.value = 'Please enter the password'
    albumPasswordInput.value?.focus()
    return
  }

  if (await applyAlbumPassword(candidate, true)) {
    albumPassword.value = ''
  }
}

watch(albumId, () => {
  albumPassword.value = ''
  passwordError.value = ''
  void syncEncryptedAlbumUnlock()
})

watch(
  encryptedAlbumUnlocked,
  async (unlocked) => {
    if (!unlocked) return
    await nextTick()
    await initializeFancybox()
  },
  { flush: 'post' },
)

onMounted(() => {
  void syncEncryptedAlbumUnlock()
})
</script>

<template>
  <div class="page-view album-page">
    <template v-if="albumExists">
      <section class="surface-card album-cover-banner">
        <img :src="albumDetails.cover" :alt="albumDetails.title" />
        <div class="album-cover-banner__shade" aria-hidden="true"></div>
        <RouterLink class="page-back-link album-cover-banner__back" to="/albums/">
          <AppIcon name="material-symbols:arrow-back" :size="18" />
          Back to Albums
        </RouterLink>
        <div class="album-cover-banner__content">
          <div class="album-cover-banner__title">{{ albumDetails.title }}</div>
          <p>{{ albumDetails.description }}</p>
          <div class="album-information-meta">
            <span><AppIcon name="material-symbols:calendar-today" :size="17" /> {{ albumDetails.formattedDate }}</span>
            <span><AppIcon name="location" :size="17" /> {{ albumDetails.location }}</span>
            <span><AppIcon name="material-symbols:photo-library" :size="17" /> {{ albumPhotoCount }} photos</span>
          </div>
          <div class="album-tags" aria-label="Album tags">
            <span v-for="tag in albumDetails.tags" :key="tag">{{ tag }}</span>
          </div>
        </div>
      </section>

      <section
        v-if="isEncryptedAlbum && !encryptedAlbumUnlocked"
        class="surface-card post-unlock-panel album-unlock-panel"
        aria-labelledby="album-unlock-title"
      >
        <div class="album-password-protection">
          <div class="album-password-container">
            <span class="post-unlock-icon" aria-hidden="true">
              <AppIcon name="lock-filled" :size="80" />
            </span>
            <h2 id="album-unlock-title">Password Protected</h2>
            <p class="album-password-description">
              Please enter the password to view the protected content
            </p>
            <p id="album-password-hint" class="post-password-hint">
              Hint: {{ albumDetails.passwordHint }}
            </p>

            <form class="post-unlock-form" novalidate @submit.prevent="unlockEncryptedAlbum">
              <input
                id="album-password"
                ref="albumPasswordInput"
                v-model="albumPassword"
                type="password"
                aria-label="Enter password"
                autocomplete="off"
                placeholder="Enter password"
                :disabled="albumUnlocking"
                :aria-describedby="
                  passwordError
                    ? 'album-password-hint album-password-error'
                    : 'album-password-hint'
                "
                :aria-invalid="Boolean(passwordError)"
                @input="passwordError = ''"
              />
              <button type="submit" :disabled="albumUnlocking">
                {{ albumUnlocking ? 'Unlocking...' : 'Unlock' }}
              </button>
            </form>

            <p
              v-if="passwordError"
              id="album-password-error"
              class="post-password-error"
              role="alert"
            >
              {{ passwordError }}
            </p>
          </div>
        </div>
      </section>

      <section
        v-else
        ref="albumBrowser"
        class="surface-card album-browser"
        :class="{ 'album-browser--encrypted': isEncryptedAlbum }"
      >
        <TransitionGroup name="gallery-list" tag="div" class="album-photo-grid">
          <button
            v-for="(photo, index) in visiblePhotos"
            :key="photo.src"
            type="button"
            class="album-photo"
            :aria-label="`Open photo ${index + 1}`"
            data-fancybox="album-gallery"
            :data-src="photo.src"
            :data-caption="photo.title || photo.alt"
          >
            <img :src="photo.src" :alt="photo.alt" loading="lazy" decoding="async" />
          </button>
        </TransitionGroup>
      </section>
    </template>

    <NotFoundPage v-else />

  </div>
</template>
