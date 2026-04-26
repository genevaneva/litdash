# LitDash

A privacy-first speed reading app for web. Upload EPUBs, PDFs, or plain text and read them with an ORP (Optimal Recognition Point) display that keeps your eyes fixed while words flash at your chosen WPM.

## What it does

- **RSVP display** with pivot highlighting — reduces eye movement fatigue
- **Context strip** — shows surrounding words so you don't lose place
- **Progress scrubbing** — click the progress bar to jump anywhere
- **Library** — saves multiple books with per-book progress via IndexedDB
- **Themes** — 9 presets plus custom color picker
- **File support** — PDF (via pdf.js), EPUB (via JSZip), TXT, paste
- **Keyboard controls** — Space to play/pause, arrows to step
- **Wake lock** — screen stays on while reading
- **Offline** — service worker caches assets for offline use

## File structure

```
litdash/
├── index.html          # App shell
├── manifest.json       # PWA manifest
├── sw.js               # Service worker
├── package.json
├── src/
│   ├── app.js          # Main bootstrap & event wiring
│   ├── db.js           # IndexedDB wrapper (books, progress, settings)
│   ├── parser.js       # PDF / EPUB / TXT file parsing
│   ├── tokenizer.js    # Word tokenization
│   ├── reader.js       # RSVP/ORP reading engine
│   ├── themes.js       # Theme presets & custom picker
│   └── ui.js           # DOM helpers & screen management
```

## Running locally

```bash
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:3000` (or `8000`). The app uses ES modules, so it must be served over HTTP — `file://` won't work.

## Roadmap

- [ ] MOBI / AZW3 support
- [ ] Chunked reading mode (2–3 words at a time)
- [ ] Reading stats dashboard
- [ ] Cloud sync for cross-device progress
