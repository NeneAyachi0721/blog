import { existsSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Connect, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

const productionPageRoutes = new Set([
  '/',
  '/about/',
  '/ai-tools/',
  '/albums/',
  '/albums/AcgExample/',
  '/albums/EncryptedExample/',
  '/anime/',
  '/archive/',
  '/atom/',
  '/devices/',
  '/diary/',
  '/friends/',
  '/projects/',
  '/rss/',
  '/skills/',
  '/timeline/',
  '/posts/encrypted-example/',
  '/posts/encrypted-post/',
  '/posts/guide/',
  '/posts/image-grid-demo/',
  '/posts/markdown-extended/',
  '/posts/markdown-mermaid/',
  '/posts/markdown-tutorial/',
  '/posts/video/',
])

const developmentPageRoutes = new Set([...productionPageRoutes, '/posts/draft/'])

function normalizePagePath(pathname: string) {
  if (pathname === '/') return pathname
  return `${pathname.replace(/\/+$/, '')}/`
}

function lockStatusCode(response: Parameters<Connect.NextHandleFunction>[1], statusCode: number) {
  response.statusCode = statusCode
  const writeHead = response.writeHead.bind(response)
  response.writeHead = ((...args: Parameters<typeof response.writeHead>) => {
    args[0] = statusCode
    return writeHead(...args)
  }) as typeof response.writeHead
  Object.defineProperty(response, 'statusCode', {
    configurable: true,
    enumerable: true,
    get: () => statusCode,
    set: () => undefined,
  })
}

function isPublishedFile(pathname: string, roots: readonly string[]) {
  let relativePath: string
  try {
    relativePath = decodeURIComponent(pathname).replace(/^\/+/, '')
  } catch {
    return false
  }

  return roots.some((root) => {
    const normalizedRoot = resolve(root)
    const candidate = resolve(normalizedRoot, relativePath)
    if (!candidate.startsWith(`${normalizedRoot}${sep}`)) return false
    try {
      return existsSync(candidate) && statSync(candidate).isFile()
    } catch {
      return false
    }
  })
}

function mizukiHttpStatus(): Plugin {
  const statusMiddleware = (
    routes: ReadonlySet<string>,
    useStatic404 = false,
    staticRoots: readonly string[] = [],
  ): Connect.NextHandleFunction =>
    (request, response, next) => {
      if (!request.url) return next()

      const pathname = new URL(request.url, 'http://mizuki.local').pathname
      // Vite's development client and virtual modules deliberately use
      // extensionless /@... URLs. They are build-system requests, not pages.
      if (pathname.startsWith('/@')) return next()
      const hasFileExtension = pathname.split('/').at(-1)?.includes('.') ?? false
      if (hasFileExtension) {
        if (pathname === '/404.html' || isPublishedFile(pathname, staticRoots)) return next()
        lockStatusCode(response, 404)
        if (useStatic404) request.url = '/404.html'
      } else {
        const normalized = normalizePagePath(pathname)
        if (pathname !== '/' && !pathname.endsWith('/')) {
          lockStatusCode(response, 404)
          if (useStatic404) request.url = '/404.html'
        } else if (normalized === '/404/') {
          if (useStatic404) request.url = '/404.html'
        } else if (!routes.has(normalized)) {
          lockStatusCode(response, 404)
          if (useStatic404) request.url = '/404.html'
        }
      }
      next()
    }

  return {
    name: 'mizuki-http-status',
    configureServer(server) {
      server.middlewares.use(
        statusMiddleware(developmentPageRoutes, false, [projectRoot, resolve(projectRoot, 'public')]),
      )
    },
    configurePreviewServer(server) {
      server.middlewares.use(
        statusMiddleware(productionPageRoutes, true, [resolve(projectRoot, 'dist')]),
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), mizukiHttpStatus()],
})
