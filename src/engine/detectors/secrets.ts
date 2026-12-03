import type { Span } from '../types'
import { regexSpans } from './util'

/** Well-known token formats. Each match is fully hidden. */
const TOKEN_PATTERNS: readonly RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bsk-(?:proj-|ant-(?:api\d{2}-)?)?[A-Za-z0-9_-]{20,}/g, // OpenAI / Anthropic
  /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}/g, // Stripe
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, // AWS access key id
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g, // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g,
  /\bglpat-[A-Za-z0-9_-]{20,}\b/g, // GitLab
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g, // Slack
  /\bAIza[0-9A-Za-z_-]{35}\b/g, // Google
  /\bhf_[A-Za-z0-9]{30,}\b/g, // Hugging Face
  /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g, // SendGrid
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, // JWT
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:[^\s@/]+@[^\s'"`]+/gi, // URL with credentials
]

/** `password = value`, `"api_key": "value"`, `TOKEN: value` … → hide only the value. */
const ASSIGNMENT_RE =
  /(?:pass(?:word|wd)?|pwd|passwort|contraseña|mot de passe|secret|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret|auth)["']?\s*[:=]\s*["']?([^\s"',;]{6,})/gi

export function detectSecrets(text: string): Span[] {
  const tokens = TOKEN_PATTERNS.flatMap((re) => regexSpans(text, re, 'secret'))
  const assigned = regexSpans(text, ASSIGNMENT_RE, 'secret', {
    group: 1,
    validate: (v) => !/^(?:null|true|false|undefined|none|\*+|x+|<.*>|\$\{.*\}|process\.env.*)$/i.test(v),
  })
  return [...tokens, ...assigned]
}
