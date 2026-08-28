import {
  createMemoryHistory,
  createRouter,
  createWebHistory,
  type RouterHistory,
} from 'vue-router'
import AboutPage from './pages/AboutPage.vue'
import AIToolsPage from './pages/AIToolsPage.vue'
import AlbumPage from './pages/AlbumPage.vue'
import AnimePage from './pages/AnimePage.vue'
import ArchivePage from './pages/ArchivePage.vue'
import DevicesPage from './pages/DevicesPage.vue'
import DiaryPage from './pages/DiaryPage.vue'
import FeedPage from './pages/FeedPage.vue'
import FriendsPage from './pages/FriendsPage.vue'
import GalleryPage from './pages/GalleryPage.vue'
import HomePage from './pages/HomePage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import PostPage from './pages/PostPage.vue'
import ProjectsPage from './pages/ProjectsPage.vue'
import SkillsPage from './pages/SkillsPage.vue'
import TimelinePage from './pages/TimelinePage.vue'

export function createAppRouter(
  history: RouterHistory =
    typeof window === 'undefined'
      ? createMemoryHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
) {
  const router = createRouter({
  history,
  strict: true,
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/archive/', name: 'archive', component: ArchivePage, meta: { title: 'Archive' } },
    { path: '/about/', name: 'about', component: AboutPage, meta: { title: 'About' } },
    { path: '/friends/', name: 'friends', component: FriendsPage, meta: { title: 'Friends' } },
    { path: '/anime/', name: 'anime', component: AnimePage, meta: { title: 'Anime' } },
    { path: '/diary/', name: 'diary', component: DiaryPage, meta: { title: 'Diary' } },
    { path: '/albums/', name: 'albums', component: GalleryPage, meta: { title: 'Albums' } },
    { path: '/albums/:id/', name: 'album', component: AlbumPage, props: true, meta: { title: 'Album' } },
    { path: '/devices/', name: 'devices', component: DevicesPage, meta: { title: 'My Devices' } },
    { path: '/projects/', name: 'projects', component: ProjectsPage, meta: { title: 'Projects' } },
    { path: '/skills/', name: 'skills', component: SkillsPage, meta: { title: 'Skills' } },
    { path: '/timeline/', name: 'timeline', component: TimelinePage, meta: { title: 'Timeline' } },
    {
      path: '/ai-tools/',
      name: 'ai-tools',
      component: AIToolsPage,
      meta: { title: 'AI Tools I Use' },
    },
    {
      path: '/rss/',
      name: 'rss',
      component: FeedPage,
      meta: { title: 'RSS Feed', feedType: 'RSS' },
    },
    {
      path: '/atom/',
      name: 'atom',
      component: FeedPage,
      meta: { title: 'Atom Feed', feedType: 'Atom' },
    },
    {
      path: '/posts/encrypted-example/',
      name: 'post-encrypted-example',
      component: PostPage,
      meta: { title: 'Article', canonicalSlug: 'encrypted-post' },
    },
    { path: '/posts/:slug(.*)/', name: 'post', component: PostPage, meta: { title: 'Article' } },
    { path: '/404/', name: '404', component: NotFoundPage, meta: { title: '404' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage, meta: { title: '404' } },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 92, behavior: 'smooth' }
    return { top: 0 }
  },
  })

  return router
}

export const router = createAppRouter()
