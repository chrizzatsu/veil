/**
 * English source strings. Every other locale must provide the same keys.
 * {name} placeholders are filled at runtime. Keep "Veil" untranslated.
 */
export const en = {
  'meta.title':
    'Veil: don’t leak your clients, code or API keys to AI',
  'meta.description':
    'Don’t leak your clients, code or API keys to ChatGPT, Claude or Gemini. Veil swaps names, emails, IBANs and secrets for placeholders before you paste, then puts them back in the answer. Runs in your browser. Free and open source.',

  'nav.how': 'How it works',
  'nav.github': 'GitHub',
  'nav.language': 'Language',
  'nav.theme': 'Switch light / dark',
  'nav.settings': 'Settings',

  'hero.badge': 'Runs 100% in your browser · Open source',
  'hero.title':
    'Don’t leak your clients, code or API keys to AI.',
  'hero.subtitle':
    'Veil swaps names, emails, IBANs and secrets for placeholders before you paste into ChatGPT, Claude or Gemini. When the answer comes back, it puts the real details back in. Nothing ever leaves your device.',

  'tabs.hide': 'Hide',
  'tabs.restore': 'Restore',
  'tabs.hideHint': 'Before you paste into AI',
  'tabs.restoreHint': 'After the AI answers',

  'session.items': '{count} hidden in this session',
  'session.new': 'New session',
  'session.newConfirm': 'Start fresh? The current placeholders can no longer be restored unless you saved the key.',
  'session.key': 'Key',

  'input.title': 'Your text',
  'input.placeholder': 'Paste an email, contract, chat log, code or notes here, or drop a file (PDF, Word, image, text).',
  'input.openFile': 'Open file',
  'input.example': 'Try an example',
  'input.clear': 'Clear',
  'input.hideSelection': 'Hide selection',
  'input.hideSelectionHint': 'Select any text on the left and hide it',
  'input.drop': 'Drop to read it locally',
  'input.reading': 'Reading {name}…',
  'input.ocr': 'Reading text from image… {percent}%',
  'input.fileError': 'Could not read this file.',
  'input.fileUnsupported': 'This file type is not supported yet. Try PDF, Word (.docx), an image or a text file.',
  'input.fileTooLarge': 'This file is larger than 50 MB.',

  'output.title': 'What the AI sees',
  'output.copy': 'Copy safe text',
  'output.copied': 'Copied',
  'output.empty': 'Your safe text appears here. Every highlighted detail on the left becomes a placeholder like [PERSON_1].',
  'output.nothingFound': 'Nothing private found. Select text on the left to hide it yourself.',
  'output.addNote': 'Add a note telling the AI to keep placeholders',
  'output.aiNote':
    'Note: some details in this text were replaced with placeholders like [PERSON_1] or [EMAIL_1] for privacy. Keep every placeholder exactly as written in your answer.',
  'output.downloadImage': 'Download redacted image',
  'output.next': 'Next: paste the AI’s answer in Restore',

  'items.title': 'Hidden details',
  'items.empty': 'Nothing hidden yet.',
  'items.placeholder': 'Placeholder',
  'items.original': 'Original',
  'items.type': 'Type',
  'items.unhide': 'Show',
  'items.unhideHint': 'Don’t hide this in this session',
  'items.ignored': 'Shown on purpose',
  'items.rehide': 'Hide again',

  'restore.inputTitle': 'The AI’s answer',
  'restore.placeholder': 'Paste the answer from ChatGPT, Claude or any other AI here.',
  'restore.outputTitle': 'With your real details',
  'restore.empty': 'Placeholders like [PERSON_1] are swapped back for the real details here.',
  'restore.copy': 'Copy answer',
  'restore.count': '{count} details restored',
  'restore.unknown': 'Not in this session: {list}. Did you start a new session or open another key?',
  'restore.noSession': 'This session has no hidden details yet. Hide something first, or open a saved key.',

  'cat.person': 'Name',
  'cat.org': 'Organisation',
  'cat.location': 'Place',
  'cat.address': 'Address',
  'cat.email': 'Email',
  'cat.phone': 'Phone',
  'cat.iban': 'IBAN',
  'cat.card': 'Card number',
  'cat.id': 'ID number',
  'cat.ip': 'IP address',
  'cat.url': 'Link',
  'cat.secret': 'Password / API key',
  'cat.custom': 'Your words',

  'model.title': 'Smart name detection',
  'model.off': 'Finds names, companies and places that rules can’t catch. One-time download of {size} MB, then it runs offline on your device.',
  'model.enable': 'Turn on',
  'model.loading': 'Downloading model… {percent}%',
  'model.ready': 'Smart name detection is on',
  'model.error': 'The model could not load: {message}',
  'model.retry': 'Try again',
  'model.short': 'Names: basic',
  'model.shortReady': 'Names: smart',

  'settings.title': 'Settings',
  'settings.close': 'Close',
  'settings.detect': 'What to hide',
  'settings.custom': 'Always hide these words',
  'settings.customHint': 'One per line: client names, project code names, internal terms.',
  'settings.allow': 'Never hide these words',
  'settings.allowHint': 'One per line: your own company, public names, product names.',
  'settings.country': 'Default country for phone numbers',
  'settings.remember': 'Remember the session in this browser',
  'settings.rememberHint': 'Off by default. When on, the key is stored in this browser’s local storage so you can restore answers after a reload.',
  'settings.model': 'Smart name detection',
  'settings.modelRemove': 'Remove downloaded model',

  'key.title': 'Session key',
  'key.intro': 'The key links each placeholder to the real detail. It exists only in this tab. Save it encrypted if you want to restore answers later or on another device.',
  'key.passphrase': 'Passphrase',
  'key.passphraseHint': 'At least 8 characters. Without it, the file is useless to anyone.',
  'key.export': 'Save encrypted key',
  'key.import': 'Open key file',
  'key.importError': 'Wrong passphrase or not a Veil key file.',
  'key.imported': 'Key opened: {count} details',
  'key.copyTable': 'Copy as table',

  'how.title': 'How it works',
  'how.step1.title': 'Paste or drop',
  'how.step1.body': 'Text, PDF, Word or a screenshot. Veil reads it inside this browser tab.',
  'how.step2.title': 'Check what gets hidden',
  'how.step2.body': 'Names, emails, phone numbers, IBANs, card numbers, addresses, API keys and your own words become placeholders. Select anything else to hide it too.',
  'how.step3.title': 'Paste the answer back',
  'how.step3.body': 'Copy the AI’s reply into Restore and every placeholder turns back into the real detail.',

  'proof.title': 'Don’t trust us. Check it.',
  'proof.body':
    'Open your browser’s developer tools, go to the Network tab and use Veil. You won’t see your text go anywhere. The code is open source, and the page blocks every outgoing connection except model downloads.',
  'proof.point1': 'No account, no tracking, no cookies',
  'proof.point2': 'Works offline once loaded',
  'proof.point3': 'Open source (MIT)',
  'proof.point4': 'The AI model runs on your device',

  'faq.title': 'Questions',
  'faq.q1': 'Does the AI still understand my text?',
  'faq.a1': 'Yes. It sees [PERSON_1] instead of a name, and the same person always gets the same placeholder. The meaning stays intact, and you get the real details back with one paste.',
  'faq.q2': 'Is it 100% safe?',
  'faq.a2': 'Nothing automatic is perfect. Veil catches most private details, and it shows you everything before you copy. Look over the highlights and select anything it missed.',
  'faq.q3': 'Which AI tools does it work with?',
  'faq.a3': 'All of them: ChatGPT, Claude, Gemini, Copilot, Mistral, local models. Veil only changes the text you copy.',
  'faq.q4': 'What does it cost?',
  'faq.a4': 'Nothing. It is free and open source. Host it yourself if you like.',

  'footer.madeBy': 'Made by {name}',
  'footer.follow': 'Follow for more free AI tools',
  'footer.license': 'Open source · MIT license',

  'toast.copied': 'Copied to clipboard',
  'toast.copyFailed': 'Copy failed. Select the text and copy it manually.',

  'example.text':
    'Hi Sarah,\n\nquick update on the Northwind deal. Daniel Brooks (daniel.brooks@northwind.com, +1 415 555 0134) signed the offer yesterday. Please send the invoice to 221 Baker Street, London and use our account GB82 WEST 1234 5698 7654 32.\n\nThe staging server is 10.0.4.17, API key sk-proj-4fKx9TQm2LbV8nRwZ3yPdA7cE1hJ6sU0.\n\nCan you draft a friendly follow-up email to Daniel?\n\nBest,\nTom Walker',

  // --- bericht-pdf-recht ---
  'report.title': 'Privacy report',
  'report.headline': 'You would have exposed:',
  'report.empty': 'Nothing found this time',
  'report.brand': 'veil by {name}',
  'report.download': 'Download report (PNG)',
  'output.downloadPdf': 'Download redacted PDF',
  'output.pdfFailed': 'Could not create the redacted PDF.',
  'footer.impressum': 'Impressum / Legal notice',
  'footer.privacy': 'Privacy',
}

export type MessageKey = keyof typeof en
export type Messages = Record<MessageKey, string>
