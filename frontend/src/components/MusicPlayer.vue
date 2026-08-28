<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import {
  currentTrack,
  formatTime,
  musicModeIcon,
  musicModeLabel,
  musicPlaylist,
  musicState,
  nextTrack,
  previousTrack,
  seekTo,
  selectTrack,
  setVolume,
  toggleMode,
  toggleMute,
  togglePlayback,
} from '../music'
import AppIcon from './AppIcon.vue'

function handleEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (musicState.playlistOpen) musicState.playlistOpen = false
  else if (musicState.expanded) musicState.expanded = false
}

onMounted(() => window.addEventListener('keydown', handleEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', handleEscape))
</script>

<template>
  <Teleport to="body">
    <Transition name="music-player">
      <section v-if="musicState.expanded" class="music-player expanded fab-music-panel" aria-label="Music player">
        <div class="fab-music-header">
          <div class="player-cover-wrap">
            <img
              class="player-cover"
              :class="{ spinning: musicState.playing }"
              :src="currentTrack.cover"
              :alt="currentTrack.title"
            />
            <span v-if="musicState.loading" class="music-loading" aria-label="Loading" />
          </div>
          <div class="player-track-info">
            <strong>{{ currentTrack.title }}</strong>
            <span>{{ currentTrack.artist }}</span>
            <small>{{ formatTime(musicState.currentTime) }} / {{ formatTime(musicState.duration) }}</small>
          </div>
          <div class="header-volume">
            <button
              type="button"
              :aria-label="musicState.muted ? 'Unmute' : 'Mute'"
              @click="toggleMute"
            >
              <AppIcon :name="musicState.muted ? 'volume-off' : 'volume'" :size="20" />
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="musicState.muted ? 0 : musicState.volume"
              aria-label="Volume"
              @input="setVolume(Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>

        <input
          class="player-progress"
          type="range"
          min="0"
          :max="musicState.duration || 0"
          step="0.1"
          :value="musicState.currentTime"
          aria-label="Playback progress"
          @input="seekTo(Number(($event.target as HTMLInputElement).value))"
        />

        <div class="player-controls">
          <button
            type="button"
            :aria-label="musicModeLabel"
            :title="musicModeLabel"
            @click="toggleMode"
          >
            <AppIcon :name="musicModeIcon" :size="20" />
          </button>
          <button type="button" aria-label="Previous track" @click="previousTrack">
            <AppIcon name="previous" :size="22" />
          </button>
          <button
            class="play-control"
            type="button"
            :aria-label="musicState.playing ? 'Pause' : 'Play'"
            @click="togglePlayback"
          >
            <AppIcon :name="musicState.playing ? 'pause' : 'play'" :size="25" />
          </button>
          <button type="button" aria-label="Next track" @click="nextTrack()">
            <AppIcon name="next" :size="22" />
          </button>
          <button
            type="button"
            aria-label="Playlist"
            :class="{ active: musicState.playlistOpen }"
            @click="musicState.playlistOpen = !musicState.playlistOpen"
          >
            <AppIcon name="material-symbols:queue-music-rounded" :size="21" />
          </button>
        </div>

        <div class="playlist-drawer" :class="{ open: musicState.playlistOpen }">
          <div class="accordion-inner">
            <div class="playlist-shell">
              <div
                class="playlist-content"
                role="listbox"
                aria-label="Playlist"
                aria-multiselectable="false"
              >
                <button
                  v-for="(track, index) in musicPlaylist"
                  :key="track.id"
                  type="button"
                  class="track-list-item"
                  :class="{ 'is-current': index === musicState.currentIndex }"
                  role="option"
                  :aria-selected="index === musicState.currentIndex"
                  :aria-label="`Play ${track.title} - ${track.artist}`"
                  @click="selectTrack(index)"
                >
                  <span class="track-cover-shell">
                    <img :src="track.cover" :alt="track.title" loading="lazy" />
                  </span>
                  <span class="track-list-copy">
                    <strong>{{ track.title }}</strong>
                    <small>{{ track.artist }}</small>
                  </span>
                  <AppIcon
                    v-if="index === musicState.currentIndex && musicState.playing"
                    class="track-now-playing"
                    name="material-symbols:graphic-eq-rounded"
                    :size="18"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Transition>

    <Transition name="toast">
      <div v-if="musicState.showError" class="music-error" role="status">
        <AppIcon name="info" :size="18" />
        <span>{{ musicState.errorMessage }}</span>
        <button type="button" aria-label="Dismiss" @click="musicState.showError = false">
          <AppIcon name="x" :size="16" />
        </button>
      </div>
    </Transition>
  </Teleport>
</template>
