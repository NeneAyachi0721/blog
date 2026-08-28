<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
</script>

<template>
  <div class="not-found-page">
    <section class="not-found-card surface-card">
      <p class="not-found-code" aria-hidden="true">404</p>
      <div class="not-found-icon"><AppIcon name="error" :size="60" /></div>
      <h1>Page Not Found</h1>
      <p>Sorry, the page you visited does not exist or has been moved.</p>

      <div class="not-found-actions">
        <RouterLink class="not-found-home-link" to="/">
          <AppIcon name="home" :size="19" />
          Back to Home
        </RouterLink>
      </div>

      <span class="not-found-decoration not-found-decoration--sad" aria-hidden="true">
        <AppIcon name="sad" :size="36" />
      </span>
      <span class="not-found-decoration not-found-decoration--search" aria-hidden="true">
        <AppIcon name="material-symbols:search-off" :size="36" />
      </span>
    </section>
  </div>
</template>
