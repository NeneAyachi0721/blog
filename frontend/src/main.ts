import { createApp, nextTick } from 'vue'
import 'katex/dist/katex.min.css'
import './style.css'
import './font-parity.css'
import './style-parity.css'
import App from './App.vue'
import { closeFancybox, initializeFancybox } from './fancybox'
import { router } from './router'

createApp(App).use(router).mount('#app')
void initializeFancybox()

router.beforeEach(() => {
  closeFancybox()
})

router.afterEach(() => {
  void nextTick().then(() => {
    document.dispatchEvent(new Event('mizuki:page:view'))
    return initializeFancybox()
  })
})
