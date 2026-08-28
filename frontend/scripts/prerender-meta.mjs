import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const SITE_URL = 'https://mizuki.mysqil.com/'
const DEFAULT_IMAGE = `${SITE_URL}assets/desktop-banner/1.webp`
const AUTHOR = 'まつざか ゆき'
const rootDirectory = dirname(dirname(fileURLToPath(import.meta.url)))
const distDirectory = join(rootDirectory, 'dist')
const rootEntryPath = join(distDirectory, 'index.html')
const albumManifest = JSON.parse(
  await readFile(join(rootDirectory, 'src', 'generated', 'albums-manifest.json'), 'utf8'),
)
const albumPages = albumManifest.albums.map((album) => ({
  path: `/albums/${album.id}/`,
  title: `${album.title} - Mizuki`,
  description: album.description || album.title,
  image: /^https?:\/\//.test(album.cover)
    ? album.cover
    : new URL(album.cover.replace(/^\/+/, ''), SITE_URL).href,
}))

const pages = [
  { path: '/', title: 'Mizuki - One demo website', description: 'Mizuki - One demo website' },
  { path: '/about/', title: 'About - Mizuki', description: 'About - Mizuki' },
  { path: '/ai-tools/', title: 'AI Tools I Use - Mizuki', description: 'AI assistants and services that are part of my daily workflow' },
  { path: '/albums/', title: 'Albums - Mizuki', description: 'Record beautiful moments in life' },
  ...albumPages,
  { path: '/anime/', title: 'Anime - Mizuki', description: 'Record my anime journey' },
  { path: '/archive/', title: 'Archive - Mizuki', description: 'Archive - Mizuki' },
  { path: '/atom/', title: 'Atom Feed - Mizuki', description: 'Atom Feed - Mizuki' },
  { path: '/devices/', title: 'My Devices - Mizuki', description: 'My Devices - Mizuki' },
  { path: '/diary/', title: 'Diary - Mizuki', description: 'Share life, anytime, anywhere' },
  { path: '/friends/', title: 'Friends - Mizuki', description: 'Friends' },
  { path: '/projects/', title: 'Projects - Mizuki', description: 'My development project portfolio' },
  { path: '/rss/', title: 'RSS Feed - Mizuki', description: 'RSS Feed - Mizuki' },
  { path: '/skills/', title: 'Skills - Mizuki', description: 'My technical skills and expertise' },
  { path: '/timeline/', title: 'Timeline - Mizuki', description: 'My growth journey and important milestones' },
  {
    path: '/posts/markdown-tutorial/',
    title: 'Markdown Tutorial - Mizuki',
    description: 'A simple example of a Markdown blog post.',
    article: {
      headline: 'Markdown Tutorial',
      keywords: ['Markdown', 'Blogging'],
      datePublished: '2025-01-20',
    },
  },
  {
    path: '/posts/encrypted-example/',
    title: 'Encrypted Post - Mizuki',
    description: 'This post is encrypted',
    article: {
      headline: 'Encrypted Post',
      keywords: ['Test', 'Encryption'],
      datePublished: '2024-01-15',
    },
  },
  {
    path: '/posts/encrypted-post/',
    title: 'Encrypted Post - Mizuki',
    description: 'This post is encrypted',
    article: {
      headline: 'Encrypted Post',
      keywords: ['Test', 'Encryption'],
      datePublished: '2024-01-15',
    },
  },
  {
    path: '/posts/guide/',
    title: 'Simple Guides for Mizuki - Mizuki',
    description: 'How to use this blog template.',
    image: `${SITE_URL}_astro/cover.DWJBjMbX_Z9x3zN.jpeg`,
    article: {
      headline: 'Simple Guides for Mizuki',
      keywords: ['Mizuki', 'Blogging', 'Customization'],
      datePublished: '2024-04-01',
    },
  },
  {
    path: '/posts/image-grid-demo/',
    title: 'Image Gallery Grid: Syntax and Complete Examples - Mizuki',
    description: 'A complete guide to image gallery grid syntax, parameters, cropping, responsive behavior, captions, and lightbox navigation.',
    article: {
      headline: 'Image Gallery Grid: Syntax and Complete Examples',
      keywords: ['Markdown', 'Gallery', 'Image Grid', 'Demo'],
      datePublished: '2026-07-13',
    },
  },
  {
    path: '/posts/markdown-extended/',
    title: 'Markdown Extended Features - Mizuki',
    description: 'Read more about Markdown features in Mizuki',
    article: {
      headline: 'Markdown Extended Features',
      keywords: ['Demo', 'Example', 'Markdown', 'Mizuki'],
      datePublished: '2024-05-01',
    },
  },
  {
    path: '/posts/markdown-mermaid/',
    title: 'Markdown Mermaid - Mizuki',
    description: 'A simple example of a Markdown blog post with Mermaid.',
    article: {
      headline: 'Markdown Mermaid',
      keywords: ['Markdown', 'Blogging', 'Mermaid'],
      datePublished: '2023-10-01',
    },
  },
  {
    path: '/posts/video/',
    title: 'Include Video in the Posts - Mizuki',
    description: 'This post demonstrates how to include embedded video in a blog post.',
    article: {
      headline: 'Include Video in the Posts',
      keywords: ['Example', 'Video'],
      datePublished: '2022-08-01',
    },
  },
  {
    path: '/404/',
    title: '404 - Mizuki',
    description: 'Sorry, the page you visited does not exist or has been moved.',
  },
]

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function escapeAttribute(value) {
  return escapeText(value).replaceAll('"', '&quot;')
}

function replaceMeta(html, attribute, name, content) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const matcher = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${escapedName}["'])[^>]*>`,
    'i',
  )
  const replacement = `<meta ${attribute}="${name}" content="${escapeAttribute(content)}">`
  if (!matcher.test(html)) throw new Error(`Missing ${attribute}="${name}" in the Vite entry`)
  return html.replace(matcher, replacement)
}

function renderEntry(baseHtml, page) {
  const pageUrl = new URL(page.path.replace(/^\/+/, ''), SITE_URL).href
  const image = page.image ?? DEFAULT_IMAGE
  let html = baseHtml.replace(/<title>.*?<\/title>/is, `<title>${escapeText(page.title)}</title>`)

  html = replaceMeta(html, 'name', 'description', page.description)
  html = replaceMeta(html, 'name', 'author', AUTHOR)
  html = replaceMeta(html, 'property', 'og:site_name', 'Mizuki')
  html = replaceMeta(html, 'property', 'og:url', pageUrl)
  html = replaceMeta(html, 'property', 'og:title', page.title)
  html = replaceMeta(html, 'property', 'og:description', page.description)
  html = replaceMeta(html, 'property', 'og:image', image)
  html = replaceMeta(html, 'property', 'og:image:width', '1200')
  html = replaceMeta(html, 'property', 'og:image:height', '630')
  html = replaceMeta(html, 'property', 'og:type', page.article ? 'article' : 'website')
  html = replaceMeta(html, 'name', 'twitter:card', 'summary_large_image')
  html = replaceMeta(html, 'property', 'twitter:url', pageUrl)
  html = replaceMeta(html, 'name', 'twitter:title', page.title)
  html = replaceMeta(html, 'name', 'twitter:description', page.description)
  html = replaceMeta(html, 'name', 'twitter:image', image)
  html = html.replace(/\s*<script\b[^>]*id=["']blogposting-schema["'][^>]*>.*?<\/script>/is, '')

  if (page.article) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: page.article.headline,
      description: page.description,
      keywords: page.article.keywords,
      author: { '@type': 'Person', name: AUTHOR, url: SITE_URL },
      datePublished: page.article.datePublished,
      inLanguage: 'en',
    }
    const serializedSchema = JSON.stringify(schema).replaceAll('<', '\\u003c')
    html = html.replace(
      '</head>',
      `    <script id="blogposting-schema" type="application/ld+json">${serializedSchema}</script>\n  </head>`,
    )
  }

  return html
}

function assertEntry(html, page) {
  const expectedUrl = new URL(page.path.replace(/^\/+/, ''), SITE_URL).href
  const requiredFragments = [
    `<title>${escapeText(page.title)}</title>`,
    `name="description" content="${escapeAttribute(page.description)}"`,
    `property="og:url" content="${expectedUrl}"`,
    `property="og:type" content="${page.article ? 'article' : 'website'}"`,
    `name="twitter:title" content="${escapeAttribute(page.title)}"`,
  ]
  for (const fragment of requiredFragments) {
    if (!html.includes(fragment)) throw new Error(`${page.path} is missing ${fragment}`)
  }
  const schemaCount = (html.match(/type="application\/ld\+json"/g) ?? []).length
  if (schemaCount !== (page.article ? 1 : 0)) {
    throw new Error(`${page.path} contains ${schemaCount} BlogPosting schemas`)
  }
}

const baseHtml = await readFile(rootEntryPath, 'utf8')
if (!baseHtml.includes('<div id="app"></div>')) {
  throw new Error('The Vite entry is missing an empty #app mount point')
}

const vite = await createServer({
  root: rootDirectory,
  mode: 'production',
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true },
})

try {
  const { render } = await vite.ssrLoadModule('/src/entry-server.ts')

  for (const page of pages) {
    const appHtml = await render(page.path)
    if (!appHtml.includes('<main')) {
      throw new Error(`${page.path} did not render a static main region`)
    }
    const staticHtml = baseHtml.replace('<div id="app"></div>', `<div id="app">${appHtml}</div>`)
    const rendered = renderEntry(staticHtml, page)
    assertEntry(rendered, page)

    if (page.path === '/404/') {
      // Match Astro's static output: one root-level 404.html with a real 404
      // rewrite, not a routable /404/index.html that static hosts may serve 200.
      await writeFile(join(distDirectory, '404.html'), rendered)
      continue
    }

    const entryPath =
      page.path === '/'
        ? rootEntryPath
        : join(distDirectory, ...page.path.split('/').filter(Boolean), 'index.html')
    await mkdir(dirname(entryPath), { recursive: true })
    await writeFile(entryPath, rendered)
  }
} finally {
  await vite.close()
}

const atomPath = join(distDirectory, 'atom.xml')
const atomXml = await readFile(atomPath, 'utf8')
const refreshedAtomXml = atomXml.replace(
  /(<feed\b[\s\S]*?<updated>)[^<]*(<\/updated>)/,
  `$1${new Date().toISOString()}$2`,
)
if (refreshedAtomXml === atomXml) {
  throw new Error('Unable to refresh the top-level Atom feed timestamp')
}
await writeFile(atomPath, refreshedAtomXml)

console.log(`Generated and verified ${pages.length} route-specific HTML entries.`)
