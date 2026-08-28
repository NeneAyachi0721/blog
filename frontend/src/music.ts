import { computed, reactive } from 'vue'

export interface MusicTrack {
  id: number
  title: string
  artist: string
  cover: string
  url: string
  duration: number
}

export type RepeatMode = 0 | 1 | 2

export const musicPlaylist: MusicTrack[] = [
  {
    id: 1,
    title: '口笛で愛は歌えない',
    artist: 'Dazbee',
    cover: '/assets/music/cover/dazbee.webp',
    url: '/assets/music/url/dazbee.mp3',
    duration: 0,
  },
  {
    id: 2,
    title: 'ひとり上手',
    artist: 'Kaya',
    cover: '/assets/music/cover/hitori.webp',
    url: '/assets/music/url/hitori.mp3',
    duration: 240,
  },
  {
    id: 3,
    title: '眩耀夜行',
    artist: 'ス리즈ブーケ',
    cover: '/assets/music/cover/xryx.webp',
    url: '/assets/music/url/xryx.mp3',
    duration: 180,
  },
  {
    id: 4,
    title: '春雷の頃',
    artist: '22/7',
    cover: '/assets/music/cover/cl.webp',
    url: '/assets/music/url/cl.mp3',
    duration: 200,
  },
]

function loadSavedVolume() {
  if (typeof window === 'undefined') return 0.7
  const value = Number.parseFloat(window.localStorage.getItem('music-player-volume') ?? '')
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.7
}

const audio = typeof Audio === 'undefined' ? null : new Audio()
const initialVolume = loadSavedVolume()
let errorTimer: number | undefined
let skipTimer: number | undefined
let interactionCleanup: (() => void) | undefined

export const musicState = reactive({
  playlist: musicPlaylist,
  currentIndex: 0,
  playing: false,
  loading: false,
  currentTime: 0,
  duration: 0,
  volume: initialVolume,
  muted: initialVolume === 0,
  shuffled: false,
  repeatMode: 0 as RepeatMode,
  expanded: false,
  playlistOpen: false,
  errorMessage: '',
  showError: false,
  autoplayFailed: false,
  willAutoplay: false,
})

export const currentTrack = computed(() => musicPlaylist[musicState.currentIndex])
export const musicModeLabel = computed(() => {
  if (musicState.shuffled) return 'Shuffle'
  if (musicState.repeatMode === 1) return 'Repeat One'
  if (musicState.repeatMode === 2) return 'Repeat All'
  return 'Sequential'
})
export const musicModeIcon = computed(() => {
  if (musicState.shuffled) return 'shuffle'
  if (musicState.repeatMode === 1) return 'repeat-one'
  if (musicState.repeatMode === 2) return 'repeat'
  return 'repeat'
})

function showError(message: string) {
  window.clearTimeout(errorTimer)
  musicState.errorMessage = message
  musicState.showError = true
  errorTimer = window.setTimeout(() => {
    musicState.showError = false
  }, 3000)
}

function loadCurrent(autoplay = true) {
  if (!audio || !currentTrack.value?.url) return
  musicState.currentTime = 0
  musicState.duration = currentTrack.value.duration || 0
  musicState.loading = true
  musicState.willAutoplay = autoplay
  audio.src = currentTrack.value.url
  audio.load()
}

function handleEnded() {
  if (musicState.repeatMode === 1 && audio) {
    audio.currentTime = 0
    void audio.play().catch(() => undefined)
  } else {
    nextTrack(true)
  }
}

function handleError() {
  musicState.loading = false
  showError('Failed to load current song, trying next')
  window.clearTimeout(skipTimer)
  if (musicPlaylist.length > 1) {
    skipTimer = window.setTimeout(() => nextTrack(true), 1000)
  } else {
    showError('No available songs in playlist')
  }
}

if (audio) {
  audio.preload = 'metadata'
  audio.volume = musicState.volume
  audio.muted = musicState.muted
  audio.addEventListener('play', () => {
    musicState.playing = true
  })
  audio.addEventListener('pause', () => {
    musicState.playing = false
  })
  audio.addEventListener('timeupdate', () => {
    musicState.currentTime = audio.currentTime || 0
  })
  audio.addEventListener('durationchange', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 1) {
      musicState.duration = Math.floor(audio.duration)
    }
  })
  audio.addEventListener('loadstart', () => {
    musicState.loading = true
  })
  audio.addEventListener('loadeddata', () => {
    musicState.loading = false
    if (Number.isFinite(audio.duration) && audio.duration > 1) {
      musicState.duration = Math.floor(audio.duration)
    }
    if (musicState.willAutoplay || musicState.playing) {
      void audio.play().catch(() => {
        musicState.autoplayFailed = true
        musicState.playing = false
      })
    }
  })
  audio.addEventListener('ended', handleEnded)
  audio.addEventListener('error', handleError)
  loadCurrent(false)

  const retryAutoplay = () => {
    if (!musicState.autoplayFailed) return
    void audio.play().then(() => {
      musicState.autoplayFailed = false
    }).catch(() => undefined)
  }
  document.addEventListener('click', retryAutoplay, { once: true })
  document.addEventListener('keydown', retryAutoplay, { once: true })
  interactionCleanup = () => {
    document.removeEventListener('click', retryAutoplay)
    document.removeEventListener('keydown', retryAutoplay)
  }
}

export function togglePlayback() {
  if (!audio || !currentTrack.value?.url) return
  if (audio.paused) void audio.play().catch(() => undefined)
  else audio.pause()
}

export function selectTrack(index: number) {
  if (index < 0 || index >= musicPlaylist.length) return
  musicState.currentIndex = index
  loadCurrent(true)
}

export function nextTrack(autoplay = true) {
  if (musicPlaylist.length <= 1) return
  if (musicState.shuffled) {
    let next = musicState.currentIndex
    while (next === musicState.currentIndex) next = Math.floor(Math.random() * musicPlaylist.length)
    musicState.currentIndex = next
  } else {
    musicState.currentIndex = (musicState.currentIndex + 1) % musicPlaylist.length
  }
  loadCurrent(autoplay)
}

export function previousTrack() {
  if (musicPlaylist.length <= 1) return
  musicState.currentIndex =
    (musicState.currentIndex - 1 + musicPlaylist.length) % musicPlaylist.length
  loadCurrent(true)
}

export function seekTo(value: number) {
  if (!audio || !musicState.duration) return
  const next = Math.max(0, Math.min(musicState.duration, value))
  audio.currentTime = next
  musicState.currentTime = next
}

export function setVolume(value: number) {
  const next = Math.max(0, Math.min(1, value))
  musicState.volume = next
  musicState.muted = next === 0
  if (audio) {
    audio.volume = next
    audio.muted = musicState.muted
  }
  window.localStorage.setItem('music-player-volume', String(next))
}

export function toggleMute() {
  musicState.muted = !musicState.muted
  if (audio) audio.muted = musicState.muted
}

export function toggleShuffle() {
  musicState.shuffled = !musicState.shuffled
  if (musicState.shuffled) musicState.repeatMode = 0
}

export function toggleRepeat() {
  musicState.repeatMode = ((musicState.repeatMode + 1) % 3) as RepeatMode
  if (musicState.repeatMode !== 0) musicState.shuffled = false
}

export function toggleMode() {
  if (musicState.shuffled) {
    toggleShuffle()
  } else if (musicState.repeatMode === 2) {
    toggleRepeat()
    toggleShuffle()
  } else {
    toggleRepeat()
  }
}

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
}

export function destroyMusicPlayer() {
  window.clearTimeout(errorTimer)
  window.clearTimeout(skipTimer)
  interactionCleanup?.()
  if (audio) {
    audio.pause()
    audio.src = ''
  }
}
