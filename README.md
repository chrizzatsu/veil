# Veil

**Don't leak your clients, code or API keys to AI.** Use it free: **[veiltool.vercel.app](https://veiltool.vercel.app)**

![Veil hides names, emails, IBANs and API keys before you paste into AI, then puts them back in the answer](docs/demo.gif)

*Deutsch: Kundendaten pseudonymisieren, bevor sie in die KI gehen (DSGVO im Blick). Veil behält einen Schlüssel, deshalb pseudonymisiert es und anonymisiert nicht.*

Veil swaps names, emails, phone numbers, IBANs, card numbers, addresses, API keys and your own secret words for placeholders like `[PERSON_1]` before you paste text into ChatGPT, Claude, Gemini or any other AI. When the answer comes back, paste it into Veil and every placeholder turns back into the real detail.

Everything runs in your browser. No server, no account, no tracking. Your text never leaves your device.

## Features

- **Hide → ask AI → restore.** Placeholders stay consistent across a whole conversation, so the AI understands who is who. Restoring also works when the AI reformats placeholders (`PERSON_1`, `[Person 1]`, `**[PERSON_1]**`, `\[PERSON\_1\]`).
- **Finds a lot on its own:** emails, international phone numbers, IBANs (checksum-verified), card numbers (Luhn-verified), IP addresses, street addresses, ID numbers (SSN, NINO, DNI, PAN, CPF, codice fiscale and labeled IDs), API keys and tokens (OpenAI, Anthropic, AWS, GitHub, Stripe, Slack, Google, JWT, private keys, passwords in config files), and names after greetings, titles and sign-offs.
- **Smart name detection (optional):** a multilingual AI model (`distilbert-base-multilingual-cased-ner-hrl`, about 136 MB, downloaded once) runs locally via WebAssembly and finds people, companies and places.
- **Files:** PDF, Word (.docx), text/CSV/JSON/code, and screenshots and photos through on-device OCR. For images, Veil can export a **redacted PNG** with black boxes; for PDFs a **redacted PDF** (every page rendered to an image with solid black boxes, so no hidden text survives).
- **Privacy report:** after hiding, see what you would have exposed (counts per category) and download it as a shareable PNG. Never contains the original values.
- **Replacement style:** placeholders (`[PERSON_1]`) or realistic fakes (believable names, valid-checksum IBANs and Luhn-valid cards). Both restore the same way.
- **Modes:** *reversible* (pseudonymize, default) or *final* (nothing is stored, answers cannot be restored, optional generalizing of ages and dates).
- **Templates:** Medical, Legal, HR and Developer switch on fitting detectors and extra patterns (checksum-validated German health insurance, tax ID and social security numbers, case numbers, .env secrets, DB URLs, private IPs, internal hosts).
- **Your rules:** words to always hide, words to never hide, select any text to hide it by hand.
- **Encrypted key file:** save the placeholder mapping as an AES-256-GCM file (PBKDF2, 310k iterations) to restore answers later or on another device. The optional "remember in this browser" setting is off by default and stores the mapping unencrypted, which the app says plainly.
- **12 languages:** English, Deutsch, Español, Français, Português, Italiano, Nederlands, Polski, Türkçe, 日本語, 中文, हिन्दी.
- Light and dark mode, keyboard shortcut (⌘/Ctrl + Enter to copy), keeps working without a connection once the page is open.

## Privacy, enforced by the browser

The page ships a strict Content Security Policy. It may only download its own files, the optional model from Hugging Face and OCR language packs from jsDelivr. Veil itself never sends your text anywhere. Check it yourself: open DevTools → Network while you use it. An end-to-end test (`tests/e2e/flow.spec.ts`) verifies that working with Veil makes no requests to other hosts.

Nothing but your settings is stored unless you switch on "Remember the session in this browser" (localStorage only; no cookies, no sessionStorage). The app has a Privacy dialog and links to the operator's legal notice (Impressum).

> Automatic detection is never perfect. Veil shows you every highlight before you copy, so check the result and select anything it missed.

## Run it yourself

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/, host it anywhere
npm test           # unit tests
npm run test:e2e   # end-to-end tests (uses your installed Chrome)
```

The WebAssembly runtimes (ONNX Runtime, Tesseract, pdf.js worker) are copied from `node_modules` into `public/vendor` before every dev/build run, so no code is loaded from a CDN.

## How it works

| Folder | What it does |
| --- | --- |
| `src/engine/detectors` | Rule-based detectors (regex + checksum validation, libphonenumber) |
| `src/engine/ner.ts`, `src/workers` | On-device NER model in a Web Worker (Transformers.js) |
| `src/engine/merge.ts` | Resolves overlapping findings (manual > your words > rules > model) |
| `src/engine/anonymize.ts` | Consistent placeholders, links "Daniel" to "Daniel Brooks" |
| `src/engine/restore.ts` | Puts the real values back, tolerant of AI formatting |
| `src/engine/vault.ts` | Encrypted key export/import (Web Crypto) |
| `src/extract` | PDF, DOCX and OCR text extraction, image and PDF redaction |
| `src/engine/report.ts` | Privacy report counts and the shareable PNG |
| `src/i18n` | Translations |

## Contributing

Issues and pull requests are welcome: new ID formats, better address detection, more languages.

## License

MIT

---

If Veil saved you from pasting something you shouldn't have, a ⭐ helps others find it. Made by [@chrizzatsu](https://x.com/chrizzatsu), follow for more free AI tools.
