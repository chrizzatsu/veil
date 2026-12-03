import { CATEGORIES, type Category, type Mapping, type MappingEntry } from './types'

const ITERATIONS = 310_000
const FORMAT = 'veil-key'

interface KeyFile {
  readonly format: typeof FORMAT
  readonly version: 1
  readonly salt: string
  readonly iv: string
  readonly data: string
}

function toB64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}
const fromB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptMapping(mapping: Mapping, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const plain = new TextEncoder().encode(JSON.stringify(mapping.entries))
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain))
  const file: KeyFile = { format: FORMAT, version: 1, salt: toB64(salt), iv: toB64(iv), data: toB64(cipher) }
  return JSON.stringify(file)
}

const isCategory = (v: unknown): v is Category => typeof v === 'string' && (CATEGORIES as readonly string[]).includes(v)

/** Validate untrusted data (a decrypted key file or local storage) into a Mapping. */
export function parseEntries(raw: unknown): Mapping | null {
  if (!Array.isArray(raw)) return null
  const entries: MappingEntry[] = []
  for (const item of raw) {
    const e = item as Partial<MappingEntry> | null
    if (
      !e ||
      typeof e.placeholder !== 'string' ||
      e.placeholder.length === 0 ||
      e.placeholder.length > 200 ||
      /[<>]/.test(e.placeholder) ||
      typeof e.original !== 'string' ||
      typeof e.key !== 'string' ||
      !isCategory(e.category)
    ) {
      return null
    }
    entries.push({ placeholder: e.placeholder, original: e.original, key: e.key, category: e.category })
  }
  return { entries }
}

export class KeyFileError extends Error {}

export async function decryptMapping(fileText: string, passphrase: string): Promise<Mapping> {
  let file: Partial<KeyFile>
  try {
    file = JSON.parse(fileText) as Partial<KeyFile>
  } catch {
    throw new KeyFileError('not json')
  }
  if (file.format !== FORMAT || !file.salt || !file.iv || !file.data) throw new KeyFileError('not a key file')
  try {
    const key = await deriveKey(passphrase, fromB64(file.salt))
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) }, key, fromB64(file.data))
    const mapping = parseEntries(JSON.parse(new TextDecoder().decode(plain)))
    if (!mapping) throw new KeyFileError('bad content')
    return mapping
  } catch {
    throw new KeyFileError('wrong passphrase')
  }
}
