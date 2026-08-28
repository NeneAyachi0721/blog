<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="site-footer">
    <p>
      © {{ new Date().getFullYear() }} まつざか ゆき. All Rights Reserved. /
      <RouterLink to="/rss/">RSS</RouterLink> /
      <RouterLink to="/atom/">Atom</RouterLink> /
      <a href="/sitemap-index.xml" target="_blank" rel="noopener noreferrer">Sitemap</a>
    </p>
    <p>
      Powered by
      <a href="https://astro.build" target="_blank" rel="noopener noreferrer">Astro</a> &
      <a href="https://github.com/LyraVoid/Mizuki" target="_blank" rel="noopener noreferrer">Mizuki</a>
      Version
      <a href="https://github.com/LyraVoid/Mizuki" target="_blank" rel="noopener noreferrer">9.0</a>
    </p>
  </footer>
</template>
