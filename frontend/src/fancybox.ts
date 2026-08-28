import type { FancyboxOptions } from '@fancyapps/ui'

const articleImages = '#post-cover, .post-markdown img:not(.image-grid img)'
const imageGrids = '.image-grid [data-fancybox]'
const albumImages = '.album-photo[data-fancybox]'
const diaryImages = '.diary-images a[data-fancybox]'
const allImages = [articleImages, imageGrids, albumImages, diaryImages]
let fancyboxLoader: Promise<typeof import('@fancyapps/ui')> | undefined
let loadedFancybox: typeof import('@fancyapps/ui').Fancybox | undefined

const commonConfig: Partial<FancyboxOptions> = {
  Carousel: {
    infinite: true,
    Lazyload: { preload: 3 },
    Thumbs: { showOnStart: true },
    Toolbar: {
      display: {
        left: ['counter'],
        middle: [
          'zoomIn',
          'zoomOut',
          'toggle1to1',
          'rotateCCW',
          'rotateCW',
          'flipX',
          'flipY',
          'reset',
        ],
        right: ['autoplay', 'fullscreen', 'thumbs', 'close'],
      },
    },
    Zoomable: {
      Panzoom: { maxScale: 3, minScale: 1 },
    },
  },
  dragToClose: true,
  keyboard: {
    Escape: 'close',
    Delete: 'close',
    Backspace: 'close',
    PageUp: 'next',
    PageDown: 'prev',
    ArrowUp: 'next',
    ArrowDown: 'prev',
    ArrowRight: 'next',
    ArrowLeft: 'prev',
  },
}

async function loadFancybox() {
  fancyboxLoader ??= Promise.all([
    import('@fancyapps/ui'),
    import('@fancyapps/ui/dist/fancybox/fancybox.css'),
    import('./fancybox.css'),
  ]).then(([module]) => {
    loadedFancybox = module.Fancybox
    return module
  })
  return (await fancyboxLoader).Fancybox
}

export async function initializeFancybox() {
  if (!document.querySelector(allImages.join(','))) return
  const Fancybox = await loadFancybox()

  for (const selector of allImages) {
    Fancybox.unbind(selector)
  }

  const carousel = commonConfig.Carousel ?? {}
  const lazyload = carousel.Lazyload
  Fancybox.bind(articleImages, {
    ...commonConfig,
    groupAll: true,
    Carousel: {
      ...carousel,
      transition: 'slide',
      Lazyload: {
        ...(typeof lazyload === 'object' ? lazyload : {}),
        preload: 2,
      },
    },
  })

  // Each Markdown grid keeps its own data-fancybox value and therefore its
  // own previous/next sequence, exactly as in Mizuki.
  Fancybox.bind(imageGrids, commonConfig)
  Fancybox.bind(albumImages, commonConfig)
  Fancybox.bind(diaryImages, commonConfig)
}

export function closeFancybox() {
  loadedFancybox?.close()
}
