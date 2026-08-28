import aboutSource from '../content/about.md?raw'
import draftSource from '../content/draft.md?raw'
import guideSource from '../content/guide.md?raw'
import encryptedPostPayload from '../content/encrypted-post.enc?raw'
import imageGridSource from '../content/image-grid-demo.md?raw'
import markdownExtendedSource from '../content/markdown-extended.md?raw'
import markdownMermaidSource from '../content/markdown-mermaid.md?raw'
import markdownTutorialSource from '../content/markdown-tutorial.md?raw'
import videoSource from '../content/video.md?raw'
import { renderMarkdown } from '../markdown'

export interface Post {
  slug: string
  title: string
  published: string
  updated?: string
  description: string
  homeDescription?: string
  publicDescription?: string
  tags: string[]
  category: string
  words: number
  minutes: number
  pinned?: boolean
  priority?: number
  draft?: boolean
  comment?: boolean
  encrypted?: boolean
  encryptedContent?: string
  passwordHint?: string
  hideHomeContent?: boolean
  alias?: string
  permalink?: string
  author?: string
  sourceLink?: string
  licenseName?: string
  licenseUrl?: string
  image?: string
  cover?: string
  ogImage?: string
  content: string
}

export function postPath(post: Pick<Post, 'slug' | 'alias'>) {
  return `/posts/${post.alias || post.slug}/`
}

export interface Anime {
  title: string
  status: 'watching' | 'completed' | 'planned'
  rating: number
  cover: string
  description: string
  episodes: string
  year: string
  genres: string[]
  studio: string
  link: string
  progress: number
  totalEpisodes: number
  startDate: string
  endDate: string
}

export interface Project {
  id: string
  title: string
  description: string
  image?: string
  category: 'web' | 'mobile' | 'desktop' | 'other'
  techStack: string[]
  status: 'completed' | 'in-progress' | 'planned'
  sourceCode: string
  visitUrl?: string
  startDate: string
  endDate?: string
  featured?: boolean
  tags?: string[]
  showImage?: boolean
}

export interface Device {
  name: string
  image: string
  specs: string
  description: string
  link: string
  category: string
}

export interface Skill {
  id?: string
  name: string
  symbol: string
  icon?: string
  category: 'frontend' | 'backend' | 'database' | 'tools' | 'other'
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'
  experience: string
  color: string
  description: string
  projects?: string[]
}

export interface Friend {
  id: number
  name: string
  image: string
  description: string
  tags: string[]
  url: string
  icon: string
  color: string
}

export interface AITool {
  id: string
  name: string
  description: string
  icon: string
  category:
    | 'chat'
    | 'coding'
    | 'image'
    | 'audio'
    | 'video'
    | 'writing'
    | 'search'
    | 'other'
  frequency: 'daily' | 'weekly' | 'occasional' | 'experimental'
  url?: string
  usage?: string
  tags?: string[]
  color?: string
}

export interface TimelineItem {
  id: string
  title: string
  description: string
  type: 'education' | 'work' | 'project' | 'achievement'
  startDate: string
  endDate?: string
  location?: string
  organization?: string
  position?: string
  skills?: string[]
  achievements?: string[]
  links?: Array<{
    name: string
    url: string
    type: 'project' | 'website' | 'certificate'
  }>
  icon: string
  color: string
  featured?: boolean
}

export interface DiaryEntry {
  id: number | string
  content: string
  date: string
  images?: string[]
  location?: string
  mood?: string
  tags?: string[]
  pinned?: boolean
}

export interface NavItem {
  label: string
  icon: string
  to?: string
  href?: string
}

export interface NavGroup extends NavItem {
  children?: NavItem[]
}

export const bannerImages = [
  '/assets/desktop-banner/1.webp',
  '/assets/desktop-banner/2.webp',
  '/assets/desktop-banner/3.webp',
  '/assets/desktop-banner/4.webp',
]

export const mobileBannerImages = [
  '/assets/mobile-banner/1.webp',
  '/assets/mobile-banner/2.webp',
  '/assets/mobile-banner/3.webp',
  '/assets/mobile-banner/4.webp',
]

export const bannerSubtitles = [
  '特別なことはないけど、君がいると十分です',
  '今でもあなたは私の光',
  '君ってさ、知らないうちに私の毎日になってたよ',
  '君と話すと、なんか毎日がちょっと楽しくなるんだ',
  '今日はなんでもない日。でも、ちょっとだけいい日',
]

const markdownTutorial = renderMarkdown(markdownTutorialSource)
const draftContent = renderMarkdown(draftSource)
const guideContent = renderMarkdown(guideSource)
const extendedContent = renderMarkdown(markdownExtendedSource)
const galleryContent = renderMarkdown(imageGridSource)
const mermaidContent = renderMarkdown(markdownMermaidSource)
const videoContent = renderMarkdown(videoSource)

export const aboutContent = renderMarkdown(aboutSource)

function countBodyWords(source: string) {
  let text = source.replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n)?/, '')
  text = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]+`/g, '')
  const cjkPattern =
    /[\u4e00-\u9fa5\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af\u3000-\u303f\uff00-\uffef]/g
  const cjkCount = text.match(cjkPattern)?.length ?? 0
  const nonCjkWords = text
    .replace(cjkPattern, ' ')
    .split(/\s+/)
    .filter((word) => word.trim().length > 0).length
  return cjkCount + nonCjkWords
}

// Mirrors Mizuki's site-statistics algorithm. The encrypted article's plaintext
// is intentionally not shipped in this client bundle, so its build-time count is retained.
export const siteTotalWords =
  [
    draftSource,
    guideSource,
    imageGridSource,
    markdownExtendedSource,
    markdownMermaidSource,
    markdownTutorialSource,
    videoSource,
  ].reduce((total, source) => total + countBodyWords(source), 0) + 558

export const posts: Post[] = [
  {
    slug: 'markdown-tutorial',
    title: 'Markdown Tutorial',
    published: '2025-01-20',
    description: 'A simple example of a Markdown blog post.',
    tags: ['Markdown', 'Blogging'],
    category: 'Examples',
    words: 1426,
    minutes: 7,
    pinned: true,
    draft: false,
    licenseName: 'Unlicensed',
    author: 'emn178',
    sourceLink: 'https://github.com/emn178/markdown',
    content: markdownTutorial,
  },
  {
    slug: 'encrypted-post',
    title: 'Encrypted Post',
    published: '2024-01-15',
    description: 'This is an article for testing the page encryption feature',
    publicDescription: 'This post is encrypted',
    tags: ['Test', 'Encryption'],
    category: 'Technology',
    words: 469,
    minutes: 2,
    pinned: true,
    encrypted: true,
    encryptedContent: encryptedPostPayload.trim(),
    passwordHint: '123456',
    hideHomeContent: true,
    alias: 'encrypted-example',
    content: '',
  },
  {
    slug: 'image-grid-demo',
    title: 'Image Gallery Grid: Syntax and Complete Examples',
    published: '2026-07-13',
    description:
      'A complete guide to image gallery grid syntax, parameters, cropping, responsive behavior, captions, and lightbox navigation.',
    tags: ['Markdown', 'Gallery', 'Image Grid', 'Demo'],
    category: 'Examples',
    words: 1129,
    minutes: 6,
    draft: false,
    content: galleryContent,
  },
  {
    slug: 'markdown-extended',
    title: 'Markdown Extended Features',
    published: '2024-05-01',
    updated: '2024-11-29',
    description: 'Read more about Markdown features in Mizuki',
    tags: ['Demo', 'Example', 'Markdown', 'Mizuki'],
    category: 'Examples',
    words: 136,
    minutes: 1,
    draft: false,
    image: '',
    content: extendedContent,
  },
  {
    slug: 'guide',
    title: 'Simple Guides for Mizuki',
    published: '2024-04-01',
    description: 'How to use this blog template.',
    tags: ['Mizuki', 'Blogging', 'Customization'],
    category: 'Guides',
    words: 182,
    minutes: 1,
    draft: false,
    image: './cover.webp',
    cover: '/images/posts/guide/cover.webp',
    ogImage: '/_astro/cover.DWJBjMbX_Z9x3zN.jpeg',
    content: guideContent,
  },
  {
    slug: 'markdown-mermaid',
    title: 'Markdown Mermaid',
    published: '2023-10-01',
    description: 'A simple example of a Markdown blog post with Mermaid.',
    tags: ['Markdown', 'Blogging', 'Mermaid'],
    category: 'Examples',
    words: 219,
    minutes: 1,
    pinned: false,
    draft: false,
    content: mermaidContent,
  },
  {
    slug: 'video',
    title: 'Include Video in the Posts',
    published: '2022-08-01',
    description: 'This post demonstrates how to include embedded video in a blog post.',
    tags: ['Example', 'Video'],
    category: 'Examples',
    words: 19,
    minutes: 1,
    draft: false,
    content: videoContent,
  },
  ...(import.meta.env.MODE === 'development'
    ? [
        {
          slug: 'draft',
          title: 'Draft Example',
          published: '2022-07-01',
          description: '',
          homeDescription:
            'This article is currently in a draft state and is not published. Therefore, it will not be visible to the general audience. The content is still a work in progress and may require further editing and review.',
          tags: ['Markdown', 'Blogging', 'Demo'],
          category: 'Examples',
          words: 60,
          minutes: 1,
          draft: true,
          content: draftContent,
        } satisfies Post,
      ]
    : []),
]

export const animeList: Anime[] = [
  {
    title: 'Lycoris Recoil',
    status: 'completed',
    rating: 9.8,
    cover: '/assets/anime/lkls.webp',
    description: "Girl's gunfight",
    episodes: '12 episodes',
    year: '2022',
    genres: ['Action', 'Slice of life'],
    studio: 'A-1 Pictures',
    link: 'https://www.bilibili.com/bangumi/media/md28338623',
    progress: 12,
    totalEpisodes: 12,
    startDate: '2022-07',
    endDate: '2022-09',
  },
  {
    title: 'Yowamushi Pedal',
    status: 'watching',
    rating: 9.5,
    cover: '/assets/anime/rynh.webp',
    description: "Girl's daily life, sweet and healing",
    episodes: '12 episodes',
    year: '2015',
    genres: ['Daily life', 'Healing'],
    studio: 'Nexus',
    link: 'https://www.bilibili.com/bangumi/media/md2590',
    progress: 8,
    totalEpisodes: 12,
    startDate: '2015-07',
    endDate: '2015-09',
  },
  {
    title: 'Asteroid in Love',
    status: 'watching',
    rating: 9.2,
    cover: '/assets/anime/laxxx.webp',
    description: 'Meeting girls among the stars, pure love and healing',
    episodes: '12 episodes',
    year: '2020',
    genres: ['Romance', 'Healing'],
    studio: 'Doga Kobo',
    link: 'https://www.bilibili.com/bangumi/media/md28224128',
    progress: 5,
    totalEpisodes: 12,
    startDate: '2020-01',
    endDate: '2020-03',
  },
  {
    title: 'Is the Order a Rabbit?',
    status: 'planned',
    rating: 9.0,
    cover: '/assets/anime/tz1.webp',
    description: "A group of girls' warm daily life",
    episodes: '12 episodes',
    year: '2014',
    genres: ['Daily life', 'Healing'],
    studio: 'White Fox',
    link: 'https://www.bilibili.com/bangumi/media/md2762',
    progress: 12,
    totalEpisodes: 12,
    startDate: '2014-04',
    endDate: '2014-06',
  },
  {
    title: 'The Secret of the Magic Girl',
    status: 'watching',
    rating: 9.0,
    cover: '/assets/anime/cmmn.webp',
    description: 'Muli, Muli!',
    episodes: '12 episodes',
    year: '2024',
    genres: ['Daily life', 'Healing', 'Magic'],
    studio: 'C2C',
    link: 'https://www.bilibili.com/bangumi/media/md26625039',
    progress: 8,
    totalEpisodes: 12,
    startDate: '2025-07',
    endDate: '2025-10',
  },
]

export const projects: Project[] = [
  {
    id: 'mizuki',
    title: 'Mizuki',
    description:
      'A next-gen Material Design 3 blog theme built with Astro, featuring i18n, dark mode, and responsive design.',
    image: '/assets/projects/mizuki.webp',
    category: 'web',
    techStack: ['Astro', 'TypeScript', 'Tailwind CSS', 'Svelte'],
    status: 'completed',
    sourceCode: 'https://github.com/LyraVoid/Mizuki',
    visitUrl: 'https://mizuki.mysqil.com',
    startDate: '2024-01-01',
    endDate: '2024-06-01',
    featured: true,
    tags: ['Blog', 'Theme', 'Open Source'],
  },
  {
    id: 'folkpatch',
    title: 'FolkPatch',
    description:
      'A kernel-level ROOT solution based on KernelPatch, with polished UI, APM module system, and KPM kernel module support.',
    image: '/assets/projects/folkpatch.webp',
    category: 'mobile',
    techStack: ['Kotlin', 'Rust', 'C++', 'Java'],
    status: 'in-progress',
    sourceCode: 'https://github.com/LyraVoid/FolkPatch',
    visitUrl: 'https://fp.mysqil.com',
    startDate: '2024-03-01',
    featured: true,
    tags: ['Android', 'Root', 'Kernel'],
  },
  {
    id: 'folktool',
    title: 'FolkTool',
    description:
      'A fast ROOT flashing tool for FolkPatch with a graphical interface and automated operations, simplifying the complex flashing process.',
    image: '',
    category: 'desktop',
    techStack: ['Flutter', 'Dart', 'C++', 'CMake'],
    status: 'completed',
    sourceCode: 'https://github.com/LyraVoid/FolkTool',
    startDate: '2026-02-01',
    endDate: '2026-02-28',
    tags: ['Android', 'Tool', 'Desktop'],
    showImage: false,
  },
  {
    id: 'folkadb',
    title: 'FolkADB',
    description:
      'A portable ADB/Fastboot tool written in C, featuring interactive CLI, Tab completion, drag-and-drop module installation, and Shizuku activation.',
    image: '',
    category: 'desktop',
    techStack: ['C'],
    status: 'completed',
    sourceCode: 'https://github.com/LyraVoid/FolkADB',
    startDate: '2025-06-01',
    endDate: '2026-01-01',
    tags: ['Android', 'ADB', 'CLI'],
    showImage: false,
  },
  {
    id: 'folksplash',
    title: 'FolkSplash',
    description:
      'A web-based splash.img visualizer for OPPO/Realme/OnePlus devices, supporting unpack, preview, replace, and repack.',
    image: '',
    category: 'web',
    techStack: ['React', 'TypeScript', 'Vite', 'Material-UI', 'Zustand'],
    status: 'completed',
    sourceCode: 'https://github.com/LyraVoid/FolkSplash',
    visitUrl: 'https://splash.mysqil.com',
    startDate: '2025-09-01',
    endDate: '2025-10-01',
    tags: ['Android', 'Tool', 'Frontend'],
    showImage: false,
  },
]

export const devices: Device[] = [
  {
    name: 'OnePlus 13T',
    image: '/images/device/oneplus13t.webp',
    specs: 'Gray / 16G + 1TB',
    description: 'Flagship performance, Hasselblad imaging, 80W SuperVOOC.',
    link: 'https://www.oneplus.com/cn/13t',
    category: 'OnePlus',
  },
  {
    name: 'GL-MT3000',
    image: '/images/device/mt3000.webp',
    specs: '1000Mbps / 2.5G',
    description: 'Portable WiFi 6 router suitable for business trips and home use.',
    link: 'https://www.gl-inet.cn/products/gl-mt3000/',
    category: 'Router',
  },
]

export const friends: Friend[] = [
  { id: 1, name: 'Astro', image: 'https://avatars.githubusercontent.com/u/44914786?v=4&s=640', icon: 'A', description: 'The web framework for content-driven websites', tags: ['Framework'], url: 'https://github.com/withastro/astro', color: '#ff5d01' },
  { id: 2, name: 'Mizuki Docs', image: 'https://q.qlogo.cn/headimg_dl?dst_uin=3231515355&spec=640&img_type=jpg', icon: 'M', description: 'Mizuki User Manual', tags: ['Docs'], url: 'https://docs.mizuki.mysqil.com', color: '#8d7adf' },
  { id: 3, name: 'Vercel', image: 'https://avatars.githubusercontent.com/u/14985020?v=4&s=640', icon: '▲', description: 'Develop. Preview. Ship.', tags: ['Hosting', 'Cloud'], url: 'https://vercel.com', color: '#222' },
  { id: 4, name: 'Tailwind CSS', image: 'https://avatars.githubusercontent.com/u/67109815?v=4&s=640', icon: '≈', description: 'A utility-first CSS framework for rapidly building custom designs', tags: ['CSS', 'Framework'], url: 'https://tailwindcss.com', color: '#06b6d4' },
  { id: 5, name: 'TypeScript', image: 'https://avatars.githubusercontent.com/u/6154722?v=4&s=640', icon: 'TS', description: 'TypeScript is JavaScript with syntax for types', tags: ['Language', 'JavaScript'], url: 'https://www.typescriptlang.org', color: '#3178c6' },
  { id: 6, name: 'React', image: 'https://avatars.githubusercontent.com/u/6412038?v=4&s=640', icon: 'R', description: 'A JavaScript library for building user interfaces', tags: ['Framework', 'JavaScript'], url: 'https://reactjs.org', color: '#61dafb' },
  { id: 7, name: 'GitHub', image: 'https://avatars.githubusercontent.com/u/9919?v=4&s=640', icon: 'GH', description: 'Where the world builds software', tags: ['Development', 'Platform'], url: 'https://github.com', color: '#181717' },
  { id: 8, name: 'MDN Web Docs', image: 'https://avatars.githubusercontent.com/u/7565578?v=4&s=640', icon: 'MDN', description: "The web's most comprehensive resource for web developers", tags: ['Docs', 'Reference'], url: 'https://developer.mozilla.org', color: '#1b1b1b' },
]

export const diaryEntries: DiaryEntry[] = [
  {
    id: 1,
    content: 'The falling speed of cherry blossoms is five centimeters per second!',
    date: '2025-01-15T10:30:00Z',
    images: ['/images/diary/sakura.jpg', '/images/diary/1.webp'],
  },
]

export const aiTools = [
  {
    id: 'example-chat',
    name: 'Example Chat AI',
    description: 'A conversational AI assistant for writing and reasoning.',
    icon: 'material-symbols:smart-toy',
    category: 'chat',
    frequency: 'daily',
    url: 'https://example.com',
    usage: 'Daily: writing, brainstorming',
    tags: ['Chat'],
    color: '#C97758',
  },
  {
    id: 'example-coding',
    name: 'Example Coding AI',
    description: 'An AI-powered code completion and review tool.',
    icon: 'material-symbols:code',
    category: 'coding',
    frequency: 'weekly',
    url: 'https://example.com',
    usage: 'Weekly: code review, refactoring',
    tags: ['Coding'],
    color: '#10A37F',
  },
  {
    id: 'example-image',
    name: 'Example Image AI',
    description: 'An AI image generation tool for creating illustrations.',
    icon: 'material-symbols:image',
    category: 'image',
    frequency: 'occasional',
    url: 'https://example.com',
    usage: undefined,
    tags: ['Image'],
    color: '#1A73E8',
  },
] satisfies AITool[]

export const skills: Skill[] = [
  { name: "JavaScript", symbol: "JS", category: "frontend", level: "Advanced", experience: "3y 6m", color: "#F7DF1E", description: "Modern JavaScript development, including ES6+ syntax, asynchronous programming, and modular development." },
  { name: "TypeScript", symbol: "TS", category: "frontend", level: "Advanced", experience: "2y 8m", color: "#3178C6", description: "A type-safe superset of JavaScript that enhances code quality and development efficiency." },
  { name: "React", symbol: "R", category: "frontend", level: "Advanced", experience: "2y 10m", color: "#61DAFB", description: "A JavaScript library for building user interfaces, including Hooks, Context, and state management." },
  { name: "Vue.js", symbol: "V", category: "frontend", level: "Intermediate", experience: "1y 8m", color: "#4FC08D", description: "A progressive JavaScript framework that is easy to learn and use, suitable for rapid development." },
  { name: "Angular", symbol: "A", category: "frontend", level: "Beginner", experience: "9m", color: "#DD0031", description: "An enterprise-level frontend framework developed by Google, a complete single-page application solution." },
  { name: "Next.js", symbol: "Nx", category: "frontend", level: "Intermediate", experience: "1y 4m", color: "#616161", description: "A production-level React framework supporting SSR, SSG, and full-stack development." },
  { name: "Nuxt.js", symbol: "Nu", category: "frontend", level: "Beginner", experience: "6m", color: "#00DC82", description: "An intuitive Vue.js framework supporting server-side rendering and static site generation." },
  { name: "Astro", symbol: "A", category: "frontend", level: "Advanced", experience: "1y 2m", color: "#FF5D01", description: "A modern static site generator supporting multi-framework integration and excellent performance." },
  { name: "Tailwind CSS", symbol: "Tw", category: "frontend", level: "Advanced", experience: "2y", color: "#06B6D4", description: "A utility-first CSS framework for rapidly building modern user interfaces." },
  { name: "Sass/SCSS", symbol: "Sa", category: "frontend", level: "Intermediate", experience: "2y 3m", color: "#CF649A", description: "A CSS preprocessor providing advanced features like variables, nesting, and mixins." },
  { name: "Webpack", symbol: "W", category: "frontend", level: "Intermediate", experience: "1y 10m", color: "#8DD6F9", description: "A static module bundler for modern JavaScript applications." },
  { name: "Vite", symbol: "Vt", category: "frontend", level: "Intermediate", experience: "1y 2m", color: "#646CFF", description: "Next-generation frontend build tool with fast cold starts and hot updates." },
  { name: "Node.js", symbol: "N", category: "backend", level: "Intermediate", experience: "2y 3m", color: "#339933", description: "A JavaScript runtime based on Chrome V8 engine, used for server-side development." },
  { name: "Python", symbol: "Py", category: "backend", level: "Intermediate", experience: "1y 10m", color: "#3776AB", description: "A general-purpose programming language suitable for web development, data analysis, machine learning, and more." },
  { name: "Java", symbol: "J", category: "backend", level: "Intermediate", experience: "2y", color: "#ED8B00", description: "A mainstream programming language for enterprise application development, cross-platform and object-oriented." },
  { name: "C#", symbol: "C#", category: "backend", level: "Intermediate", experience: "1y 6m", color: "#239120", description: "A modern object-oriented programming language developed by Microsoft, suitable for the .NET ecosystem." },
  { name: "Go", symbol: "Go", category: "backend", level: "Beginner", experience: "8m", color: "#00ADD8", description: "An efficient programming language developed by Google, suitable for cloud-native and microservices development." },
  { name: "Rust", symbol: "Rs", category: "backend", level: "Beginner", experience: "6m", color: "#CE422B", description: "A systems programming language focusing on safety, speed, and concurrency, with no garbage collector." },
  { name: "C++", symbol: "C++", category: "backend", level: "Intermediate", experience: "1y 4m", color: "#00599C", description: "A high-performance systems programming language widely used in game development, system software, and embedded development." },
  { name: "C", symbol: "C", category: "backend", level: "Intermediate", experience: "1y 2m", color: "#A8B9CC", description: "A low-level systems programming language, the foundation for operating systems and embedded systems development." },
  { name: "Kotlin", symbol: "Kt", category: "backend", level: "Beginner", experience: "8m", color: "#7F52FF", description: "A modern programming language developed by JetBrains, fully compatible with Java, the preferred choice for Android development." },
  { name: "Swift", symbol: "Sw", category: "backend", level: "Beginner", experience: "6m", color: "#FA7343", description: "A modern programming language developed by Apple for iOS, macOS, watchOS, and tvOS development." },
  { name: "Ruby", symbol: "Rb", category: "backend", level: "Beginner", experience: "4m", color: "#CC342D", description: "A dynamic, open-source programming language focusing on simplicity and productivity, the foundation of the Rails framework." },
  { name: "PHP", symbol: "PHP", category: "backend", level: "Intermediate", experience: "1y 6m", color: "#777BB4", description: "A widely-used server-side scripting language, particularly suitable for web development." },
  { name: "Express.js", symbol: "Ex", category: "backend", level: "Intermediate", experience: "1y 8m", color: "#616161", description: "A fast, minimalist Node.js web application framework." },
  { name: "Spring Boot", symbol: "Sp", category: "backend", level: "Intermediate", experience: "1y 4m", color: "#6DB33F", description: "The most popular enterprise application development framework in the Java ecosystem." },
  { name: "Django", symbol: "Dj", category: "backend", level: "Beginner", experience: "6m", color: "#092E20", description: "A high-level Python web framework with rapid development and clean, pragmatic design." },
  { name: "MySQL", symbol: "My", category: "database", level: "Advanced", experience: "2y 6m", color: "#4479A1", description: "The world's most popular open-source relational database management system, widely used in web applications." },
  { name: "PostgreSQL", symbol: "Pg", category: "database", level: "Intermediate", experience: "1y 5m", color: "#336791", description: "A powerful open-source relational database management system." },
  { name: "Redis", symbol: "R", category: "database", level: "Intermediate", experience: "1y 3m", color: "#DC382D", description: "A high-performance in-memory data structure store, used as a database, cache, and message broker." },
  { name: "MongoDB", symbol: "Mg", category: "database", level: "Intermediate", experience: "1y 2m", color: "#47A248", description: "A document-oriented NoSQL database with a flexible data model." },
  { name: "SQLite", symbol: "Sq", category: "database", level: "Intermediate", experience: "1y 8m", color: "#003B57", description: "A lightweight embedded relational database, suitable for mobile applications and small projects." },
  { name: "Firebase", symbol: "Fb", category: "database", level: "Intermediate", experience: "10m", color: "#FFCA28", description: "Google's mobile and web application development platform providing real-time database and authentication services." },
  { name: "Git", symbol: "G", category: "tools", level: "Advanced", experience: "3y", color: "#F05032", description: "A distributed version control system, an essential tool for code management and team collaboration." },
  { name: "VS Code", symbol: "</>", category: "tools", level: "Expert", experience: "3y 6m", color: "#007ACC", description: "A lightweight but powerful code editor with a rich plugin ecosystem." },
  { name: "WebStorm", symbol: "WS", category: "tools", level: "Advanced", experience: "2y", color: "#00CDD7", description: "A professional JavaScript and web development IDE developed by JetBrains with intelligent code assistance." },
  { name: "IntelliJ IDEA", symbol: "IJ", category: "tools", level: "Intermediate", experience: "1y 8m", color: "#616161", description: "JetBrains flagship IDE, the preferred tool for Java development with powerful intelligent coding assistance." },
  { name: "PyCharm", symbol: "Py", category: "tools", level: "Intermediate", experience: "1y 4m", color: "#21D789", description: "A professional Python IDE by JetBrains providing intelligent code analysis and debugging features." },
  { name: "Rider", symbol: "Rd", category: "tools", level: "Beginner", experience: "8m", color: "#616161", description: "A cross-platform .NET IDE by JetBrains supporting development in C#, VB.NET, F#, and other languages." },
  { name: "GoLand", symbol: "Go", category: "tools", level: "Beginner", experience: "6m", color: "#3D7BF7", description: "A professional Go language IDE by JetBrains providing intelligent coding assistance and debugging tools." },
  { name: "Docker", symbol: "D", category: "tools", level: "Intermediate", experience: "1y", color: "#2496ED", description: "A containerization platform that simplifies application deployment and environment management." },
  { name: "Kubernetes", symbol: "K8s", category: "tools", level: "Beginner", experience: "4m", color: "#326CE5", description: "A container orchestration platform for automating deployment, scaling, and management of containerized applications." },
  { name: "Nginx", symbol: "Nx", category: "tools", level: "Intermediate", experience: "1y 2m", color: "#009639", description: "A high-performance web server and reverse proxy server." },
  { name: "Apache HTTP Server", symbol: "Ap", category: "tools", level: "Intermediate", experience: "1y 6m", color: "#D22128", description: "The world's most popular web server software, a stable and reliable HTTP server." },
  { name: "OpenResty", symbol: "OR", category: "tools", level: "Beginner", experience: "8m", color: "#00A693", description: "A high-performance web platform based on Nginx and LuaJIT, supporting dynamic web application development." },
  { name: "Apache Tomcat", symbol: "Tc", category: "tools", level: "Intermediate", experience: "1y 4m", color: "#F8DC75", description: "A Java Servlet container and web server, the standard deployment environment for Java web applications." },
  { name: "AWS", symbol: "AWS", category: "tools", level: "Intermediate", experience: "1y", color: "#FF9900", description: "Amazon's cloud platform providing comprehensive cloud computing solutions." },
  { name: "Linux", symbol: "Lx", category: "tools", level: "Intermediate", experience: "2y", color: "#FCC624", description: "An open-source operating system, the preferred choice for server deployment and development environments." },
  { name: "Postman", symbol: "Pm", category: "tools", level: "Intermediate", experience: "1y 8m", color: "#FF6C37", description: "An API development and testing tool that simplifies API design, testing, and documentation." },
  { name: "Figma", symbol: "F", category: "tools", level: "Intermediate", experience: "1y 6m", color: "#F24E1E", description: "A collaborative interface design tool for UI/UX design and prototyping." },
  { name: "Photoshop", symbol: "Ps", category: "tools", level: "Intermediate", experience: "2y 6m", color: "#31A8FF", description: "Professional image editing and design software." },
  { name: "GraphQL", symbol: "GQL", category: "other", level: "Beginner", experience: "6m", color: "#E10098", description: "An API query language and runtime providing a more efficient, powerful, and flexible way to fetch data." },
  { name: "Elasticsearch", symbol: "ES", category: "other", level: "Beginner", experience: "4m", color: "#005571", description: "A distributed search and analytics engine used for full-text search and data analysis." },
  { name: "Jest", symbol: "Jt", category: "other", level: "Intermediate", experience: "1y 2m", color: "#C21325", description: "A JavaScript testing framework focused on simplicity and ease of use." },
  { name: "Cypress", symbol: "Cy", category: "other", level: "Beginner", experience: "8m", color: "#17202C", description: "A modern end-to-end testing framework for web applications." },
]

export const timeline: TimelineItem[] = [
  {
    id: 'current-study',
    title: 'Studying Computer Science and Technology',
    description:
      'Currently studying Computer Science and Technology, focusing on web development and software engineering.',
    type: 'education',
    startDate: '2022-09-01',
    location: 'Beijing',
    organization: 'Beijing Institute of Technology',
    skills: ['Java', 'Python', 'JavaScript', 'HTML/CSS', 'MySQL'],
    achievements: [
      'Current GPA: 3.6/4.0',
      'Completed data structures and algorithms course project',
      'Participated in multiple course project developments',
    ],
    icon: 'material-symbols:school',
    color: '#059669',
    featured: true,
  },
  {
    id: 'mizuki-blog-project',
    title: 'Mizuki Personal Blog Project',
    description:
      'A personal blog website developed using the Astro framework as a practical project for learning frontend technologies.',
    type: 'project',
    startDate: '2024-06-01',
    endDate: '2024-08-01',
    skills: ['Astro', 'TypeScript', 'Tailwind CSS', 'Git'],
    achievements: [
      'Mastered modern frontend development tech stack',
      'Learned responsive design and user experience optimization',
      'Completed the full process from design to deployment',
    ],
    links: [
      {
        name: 'GitHub Repository',
        url: 'https://github.com/example/mizuki-blog',
        type: 'project',
      },
      {
        name: 'Live Demo',
        url: 'https://mizuki-demo.example.com',
        type: 'website',
      },
    ],
    icon: 'material-symbols:code',
    color: '#7C3AED',
    featured: true,
  },
  {
    id: 'summer-internship-2024',
    title: 'Frontend Development Intern',
    description:
      'Summer internship at an internet company, participating in frontend development of web applications.',
    type: 'work',
    startDate: '2024-07-01',
    endDate: '2024-08-31',
    location: 'Beijing',
    organization: 'TechStart Internet Company',
    position: 'Frontend Development Intern',
    skills: ['React', 'JavaScript', 'CSS3', 'Git', 'Figma'],
    achievements: [
      'Completed user interface component development',
      'Learned team collaboration and code standards',
      'Received outstanding internship performance certificate',
    ],
    icon: 'material-symbols:work',
    color: '#DC2626',
    featured: true,
  },
  {
    id: 'web-development-course',
    title: 'Completed Web Development Online Course',
    description:
      'Completed a full-stack web development online course, systematically learning frontend and backend development technologies.',
    type: 'achievement',
    startDate: '2024-01-15',
    endDate: '2024-05-30',
    organization: 'Mooc Website',
    skills: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'Express'],
    achievements: [
      'Received course completion certificate',
      'Completed 5 practical projects',
      'Mastered full-stack development fundamentals',
    ],
    links: [
      {
        name: 'Course Certificate',
        url: 'https://certificates.example.com/web-dev',
        type: 'certificate',
      },
    ],
    icon: 'material-symbols:verified',
    color: '#059669',
  },
  {
    id: 'student-management-system',
    title: 'Student Management System Course Project',
    description:
      'Final project for the database course, developed a complete student information management system.',
    type: 'project',
    startDate: '2023-11-01',
    endDate: '2023-12-15',
    skills: ['Java', 'MySQL', 'Swing', 'JDBC'],
    achievements: [
      'Received excellent course project grade',
      'Implemented complete CRUD functionality',
      'Learned database design and optimization',
    ],
    icon: 'material-symbols:database',
    color: '#EA580C',
  },
  {
    id: 'programming-contest',
    title: 'University Programming Contest',
    description:
      'Participated in a programming contest held by the university, improving algorithm and programming skills.',
    type: 'achievement',
    startDate: '2023-10-20',
    location: 'Beijing Institute of Technology',
    organization: 'School of Computer Science',
    skills: ['C++', 'Algorithms', 'Data Structures'],
    achievements: [
      'Won third prize in university contest',
      'Improved algorithmic thinking ability',
      'Strengthened programming fundamentals',
    ],
    icon: 'material-symbols:emoji-events',
    color: '#7C3AED',
  },
  {
    id: 'part-time-tutor',
    title: 'Part-time Programming Tutor',
    description:
      'Provided programming tutoring for high school students, helping them learn Python basics.',
    type: 'work',
    startDate: '2023-09-01',
    endDate: '2024-01-31',
    position: 'Programming Tutor',
    skills: ['Python', 'Teaching', 'Communication'],
    achievements: [
      'Helped 3 students master Python basics',
      'Improved expression and communication skills',
      'Gained teaching experience',
    ],
    icon: 'material-symbols:school',
    color: '#059669',
  },
  {
    id: 'high-school-graduation',
    title: 'High School Graduation',
    description:
      'Graduated from high school with excellent grades and was admitted to the Computer Science and Technology program at Beijing Institute of Technology.',
    type: 'education',
    startDate: '2019-09-01',
    endDate: '2022-06-30',
    location: 'Jinan, Shandong',
    organization: 'No.1 High School of Jinan',
    achievements: [
      'College entrance exam score: 620',
      'Received municipal model student award',
      'Won provincial second prize in math competition',
    ],
    icon: 'material-symbols:school',
    color: '#2563EB',
  },
  {
    id: 'first-programming-experience',
    title: 'First Programming Experience',
    description:
      'First encountered programming in high school IT class, started learning Python basic syntax.',
    type: 'education',
    startDate: '2021-03-01',
    skills: ['Python', 'Basic Programming Concepts'],
    achievements: [
      'Completed first "Hello World" program',
      'Learned basic loops and conditional statements',
      'Developed interest in programming',
    ],
    icon: 'material-symbols:code',
    color: '#7C3AED',
  },
]

export const musicTracks = [
  { title: 'ルカルカ★ナイトフィーバー', artist: 'Pastel＊Palettes', cover: '/assets/music/cover/cl.webp', url: '/assets/music/url/cl.mp3' },
  { title: 'Scarlet', artist: 'DAZBEE', cover: '/assets/music/cover/dazbee.webp', url: '/assets/music/url/dazbee.mp3' },
  { title: 'ひとりぼっち', artist: 'Hitori', cover: '/assets/music/cover/hitori.webp', url: '/assets/music/url/hitori.mp3' },
  { title: '夏の余韻', artist: 'XRYX', cover: '/assets/music/cover/xryx.webp', url: '/assets/music/url/xryx.mp3' },
]

export const navGroups: NavGroup[] = [
  { label: 'Home', icon: 'home', to: '/' },
  { label: 'Archive', icon: 'archive', to: '/archive/' },
  {
    label: 'Links',
    icon: 'link',
    children: [
      { label: 'GitHub', icon: 'github', href: 'https://github.com/LyraVoid/Mizuki' },
      { label: 'Bilibili', icon: 'bilibili', href: 'https://space.bilibili.com/701864046' },
      { label: 'Gitee', icon: 'git-brand', href: 'https://gitee.com/matsuzakayuki/Mizuki' },
    ],
  },
  {
    label: 'My',
    icon: 'user',
    children: [
      { label: 'Anime', icon: 'film', to: '/anime/' },
      { label: 'Diary', icon: 'book', to: '/diary/' },
      { label: 'Albums', icon: 'image', to: '/albums/' },
      { label: 'My Devices', icon: 'device', to: '/devices/' },
    ],
  },
  {
    label: 'About',
    icon: 'info',
    children: [
      { label: 'About', icon: 'user', to: '/about/' },
      { label: 'Friends', icon: 'users', to: '/friends/' },
    ],
  },
  {
    label: 'Others',
    icon: 'more',
    children: [
      { label: 'Projects', icon: 'material-symbols:work', to: '/projects/' },
      { label: 'Skills', icon: 'material-symbols:psychology', to: '/skills/' },
      { label: 'AI Tools I Use', icon: 'material-symbols:smart-toy', to: '/ai-tools/' },
      { label: 'Timeline', icon: 'timeline', to: '/timeline/' },
    ],
  },
]

const unsortedCategoryCounts = posts.reduce<Record<string, number>>((result, post) => {
  const category = post.category.trim() || 'Uncategorized'
  result[category] = (result[category] || 0) + 1
  return result
}, {})

export const categoryCounts = Object.fromEntries(
  Object.entries(unsortedCategoryCounts).sort(([left], [right]) =>
    left.toLocaleLowerCase().localeCompare(right.toLocaleLowerCase()),
  ),
)

const unsortedTagCounts = posts.reduce<Record<string, number>>((result, post) => {
  post.tags.forEach((tag) => {
    result[tag] = (result[tag] || 0) + 1
  })
  return result
}, {})

export const tagCounts = Object.fromEntries(
  Object.entries(unsortedTagCounts).sort(([left], [right]) =>
    left.toLocaleLowerCase().localeCompare(right.toLocaleLowerCase()),
  ),
)
