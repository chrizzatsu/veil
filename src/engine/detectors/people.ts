import type { Span } from '../types'
import { regexSpans } from './util'

/**
 * Lightweight, model-free name finder: catches names that follow a title or a
 * greeting ("Dear Mr. Carter", "Hallo Frau Weber", "Hola Sra. García").
 * The optional on-device AI model finds the rest.
 */
const TITLES = [
  'Mr', 'Mrs', 'Ms', 'Miss', 'Mx', 'Dr', 'Prof', 'Sir', 'Madam',
  'Herr', 'Frau', 'Hr', 'Fr',
  'Sr', 'Sra', 'Srta', 'Don', 'Doña', 'Dña',
  'M', 'Mme', 'Mlle', 'Monsieur', 'Madame',
  'Sig', 'Sig\\.ra', 'Signor', 'Signora', 'Dott', 'Dott\\.ssa',
  'Dhr', 'Mevr', 'Pan', 'Pani', 'Bay', 'Bayan',
  'Shri', 'Smt',
]

const GREETINGS = [
  'Dear', 'Hi', 'Hello', 'Hey', 'Thanks', 'Thank you',
  'Hallo', 'Liebe', 'Lieber', 'Sehr geehrte', 'Sehr geehrter', 'Moin', 'Servus', 'Danke',
  'Hola', 'Estimada', 'Estimado', 'Querida', 'Querido',
  'Bonjour', 'Cher', 'Chère', 'Salut',
  'Ciao', 'Caro', 'Cara', 'Gentile',
  'Olá', 'Prezado', 'Prezada',
  'Beste', 'Hoi', 'Dzień dobry', 'Merhaba', 'Sayın',
]

const NAME_WORD = "\\p{Lu}[\\p{L}'’-]+"
const NAME = `(${NAME_WORD}(?:[ \\t]+(?:(?:van|von|der|de|del|della|da|di|du|la|le|bin|al)[ \\t]+)?${NAME_WORD}){0,2})`

const TITLE_CHAIN = `(?:(?:${TITLES.join('|')})\\.?[ \\t]+)+`
const TITLE_RE = new RegExp(`(?<![\\p{L}])${TITLE_CHAIN}${NAME}`, 'gu')
const GREETING_RE = new RegExp(
  `(?<![\\p{L}])(?:${GREETINGS.join('|')})[ \\t]+(?:${TITLE_CHAIN})?${NAME}(?=[ \\t]*[,!.:\\n])`,
  'gu',
)

/** Words that commonly follow a greeting but are not names. */
const NOT_NAMES = new Set([
  'Team', 'All', 'Everyone', 'There', 'Folks', 'Guys', 'Sir', 'Madam', 'Customer', 'Client', 'Support',
  'Zusammen', 'Alle', 'Kollegen', 'Damen', 'Herren', 'Todos', 'Tous', 'Tutti', 'Allemaal', 'World', 'Welt',
])

const TITLE_SET = new Set(TITLES.map((t) => t.replace(/\\/g, '')))
const validName = (name: string): boolean => {
  const first = name.split(/\s+/)[0]
  return !NOT_NAMES.has(first) && !TITLE_SET.has(first)
}

const SIGN_OFFS = [
  'Best', 'Best regards', 'Kind regards', 'Regards', 'Warm regards', 'Cheers', 'Thanks', 'Thank you', 'Sincerely',
  'Yours sincerely', 'Yours truly', 'All the best', 'Best wishes',
  'Mit freundlichen Grüßen', 'Freundliche Grüße', 'Viele Grüße', 'Beste Grüße', 'Liebe Grüße', 'LG', 'VG', 'MfG', 'Gruß', 'Grüße',
  'Saludos', 'Un saludo', 'Atentamente', 'Cordialement', 'Bien à vous', 'Amitiés',
  'Cordiali saluti', 'Saluti', 'Distinti saluti', 'Atenciosamente', 'Abraços', 'Met vriendelijke groet',
  'Groeten', 'Pozdrawiam', 'Z poważaniem', 'Saygılarımla', 'İyi çalışmalar',
]
/** "Best regards,\nJulia Hartmann" */
const SIGN_OFF_RE = new RegExp(`(?:^|\\n)[ \\t]*(?:${SIGN_OFFS.join('|')})[ \\t]*[,!.]?[ \\t]*\\n+[ \\t]*${NAME}[ \\t]*(?=\\n|$)`, 'gu')

export function detectPeople(text: string): Span[] {
  return [
    ...regexSpans(text, TITLE_RE, 'person', { group: 1, validate: validName }),
    ...regexSpans(text, GREETING_RE, 'person', { group: 1, validate: validName }),
    ...regexSpans(text, SIGN_OFF_RE, 'person', { group: 1, validate: validName }),
  ]
}

const STREET_TYPES_AFTER =
  'Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Way|Court|Ct|Place|Pl|Square|Sq|Terrace|Close|Crescent|Parkway|Highway|Hwy'
const STREET_SUFFIX_DE = '(?:straße|strasse|str\\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee|steig|pfad|markt)'
const STREET_WORD_DE = '(?:Straße|Strasse|Str\\.|Weg|Allee|Platz|Gasse|Ring|Damm|Ufer|Chaussee)'
const POSTCODE_CITY = '(?:,?[ \\t]+(?:[A-Z]{1,2}-)?\\d{4,5}[ \\t]+\\p{Lu}[\\p{L}-]+(?:[ \\t]+\\p{Lu}[\\p{L}-]+)?)?'
const DE_PREFIX = '(?:(?:Am|An der|Im|In der|Auf der|Zum|Zur|Alte|Alter|Neue|Neuer)[ \\t]+)?'
const STREET_PREFIX =
  'Rue|Avenue|Boulevard|Bd|Calle|Avenida|Av|Avda|Paseo|Plaza|Via|Viale|Piazza|Corso|Rua|Travessa|Largo|ul\\.|ulica|Straat|Laan|Plein|Gracht|Cadde|Sokak|Sk\\.'

/** "221 Baker Street" */
const EN_ADDRESS = new RegExp(`\\b\\d{1,5}[A-Za-z]?[ \\t]+(?:\\p{Lu}[\\p{L}'-]+[ \\t]+){1,3}(?:${STREET_TYPES_AFTER})\\b\\.?`, 'gu')
/** "Hauptstraße 12a", "Am Lindenweg 4", "Berliner Straße 5" */
const DE_ADDRESS = new RegExp(
  `${DE_PREFIX}(?:\\p{Lu}\\p{L}*${STREET_SUFFIX_DE}|\\p{Lu}\\p{L}+[ \\t]+${STREET_WORD_DE})[ \\t]+\\d{1,4}[ \\t]?[a-zA-Z]?(?![\\p{L}\\p{N}])${POSTCODE_CITY}`,
  'gu',
)
/** "Rue de Rivoli 12", "Calle Mayor 5", "12 rue de Rivoli" */
const ROMANCE_ADDRESS = new RegExp(
  `(?:\\b\\d{1,4}[ \\t,]+)?\\b(?:${STREET_PREFIX})[ \\t]+(?:(?:de|del|de la|des|du|di|della|do|da|dos|das)[ \\t]+)?\\p{Lu}[\\p{L}'-]+(?:[ \\t]+\\p{Lu}[\\p{L}'-]+)?(?:[ \\t,]+(?:n[º°.]?[ \\t]*)?\\d{1,4}[a-zA-Z]?)?${POSTCODE_CITY}`,
  'gu',
)

export function detectAddresses(text: string): Span[] {
  return [
    ...regexSpans(text, EN_ADDRESS, 'address'),
    ...regexSpans(text, DE_ADDRESS, 'address'), ...regexSpans(text, ROMANCE_ADDRESS, 'address')]
}
