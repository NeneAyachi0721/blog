import { createCipheriv, createHmac, pbkdf2Sync } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDirectory = dirname(dirname(fileURLToPath(import.meta.url)))
const albumsDirectory = join(rootDirectory, 'public', 'images', 'albums')
const outputPath = join(rootDirectory, 'src', 'generated', 'albums-manifest.json')
const imageExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.svg',
  '.avif',
  '.bmp',
  '.tiff',
  '.tif',
])

const cryptoConstants = {
  iterations: 100_000,
  saltLength: 16,
  ivLength: 12,
  keyLength: 32,
  verifyPrefix: 'MIZUKI-VERIFY:',
}

function deriveBytes(key, context, length) {
  return createHmac('sha256', key).update(context).digest().subarray(0, length)
}

function encryptPhotos(photos, password, albumId) {
  const plaintext = `${cryptoConstants.verifyPrefix}${JSON.stringify(photos)}`
  const slug = `album:${albumId}`
  const salt = deriveBytes(password, `salt:${slug}`, cryptoConstants.saltLength)
  const iv = deriveBytes(password, `iv:${slug}`, cryptoConstants.ivLength)
  const key = pbkdf2Sync(
    password,
    salt,
    cryptoConstants.iterations,
    cryptoConstants.keyLength,
    'sha256',
  )
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return Buffer.concat([salt, iv, cipher.getAuthTag(), encrypted]).toString('base64')
}

function parseFileName(fileName) {
  const parts = basename(fileName, extname(fileName)).split('_')
  if (parts.length >= 3) {
    return { baseName: parts.slice(0, -2).join('_'), tags: parts.slice(-2) }
  }
  if (parts.length === 2) {
    return { baseName: parts[0], tags: [parts[1]] }
  }
  return { baseName: basename(fileName, extname(fileName)), tags: [] }
}

function scanLocalPhotos(folderPath, albumId) {
  const imageFiles = readdirSync(folderPath)
    .filter((file) => {
      const extension = extname(file).toLowerCase()
      return imageExtensions.has(extension) && file !== 'cover.jpg' && file !== 'cover.webp'
    })
    .sort((left, right) => left.localeCompare(right, 'en'))

  const webpNames = new Set(
    imageFiles.filter((file) => extname(file).toLowerCase() === '.webp'),
  )

  return imageFiles.map((file, index) => {
    const extension = extname(file).toLowerCase()
    const base = basename(file, extension)
    const preferredFile =
      ['.jpg', '.jpeg', '.png'].includes(extension) && webpNames.has(`${base}.webp`)
        ? `${base}.webp`
        : file
    const { baseName, tags } = parseFileName(file)

    return {
      id: `${albumId}-photo-${index}`,
      src: `/images/albums/${albumId}/${preferredFile}`,
      alt: baseName,
      title: baseName,
      tags,
      date: statSync(join(folderPath, file)).mtime.toISOString().split('T')[0],
    }
  })
}

function readExternalPhotos(entries, albumId, fallbackDate) {
  return (Array.isArray(entries) ? entries : [])
    .filter((photo) => photo && typeof photo.src === 'string' && photo.src)
    .map((photo, index) => ({
      id: photo.id || `${albumId}-external-photo-${index}`,
      src: photo.src,
      thumbnail: photo.thumbnail,
      alt: photo.alt || photo.title || `Photo ${index + 1}`,
      title: photo.title,
      description: photo.description,
      tags: Array.isArray(photo.tags) ? photo.tags : [],
      date: photo.date || fallbackDate,
      location: photo.location,
      width: photo.width,
      height: photo.height,
    }))
}

function scanAlbum(folderName) {
  const folderPath = join(albumsDirectory, folderName)
  const infoPath = join(folderPath, 'info.json')
  if (!existsSync(infoPath)) return undefined

  let info
  try {
    info = JSON.parse(readFileSync(infoPath, 'utf8'))
  } catch (error) {
    console.warn(`Skipping album ${folderName}: invalid info.json`, error)
    return undefined
  }
  if (info.hidden === true) return undefined

  const fallbackDate = info.date || new Date().toISOString().split('T')[0]
  const external = info.mode === 'external'
  let cover
  let photos

  if (external) {
    if (typeof info.cover !== 'string' || !info.cover) return undefined
    cover = info.cover
    photos = readExternalPhotos(info.photos, folderName, fallbackDate)
  } else {
    const webpCover = join(folderPath, 'cover.webp')
    const jpgCover = join(folderPath, 'cover.jpg')
    if (!existsSync(webpCover) && !existsSync(jpgCover)) return undefined
    cover = `/images/albums/${folderName}/${existsSync(webpCover) ? 'cover.webp' : 'cover.jpg'}`
    photos = scanLocalPhotos(folderPath, folderName)
  }

  const password = typeof info.password === 'string' && info.password ? info.password : undefined
  const album = {
    id: folderName,
    title: info.title || folderName,
    description: info.description || '',
    cover,
    date: fallbackDate,
    location: info.location || '',
    tags: Array.isArray(info.tags) ? info.tags : [],
    photoCount: photos.length,
    encrypted: Boolean(password),
    passwordHint: info.passwordHint || undefined,
    photos: password ? [] : photos,
    encryptedPhotos: password ? encryptPhotos(photos, password, folderName) : undefined,
  }

  return album
}

const albums = existsSync(albumsDirectory)
  ? readdirSync(albumsDirectory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right, 'en'))
      .map(scanAlbum)
      .filter(Boolean)
  : []

mkdirSync(dirname(outputPath), { recursive: true })
writeFileSync(outputPath, `${JSON.stringify({ albums }, null, 2)}\n`, 'utf8')
console.log(`Generated album manifest with ${albums.length} visible albums.`)
