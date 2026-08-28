import { createSSRApp } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { setTocFromHtml } from './components/toc'
import { aboutContent, posts } from './data/content'
import { createAppRouter } from './router'

export async function render(url: string) {
  const app = createSSRApp(App)
  const router = createAppRouter(createMemoryHistory(import.meta.env.BASE_URL))
  app.use(router)
  await router.push(url)
  await router.isReady()

  const route = router.currentRoute.value
  const routeSlug = Array.isArray(route.params.slug)
    ? route.params.slug.join('/')
    : String(route.params.slug ?? '')
  const normalizedRouteSlug = routeSlug.replace(/^\/+|\/+$/g, '')
  const canonicalSlug =
    typeof route.meta.canonicalSlug === 'string'
      ? route.meta.canonicalSlug
      : normalizedRouteSlug
  const article = posts.find(
    (post) => post.slug === canonicalSlug || post.alias === canonicalSlug,
  )
  setTocFromHtml(
    route.name === 'about'
      ? aboutContent
      : article && !article.encrypted
        ? article.content
        : '',
  )

  return renderToString(app)
}
