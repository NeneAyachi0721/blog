<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import { devices } from '../data/content'

const categories = Array.from(new Set(devices.map((device) => device.category)))
const selectedCategory = ref(categories[0] ?? '')

const visibleDevices = computed(() =>
  devices.filter((device) => device.category === selectedCategory.value),
)
</script>

<template>
  <div class="page-view devices-page">
    <PageHeader
      title="My Devices"
      subtitle="Here are the devices I use in my daily life"
    />

    <section class="surface-card filter-panel devices-filter-panel" aria-label="Device filters">
      <div class="filter-tabs device-category-tabs">
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          class="filter-chip"
          :class="{ active: selectedCategory === category }"
          :aria-pressed="selectedCategory === category"
          @click="selectedCategory = category"
        >
          <span>{{ category }}</span>
        </button>
      </div>
    </section>

    <section class="devices-results" aria-live="polite">
      <TransitionGroup v-if="visibleDevices.length" name="card-list" tag="div" class="devices-grid">
        <a
          v-for="device in visibleDevices"
          :key="device.name"
          class="surface-card device-card"
          :href="device.link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div class="device-image">
            <img :src="device.image" :alt="device.name" loading="lazy" />
          </div>

          <div class="device-card-body">
            <header>
              <h3>{{ device.name }}</h3>
              <AppIcon name="device-external" :size="20" :stroke-width="2" />
            </header>

            <p class="device-specs">
              <AppIcon name="device-settings" :size="16" :stroke-width="2" />
              <span>{{ device.specs }}</span>
            </p>
            <p class="device-description">{{ device.description }}</p>

            <span class="device-link">
              View Details
              <AppIcon name="device-arrow" :size="20" :stroke-width="2" />
            </span>
          </div>
        </a>
      </TransitionGroup>

      <div v-else class="surface-card empty-state">
        <AppIcon name="device" :size="38" />
        <h2>No devices found</h2>
      </div>
    </section>
  </div>
</template>
