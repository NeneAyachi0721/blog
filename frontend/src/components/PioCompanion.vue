<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const frame = ref<HTMLIFrameElement | null>(null)
const loaded = ref(false)
const frameHeight = ref(600)
const showFrame = ref(typeof window !== 'undefined' && window.innerWidth > 768)
let mediaQuery: MediaQueryList | undefined

const widgetConfig = {
  model: {
    path: '/pio/models/NOIR/noir.model3.json',
    tips: {
      welcomeMessage: ['Welcome to Mizuki Website!'],
      messages: [
        'What are you doing?',
        'Stop touching me!',
        'HENTAI!',
        "Don't bully me like that!",
      ],
    },
  },
  position: 'bottom-left',
  size: 280,
  transitionDuration: 1500,
  transitionType: 'slide',
  _hideAbout: false,
}

function initialize() {
  frame.value?.contentWindow?.postMessage(
    { type: 'l2d-init', config: widgetConfig },
    '*',
  )
}

function handleMessage(event: MessageEvent) {
  if (event.source !== frame.value?.contentWindow) return

  if (event.data?.type === 'l2d-loaded') {
    frameHeight.value = Number(event.data.contentHeight) || 500
    loaded.value = true
  } else if (event.data?.type === 'l2d-action') {
    if (event.data.action === 'home') void router.push('/')
    if (event.data.action === 'scrollToTop') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
}

function handleViewport(event: MediaQueryListEvent) {
  showFrame.value = !event.matches
}

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 768px)')
  showFrame.value = !mediaQuery.matches
  mediaQuery.addEventListener('change', handleViewport)
  window.addEventListener('message', handleMessage)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', handleViewport)
  window.removeEventListener('message', handleMessage)
})
</script>

<template>
  <iframe
    v-show="showFrame"
    ref="frame"
    class="pio-frame"
    :class="{ loaded }"
    :style="{ height: `${frameHeight}px` }"
    src="/pio/live2d-host.html"
    title="Mizuki Live2D companion"
    allowtransparency="true"
    @load="initialize"
  ></iframe>
</template>
