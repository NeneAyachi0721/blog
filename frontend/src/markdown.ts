import { marked, type Token } from 'marked'
import hljs from 'highlight.js/lib/core'
import markdownLanguage from 'highlight.js/lib/languages/markdown'
import rubyLanguage from 'highlight.js/lib/languages/ruby'
import yamlLanguage from 'highlight.js/lib/languages/yaml'

hljs.registerLanguage('markdown', markdownLanguage)
hljs.registerAliases(['md', 'mkdown', 'mkd'], { languageName: 'markdown' })
hljs.registerLanguage('ruby', rubyLanguage)
hljs.registerAliases(['rb'], { languageName: 'ruby' })
hljs.registerLanguage('yaml', yamlLanguage)
hljs.registerAliases(['yml'], { languageName: 'yaml' })

const codeRenderer = new marked.Renderer()
let openingDoubleQuote = true
let openingSingleQuote = true

function smartypantsText(value: string) {
  return value
    .replace(/\.\.\./g, '…')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/([\p{Letter}\p{Number}])'(?=[\p{Letter}\p{Number}])/gu, '$1’')
    .replace(/([\p{Letter}\p{Number}])'(?=\s|[.,!?;:)\]}]|$)/gu, '$1’')
    .replace(/"/g, () => {
      const replacement = openingDoubleQuote ? '“' : '”'
      openingDoubleQuote = !openingDoubleQuote
      return replacement
    })
    .replace(/'/g, () => {
      const replacement = openingSingleQuote ? '‘' : '’'
      openingSingleQuote = !openingSingleQuote
      return replacement
    })
}

codeRenderer.text = function (token) {
  const nestedTokens = (token as typeof token & { tokens?: Token[] }).tokens
  return nestedTokens?.length
    ? this.parser.parseInline(nestedTokens)
    : smartypantsText(token.text)
}

codeRenderer.code = ({ text, lang }) => {
  const declaredLanguage = (lang || '').trim().split(/\s+/)[0].toLocaleLowerCase()
  const language = declaredLanguage || 'text'
  const languageClass = declaredLanguage
    ? ` class="language-${escapeHtml(declaredLanguage)}"`
    : ''
  if (language === 'mermaid') {
    return `<pre><code${languageClass}>${escapeHtml(text)}</code></pre>`
  }

  const highlightedLines = text.split('\n').map((line, index) => {
    let highlighted = escapeHtml(line)
    if (language && hljs.getLanguage(language)) {
      highlighted = hljs.highlight(line, {
        language,
        ignoreIllegals: true,
      }).value
    }
    return `<div class="ec-line"><div class="gutter"><div class="ln" aria-hidden="true">${index + 1}</div></div><div class="code">${highlighted || ' '}</div></div>`
  })
  const safeLanguage = escapeHtml(declaredLanguage)
  const figureLanguage = safeLanguage ? ` data-language="${safeLanguage}"` : ''
  const preLanguage = safeLanguage || 'plaintext'
  return `<div class="expressive-code article-code collapsible expanded"><figure class="frame"${figureLanguage}><figcaption class="header"></figcaption><pre data-language="${preLanguage}" class="wrap"><code${languageClass}>${highlightedLines.join('')}</code></pre><button type="button" class="code-copy" aria-label="Copy code"><span class="copy-btn-icons" aria-hidden="true"><svg class="copy-icon" viewBox="0 -960 960 960"><path d="M368.37-237.37q-34.48 0-58.74-24.26-24.26-24.26-24.26-58.74v-474.26q0-34.48 24.26-58.74 24.26-24.26 58.74-24.26h378.26q34.48 0 58.74 24.26 24.26 24.26 24.26 58.74v474.26q0 34.48-24.26 58.74-24.26 24.26-58.74 24.26H368.37Zm0-83h378.26v-474.26H368.37v474.26Zm-155 238q-34.48 0-58.74-24.26-24.26-24.26-24.26-58.74v-515.76q0-17.45 11.96-29.48 11.97-12.02 29.33-12.02t29.54 12.02q12.17 12.03 12.17 29.48v515.76h419.76q17.45 0 29.48 11.96 12.02 11.97 12.02 29.33t-12.02 29.54q-12.03 12.17-29.48 12.17H213.37Zm155-238v-474.26 474.26Z"></path></svg><svg class="success-icon" viewBox="0 -960 960 960"><path d="m389-377.13 294.7-294.7q12.58-12.67 29.52-12.67 16.93 0 29.61 12.67 12.67 12.68 12.67 29.53 0 16.86-12.28 29.14L419.07-288.41q-12.59 12.67-29.52 12.67-16.94 0-29.62-12.67L217.41-430.93q-12.67-12.68-12.79-29.45-.12-16.77 12.55-29.45 12.68-12.67 29.62-12.67 16.93 0 29.28 12.67L389-377.13Z"></path></svg></span></button><button type="button" class="code-collapse" aria-label="Collapse or expand code"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 16.172-4.95-4.95a1 1 0 1 0-1.414 1.414l5.657 5.657a1 1 0 0 0 1.414 0l5.657-5.657a1 1 0 0 0-1.414-1.414z"></path></svg></button></figure></div>`
}

marked.setOptions({
  gfm: true,
  breaks: false,
})
marked.use({ renderer: codeRenderer })
marked.use({
  extensions: [
    {
      name: 'blockMath',
      level: 'block',
      start(source) {
        return source.indexOf('$$')
      },
      tokenizer(source) {
        const match = /^\$\$\s*([\s\S]+?)\s*\$\$(?:\n|$)/u.exec(source)
        if (!match) return undefined
        return { type: 'blockMath', raw: match[0], text: match[1] }
      },
      renderer(token) {
        return mathPlaceholder(token.text, true)
      },
    },
    {
      name: 'inlineMath',
      level: 'inline',
      start(source) {
        return source.indexOf('$')
      },
      tokenizer(source) {
        const match = /^\$(?!\$)([^\n$]+?)\$(?!\$)/u.exec(source)
        if (!match) return undefined
        return { type: 'inlineMath', raw: match[0], text: match[1] }
      },
      renderer(token) {
        return mathPlaceholder(token.text, false)
      },
    },
  ],
})

function mathPlaceholder(value: string, displayMode: boolean) {
  const tag = displayMode ? 'div' : 'span'
  return `<${tag} class="katex-pending" data-katex="${escapeHtml(encodeURIComponent(value))}" data-display="${displayMode}">${escapeHtml(value)}</${tag}>`
}

let katexLoader: Promise<typeof import('katex')> | undefined

export async function enhanceMath(root: ParentNode = document) {
  const targets = Array.from(root.querySelectorAll<HTMLElement>('.katex-pending[data-katex]'))
  if (!targets.length) return

  katexLoader ??= import('katex')
  const katex = (await katexLoader).default

  for (const target of targets) {
    const encoded = target.dataset.katex
    if (!encoded || !target.isConnected) continue
    const source = decodeURIComponent(encoded)
    target.outerHTML = katex.renderToString(source, {
      displayMode: target.dataset.display === 'true',
      throwOnError: false,
      output: 'htmlAndMathml',
    })
  }
}

let galleryCounter = 0

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function stripFrontmatter(source: string) {
  return source.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
}

function normalizeDemoImage(source: string) {
  if (!source.startsWith('./')) return source
  const name = source.slice(2)
  const aliases: Record<string, string> = {
    'image-1.webp': 'feature-landscape-1.webp',
    'image-2.webp': 'feature-landscape-2.webp',
    'image-3.webp': 'feature-landscape-3.webp',
    'image-4.webp': 'landscape-4.webp',
    'image-5.webp': 'landscape-5.webp',
    'image-6.webp': 'landscape-6.webp',
    'detail.webp': 'feature-landscape-1.webp',
    'thumb-1.webp': 'square-1.webp',
    'thumb-2.webp': 'square-2.webp',
    'thumb-3.webp': 'square-3.webp',
  }
  return `/images/demos/image-grid-demo/${aliases[name] ?? name}`
}

function galleryHtml(lines: string[], attributes: string) {
  const columns = attributes.match(/columns\s*=\s*["'](\d+)["']/)?.[1] ?? '3'
  const aspect = attributes.match(/aspect\s*=\s*["']([^"']+)["']/)?.[1] ?? '16/10'
  const fit = attributes.match(/fit\s*=\s*["'](cover|contain)["']/)?.[1] ?? 'cover'
  const images = lines
    .join('\n')
    .matchAll(/!\[([^\]]*)\]\((\S+?)(?:\s+["']([^"']*)["'])?\)/g)

  const group = `image-grid-${galleryCounter++}`
  const items = Array.from(images, ([, alt, source, title]) => {
    const normalizedSource = normalizeDemoImage(source)
    const caption = title || alt
    return `<figure class="image-grid__item"><a class="image-grid__link no-styling" href="${escapeHtml(normalizedSource)}" data-fancybox="${group}" data-caption="${escapeHtml(caption)}"><img src="${escapeHtml(normalizedSource)}" alt="${escapeHtml(alt)}" loading="lazy"></a><figcaption class="image-grid__caption">${escapeHtml(caption)}</figcaption></figure>`
  }).join('')

  return `<div class="article-gallery image-grid" data-columns="${columns}" style="--gallery-columns:${columns};--gallery-aspect:${aspect};--gallery-fit:${fit};--image-grid-columns:${columns};--image-grid-aspect-ratio:${aspect};--image-grid-fit:${fit}">${items}</div>`
}

function githubCardHtml(repository: string) {
  const [owner = repository, name = ''] = repository.split('/', 2)
  const safeRepository = escapeHtml(repository)
  return `<a class="card-github fetch-waiting no-styling" href="https://github.com/${safeRepository}" target="_blank" rel="noreferrer" repo="${safeRepository}" data-repository="${safeRepository}"><div class="gc-titlebar"><div class="gc-titlebar-left"><div class="gc-owner"><div class="gc-avatar"></div><div class="gc-user">${escapeHtml(owner)}</div></div><div class="gc-divider">/</div><div class="gc-repo">${escapeHtml(name)}</div></div><div class="github-logo" aria-hidden="true"></div></div><div class="gc-description">Waiting for api.github.com...</div><div class="gc-infobar"><div class="gc-stars">00K</div><div class="gc-forks">0K</div><div class="gc-license">0K</div><span class="gc-language">Waiting...</span></div></a>`
}

function githubCardPlaceholder(repository: string) {
  return `<div data-github-card-placeholder="${escapeHtml(repository)}"></div>`
}

function transformInlineDirectives(line: string) {
  return line.replace(
    /:spoiler\[([^\]\r\n]*)\](?:\{[^}\r\n]*\})?/g,
    (_match, content: string) =>
      `<spoiler class="spoiler-inline" role="button" tabindex="0" aria-expanded="false">${String(marked.parseInline(content))}</spoiler>`,
  )
}

function admonitionHtml(type: string, title: string, body: string[], extraClass = '') {
  const content = String(marked.parse(body.join('\n')))
  return `<blockquote class="admonition bdm-${type}${extraClass ? ` ${extraClass}` : ''}"><span class="bdm-title">${escapeHtml(title)}</span>${content}</blockquote>`
}

function transformDirectives(source: string) {
  const lines = source.split(/\r?\n/)
  const output: string[] = []
  let fence = ''

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0]
      else if (fence === fenceMatch[1][0]) fence = ''
      output.push(line)
      continue
    }

    if (!fence) {
      const githubAdmonition = line.match(
        /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i,
      )
      if (githubAdmonition) {
        const body: string[] = []
        while (index + 1 < lines.length && /^>\s?/.test(lines[index + 1])) {
          body.push(lines[index + 1].replace(/^>\s?/, ''))
          index += 1
        }
        const type = githubAdmonition[1].toLocaleLowerCase()
        output.push(
          admonitionHtml(
            type,
            githubAdmonition[1].toLocaleUpperCase(),
            body,
            'github-admonition',
          ),
        )
        continue
      }

      const github = line.match(/^::github\{repo=["']([^"']+)["']\}\s*$/)
      if (github) {
        // An anchor containing block-level card markup is invalid inside the
        // paragraph that marked would otherwise create. Keep it as a block
        // placeholder until after Markdown parsing so the browser does not
        // repair it into a series of duplicated anchors.
        output.push(githubCardPlaceholder(github[1]))
        continue
      }

      const directive = line.match(/^:::(grid|note|tip|important|warning|caution)(.*)$/i)
      if (directive) {
        const body: string[] = []
        while (index + 1 < lines.length && !/^:::\s*$/.test(lines[index + 1])) {
          body.push(lines[index + 1])
          index += 1
        }
        if (index + 1 < lines.length) index += 1

        if (directive[1].toLocaleLowerCase() === 'grid') {
          output.push(galleryHtml(body, directive[2]))
        } else {
          const type = directive[1].toLocaleLowerCase()
          const title = directive[2].match(/\[([^\]]+)\]/)?.[1] ?? type.toLocaleUpperCase()
          output.push(admonitionHtml(type, title, body))
        }
        continue
      }

      output.push(transformInlineDirectives(line))
      continue
    }

    output.push(line)
  }

  return output.join('\n')
}

function slugify(value: string) {
  return value
    .replace(/<[^>]+>/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .toLocaleLowerCase()
    .trim()
    .replace(/[^\p{Letter}\p{Number}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

function decorateHtml(html: string) {
  const usedHeadings = new Map<string, number>()
  const withHeadings = html.replace(
    /<h([1-6])>([\s\S]*?)<\/h\1>/g,
    (_match, level: string, label: string) => {
      const base = slugify(label) || `section-${usedHeadings.size + 1}`
      const count = usedHeadings.get(base) ?? 0
      usedHeadings.set(base, count + 1)
      const id = count ? `${base}-${count}` : base
      return `<h${level} id="${id}">${label}<a class="anchor" href="#${id}" aria-label="Link to ${escapeHtml(slugify(label) || 'section')}"><span class="anchor-icon" data-pagefind-ignore>#</span></a></h${level}>`
    },
  )

  return withHeadings
    .replace(
      /<div data-github-card-placeholder="([^"]+)"><\/div>/g,
      (_match, repository: string) => githubCardHtml(repository),
    )
    .replace(
      /<pre><code([^>]*)>([\s\S]*?)<\/code><\/pre>/g,
      (match, _attributes: string, content: string) =>
        content.includes('class="ec-line"')
          ? match
          : `<div class="article-code">${match}</div>`,
    )
    .replace(
      /<table>([\s\S]*?)<\/table>/g,
      '<div class="table-wrapper"><table>$1</table></div>',
    )
    .replace(
      /<a href="(https?:\/\/[^"]+)"([^>]*)>/g,
      '<a href="$1"$2 target="_blank" rel="nofollow noopener noreferrer">',
    )
}

function sectionizeHtml(html: string) {
  const voidElements = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ])
  const elementStack: string[] = []
  const headings: Array<{ index: number; level: number }> = []
  const tagPattern = /<(\/?)([a-zA-Z][\w:-]*)(?:\s[^<>]*?)?\s*(\/?)>/g
  let tag: RegExpExecArray | null

  while ((tag = tagPattern.exec(html))) {
    const closing = tag[1] === '/'
    const name = tag[2].toLocaleLowerCase()
    if (closing) {
      const matchingIndex = elementStack.lastIndexOf(name)
      if (matchingIndex >= 0) elementStack.splice(matchingIndex)
      continue
    }

    if (!elementStack.length && /^h[1-6]$/.test(name)) {
      headings.push({ index: tag.index, level: Number(name[1]) })
    }
    if (!voidElements.has(name) && tag[3] !== '/') elementStack.push(name)
  }

  if (!headings.length) return html

  const levels: number[] = []
  let output = html.slice(0, headings[0].index)

  for (let index = 0; index < headings.length; index += 1) {
    const heading = headings[index]
    const segmentEnd = headings[index + 1]?.index ?? html.length
    const segment = html.slice(heading.index, segmentEnd)
    const level = heading.level
    while (levels.length && levels[levels.length - 1] >= level) {
      levels.pop()
      output += '</section>'
    }
    levels.push(level)
    output += `<section>${segment}`
  }

  while (levels.length) {
    levels.pop()
    output += '</section>'
  }
  return output
}

export function renderMarkdown(source: string) {
  galleryCounter = 0
  openingDoubleQuote = true
  openingSingleQuote = true
  const body = transformDirectives(stripFrontmatter(source))
  return sectionizeHtml(decorateHtml(String(marked.parse(body))))
}
