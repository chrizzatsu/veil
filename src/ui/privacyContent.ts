export interface PrivacySection {
  readonly heading: string
  readonly body: readonly string[]
}

export interface PrivacyText {
  readonly title: string
  readonly sections: readonly PrivacySection[]
}

/** Full privacy text in German and English. All other languages show the English text. */
export const PRIVACY: Readonly<Record<'en' | 'de', PrivacyText>> = {
  en: {
    title: 'Privacy',
    sections: [
      {
        heading: 'Your text and files stay with you',
        body: [
          'Everything you type, paste or open in Veil is processed in your browser only. No text and no file is sent to us or to any other server.',
        ],
      },
      {
        heading: 'Hosting',
        body: [
          'This site is hosted on Vercel. When you open it, Vercel’s servers record technical access logs, including your IP address and the time of the request. We do not use this data to identify you.',
        ],
      },
      {
        heading: 'External hosts the page may contact',
        body: [
          'Hugging Face (huggingface.co, hf.co): only if you switch on the optional name model. The model files are downloaded once and cached in your browser. Your text is not sent there.',
          'jsDelivr (cdn.jsdelivr.net): only when you open an image. It delivers the OCR language packs for text recognition. Your image is not sent there.',
          'Everything else (code, fonts, the WebAssembly runtimes, the PDF reader) is served from this site itself. The page’s Content Security Policy blocks all other connections.',
        ],
      },
      {
        heading: 'No cookies, no tracking',
        body: ['Veil sets no cookies and uses no analytics, advertising or tracking tools.'],
      },
      {
        heading: 'What is stored in your browser',
        body: [
          'Settings (language, theme, detection options) are kept in the browser’s local storage. Your word lists and the placeholder key of the current session are stored there only if you switch on “Remember the session in this browser”; this is off by default. Nothing is stored in session storage. Downloaded model and OCR files live in the browser cache. You can delete all of it in your browser settings.',
          'The encrypted key file is only created when you download it. It never leaves your device unless you move it yourself.',
        ],
      },
      {
        heading: 'Contact',
        body: ['The operator and contact details are in the legal notice (Impressum).'],
      },
    ],
  },
  de: {
    title: 'Datenschutz',
    sections: [
      {
        heading: 'Deine Texte und Dateien bleiben bei dir',
        body: [
          'Alles, was du in Veil eingibst, einfügst oder öffnest, wird ausschließlich in deinem Browser verarbeitet. Kein Text und keine Datei wird an uns oder an einen anderen Server gesendet.',
        ],
      },
      {
        heading: 'Hosting',
        body: [
          'Diese Seite wird bei Vercel gehostet. Beim Aufruf speichern die Server von Vercel technische Zugriffsprotokolle, darunter deine IP-Adresse und den Zeitpunkt der Anfrage. Wir nutzen diese Daten nicht, um dich zu identifizieren.',
        ],
      },
      {
        heading: 'Externe Server, die die Seite kontaktieren kann',
        body: [
          'Hugging Face (huggingface.co, hf.co): nur wenn du das optionale Namensmodell einschaltest. Die Modelldateien werden einmal geladen und im Browser zwischengespeichert. Dein Text wird dorthin nicht gesendet.',
          'jsDelivr (cdn.jsdelivr.net): nur wenn du ein Bild öffnest. Von dort kommen die Sprachpakete für die Texterkennung (OCR). Dein Bild wird dorthin nicht gesendet.',
          'Alles andere (Code, Schriften, WebAssembly-Laufzeiten, PDF-Leser) liefert diese Seite selbst aus. Die Content Security Policy der Seite blockiert alle übrigen Verbindungen.',
        ],
      },
      {
        heading: 'Keine Cookies, kein Tracking',
        body: ['Veil setzt keine Cookies und nutzt keine Analyse-, Werbe- oder Tracking-Werkzeuge.'],
      },
      {
        heading: 'Was in deinem Browser gespeichert wird',
        body: [
          'Einstellungen (Sprache, Darstellung, Erkennungsoptionen) liegen im lokalen Speicher (localStorage) des Browsers. Deine Wortlisten und der Platzhalter-Schlüssel der aktuellen Sitzung werden dort nur gespeichert, wenn du „Sitzung in diesem Browser merken“ einschaltest; das ist standardmäßig aus. Der Sitzungsspeicher (sessionStorage) wird nicht verwendet. Geladene Modell- und OCR-Dateien liegen im Browser-Cache. Alles lässt sich in den Browsereinstellungen löschen.',
          'Die verschlüsselte Schlüsseldatei entsteht nur, wenn du sie herunterlädst. Sie verlässt dein Gerät nicht, außer du verschiebst sie selbst.',
        ],
      },
      {
        heading: 'Kontakt',
        body: ['Betreiber und Kontaktdaten stehen im Impressum.'],
      },
    ],
  },
}

export function privacyFor(lang: string): PrivacyText {
  return lang === 'de' ? PRIVACY.de : PRIVACY.en
}
