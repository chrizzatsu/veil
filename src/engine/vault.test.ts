import { describe, expect, it } from 'vitest'
import { decryptMapping, encryptMapping, KeyFileError, parseEntries } from './vault'
import type { Mapping } from './types'

const mapping: Mapping = {
  entries: [{ placeholder: '[PERSON_1]', original: 'Anna Schmidt', category: 'person', key: 'person:anna schmidt' }],
}

describe('vault', () => {
  it('round-trips with the right passphrase', async () => {
    const file = await encryptMapping(mapping, 'correct horse')
    expect(file).not.toContain('Anna')
    expect(await decryptMapping(file, 'correct horse')).toEqual(mapping)
  })

  it('rejects a wrong passphrase', async () => {
    const file = await encryptMapping(mapping, 'correct horse')
    await expect(decryptMapping(file, 'wrong')).rejects.toBeInstanceOf(KeyFileError)
  })

  it('rejects files that are not key files', async () => {
    await expect(decryptMapping('{"hello":1}', 'x')).rejects.toBeInstanceOf(KeyFileError)
    await expect(decryptMapping('nope', 'x')).rejects.toBeInstanceOf(KeyFileError)
  })

  it('validates entries strictly', () => {
    expect(parseEntries([{ placeholder: '<script>', original: 'x', key: 'k', category: 'person' }])).toBeNull()
    expect(parseEntries([{ placeholder: '[PERSON_1]', original: 'x', key: 'k', category: 'evil' }])).toBeNull()
    expect(parseEntries('x')).toBeNull()
  })
})
