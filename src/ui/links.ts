/** External links in one place, so a fork only has to change this file. */
export const LINKS = {
  repo: 'https://github.com/chrizzatsu/veil',
  author: 'https://x.com/chrizzatsu',
  authorHandle: '@chrizzatsu',
  /** Operator's legal notice (Impressum). No address or phone number belongs in this repo. */
  impressum: 'https://intellagens.de/impressum',
  /** Placeholder until the final domain is set. Used on the shareable report image. */
  site: 'https://veiltool.vercel.app',
} as const

/** The site address without protocol, for display. */
export const SITE_DISPLAY = LINKS.site.replace(/^https?:\/\//, '')
