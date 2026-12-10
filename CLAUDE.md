# veil

Open-Source-Werkzeug im Browser, das Namen, E-Mails, IBANs und Schlüssel durch Platzhalter ersetzt, bevor Text in eine KI geht, und sie in der Antwort zurücksetzt (live: veiltool.vercel.app).

## Ordner und Dateien
- `src/engine/`: Erkennung und Ersetzung (`detectors/`, `anonymize.ts`, `restore.ts`, `merge.ts`, `vault.ts` für verschlüsselte Schlüsseldatei, `ner*.ts` für lokales Namensmodell, `report.ts`).
- `src/extract/`: Text aus PDF, DOCX und OCR; Schwärzen von Bild und PDF.
- `src/workers/`, `src/ui/`, `src/i18n/` (12 Sprachen), `src/main.tsx`.
- `scripts/copy-vendor.mjs`: kopiert WASM-Laufzeiten nach `public/vendor`.
- `tests/e2e/flow.spec.ts`: Playwright, prüft auch, dass keine fremden Hosts angefragt werden. Unit-Tests liegen als `*.test.ts` neben dem Code.

## Ausführen und testen (aus package.json)
- `npm install`, `npm run dev` (http://localhost:5173), `npm run build`
- `npm test` (vitest), `npm run test:e2e` (Playwright mit installiertem Chrome), `npm run lint`

## Besonderheiten
- Alles läuft im Browser, nichts verlässt das Gerät. Strenge Content Security Policy: erlaubt nur eigene Dateien, das Modell von Hugging Face und OCR-Sprachpakete von jsDelivr. Neue Fremdhosts brauchen eine bewusste Änderung der CSP und des E2E-Tests.
- `predev`/`prebuild` kopieren Vendor-Dateien; ohne sie fehlen OCR und Modell.
- Erkennung ist nie perfekt; die Oberfläche muss jeden Treffer vor dem Kopieren zeigen.
- Gespeicherte Zuordnung im Browser ist standardmäßig aus und unverschlüsselt, das sagt die App offen.
- `coverage/`, `dist/`, `test-results/` nicht einchecken oder lesen.
