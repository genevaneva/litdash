# LitDash

A privacy-first speed reading app for web. Upload EPUBs, PDFs, or plain text and read them with an ORP (Optimal Recognition Point) display that keeps your eyes fixed while words flash at your chosen WPM.

## What it does

- **RSVP display** with pivot highlighting — reduces eye movement fatigue
- **Context strip** — shows surrounding words so you don't lose place
- **Progress scrubbing** — click the progress bar to jump anywhere
- **Library** — saves multiple books with per-book progress
- **Themes** — 9 presets plus custom color picker
- **File support** — PDF (via pdf.js), EPUB (via JSZip), TXT, paste
- **Keyboard controls** — Space to play/pause, arrows to step
- **Wake lock** — screen stays on while reading

## Running locally

Since it's a single HTML file, just open `index.html` in a browser. For file uploads to work properly (CORS), serve it through any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

## Roadmap

- [ ] MOBI / AZW3 support
- [ ] Chunked reading mode (2–3 words at a time)
- [ ] IndexedDB storage (replace localStorage for larger books)
- [ ] Reading stats dashboard
- [ ] PWA offline support
- [ ] Cloud sync for cross-device progress
