import manifest from '../generated/albums-manifest.json'

export interface AlbumPhoto {
  id: string
  src: string
  thumbnail?: string
  alt: string
  title?: string
  description?: string
  tags: string[]
  date?: string
  location?: string
  width?: number
  height?: number
}

export interface AlbumRecord {
  id: string
  title: string
  description: string
  cover: string
  date: string
  location: string
  tags: string[]
  photoCount: number
  encrypted: boolean
  passwordHint?: string
  photos: AlbumPhoto[]
  encryptedPhotos?: string
}

const albumManifest = manifest as { albums: AlbumRecord[] }

export const albums = albumManifest.albums

const PBKDF2_ITERATIONS = 100_000
const SALT_LENGTH = 16
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const VERIFY_PREFIX = 'MIZUKI-VERIFY:'

function base64ToBytes(value: string) {
  const decoded = window.atob(value)
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0))
}

export async function decryptAlbumPhotos(album: AlbumRecord, password: string) {
  if (!album.encrypted) return album.photos
  if (!album.encryptedPhotos) throw new Error('Encrypted album payload is missing')

  const raw = base64ToBytes(album.encryptedPhotos)
  if (raw.length <= SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted album payload is invalid')
  }

  const salt = raw.slice(0, SALT_LENGTH)
  const iv = raw.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH)
  const authTag = raw.slice(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH)
  const ciphertext = raw.slice(SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH)
  const encrypted = new Uint8Array(ciphertext.length + authTag.length)
  encrypted.set(ciphertext)
  encrypted.set(authTag, ciphertext.length)

  const material = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  const decrypted = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted)
  const decoded = new TextDecoder().decode(decrypted)
  if (!decoded.startsWith(VERIFY_PREFIX)) throw new Error('Album password verification failed')

  const photos = JSON.parse(decoded.slice(VERIFY_PREFIX.length))
  if (!Array.isArray(photos)) throw new Error('Decrypted album payload is invalid')
  return photos as AlbumPhoto[]
}
