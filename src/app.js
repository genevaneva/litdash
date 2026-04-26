import { Reader } from './reader.js';
import { parseFile } from './parser.js';
import { tokenize } from './tokenizer.js';
import { THEMES, applyTheme, loadSavedTheme, saveTheme, buildCustomTheme } from './themes.js';
import {
  putBook, getAllBooks, deleteBook, getAllProgress,
  saveProgress, getSetting, setSetting
} from './db.js';
import {
  $, showScreen, renderLibrary, renderWord, updateProgress,
  flashSentence, showSaveIndicator, setUploadState, setPlayButton,
  setWPM, setBookTitle, escHtml
} from './ui.js';

// ── SERVICE WORKER & INSTALL PROMPT ────────────────────────────────────────
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW failed', err));
}

let deferredInstallPrompt = null;
const installBtn = $('install-btn');

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installBtn.classList.remove('hidden');
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') installBtn.classList.add('hidden');
    deferredInstallPrompt = null;
  });
}

// ── INDEXEDDB FALLBACK CHECK ───────────────────────────────────────────────
async function checkStorage() {
  try {
    await getAllBooks();
  } catch (e) {
    console.error('IndexedDB unavailable', e);
    alert('LitDash needs browser storage to save your library. Private browsing may block this.');
  }
}

// ── WAKE LOCK ──────────────────────────────────────────────────────────────
const NoSleep = (() => {
  const MP4 = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAsxtZGF0AAACmgYF//+m3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE1NiByMjkwMSBhN2ZhMTY1IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAxOSAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiBwaWN0c3RydWN0PTAgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiByZW9yZGVyPTEgZHVwbGljYXRlX2Zlcm1jbz0wIG1lY29tcHM9MCBxdWFudGl6ZXI9MjMgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IHZieF9tYXhyYXRlPTAgdmJ2X2J1ZnNpemU9MCBuYWxfaHJkPW5vbmUgZmlsbF9kYXRhPTAgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAADJliIQAFf/+4gYHHhX+KRJdFiFFxfP7Hp5MrBfOp/QAAAMAAAMACn8rAiS3Ts8AAAO5bW9vdgAAAGxtdmhkAAAAANnbm5TZ25uUAAACYAAAKxAAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAqp0cmFrAAAAXHRraGQAAAAH2duXlNnbl5QAAAABAAAA';
  let wakeLockHandle = null;
  let vid = null;
  let enabled = false;

  function buildVideo() {
    if (vid) return;
    vid = document.createElement('video');
    vid.setAttribute('playsinline', '');
    vid.setAttribute('muted', '');
    vid.muted = true;
    vid.loop = true;
    vid.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-9999;';
    vid.src = MP4;
    document.body.appendChild(vid);
  }

  document.addEventListener('visibilitychange', async () => {
    if (!enabled) return;
    if (document.visibilityState === 'visible') {
      if ('wakeLock' in navigator) {
        try { wakeLockHandle = await navigator.wakeLock.request('screen'); } catch(_) {}
      }
      if (vid && vid.paused) { try { await vid.play(); } catch(_) {} }
    }
  });

  return {
    async enable() {
      enabled = true;
      if ('wakeLock' in navigator) {
        try { wakeLockHandle = await navigator.wakeLock.request('screen'); } catch(_) {}
      }
      buildVideo();
      try { await vid.play(); } catch(_) {}
    },
    disable() {
      enabled = false;
      if (wakeLockHandle) { try { wakeLockHandle.release(); } catch(_) {} wakeLockHandle = null; }
      if (vid) vid.pause();
    }
  };
})();

// ── APP STATE ──────────────────────────────────────────────────────────────
const reader = new Reader({
  onRender(cursor, book) {
    renderWord(cursor, book);
    updateProgress(cursor, book, reader.wpm);
    const word = book.words[cursor];
    if (word && /[.!?]$/.test(word)) flashSentence();
  },
  onFinished() {
    $('orp-before').textContent = '';
    $('orp-pivot').textContent = '✓';
    $('orp-after').textContent = '';
    $('context-strip').innerHTML = '<span>Finished! 🎉</span>';
  },
  onSaveIndicator() {
    showSaveIndicator();
  }
});

let books = [];
let progressMap = {};

// ── LIBRARY ────────────────────────────────────────────────────────────────
async function refreshLibrary() {
  books = await getAllBooks();
  progressMap = await getAllProgress();
  renderLibrary(books, progressMap, openBookByIndex, deleteBookByIndex);
}

async function deleteBookByIndex(idx) {
  const b = books[idx];
  if (!b) return;
  await deleteBook(b.id);
  books.splice(idx, 1);
  refreshLibrary();
}

async function openBookByIndex(idx) {
  const b = books[idx];
  if (!b) return;
  await openBook(b);
}

async function openBook(book) {
  reader.stop();
  const prog = progressMap[book.id] || null;
  reader.loadBook(book, prog);
  setBookTitle(book.title);
  setWPM(reader.wpm);
  renderWord(reader.cursor, book);
  updateProgress(reader.cursor, book, reader.wpm);
  showScreen('reader');
}

async function addBook(title, text) {
  const words = tokenize(text);
  if (!words.length) throw new Error('Empty');
  const id = 'book_' + Date.now();
  const book = { id, title, wordCount: words.length, addedAt: Date.now(), words };
  await putBook(book);
  books = [book, ...books.filter(b => b.title !== title)];
  refreshLibrary();
  return book;
}

// ── FILE HANDLING ──────────────────────────────────────────────────────────
const uploadZone = $('upload-zone');
const fileInput = $('file-input');

uploadZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => {
  e.preventDefault(); uploadZone.classList.remove('drag-over');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

async function handleFile(file) {
  setUploadState('Reading…');
  try {
    const text = await parseFile(file);
    const book = await addBook(file.name, text);
    await openBook(book);
    setUploadState('Upload Your Book');
    fileInput.value = '';
  } catch (err) {
    setUploadState('Error — try again');
    console.error(err);
  }
}

// ── PASTE MODAL ────────────────────────────────────────────────────────────
$('paste-btn').addEventListener('click', () => $('text-modal').classList.remove('hidden'));
$('modal-cancel').addEventListener('click', () => $('text-modal').classList.add('hidden'));
$('modal-confirm').addEventListener('click', async () => {
  const txt = $('paste-textarea').value.trim();
  if (!txt) return;
  const book = await addBook('Pasted Text', txt);
  $('text-modal').classList.add('hidden');
  $('paste-textarea').value = '';
  await openBook(book);
});

// ── READER CONTROLS ────────────────────────────────────────────────────────
$('play-btn').addEventListener('click', () => {
  reader.toggle();
  setPlayButton(reader.playing);
  if (reader.playing) NoSleep.enable(); else NoSleep.disable();
});

$('word-stage').addEventListener('click', e => {
  if (e.target.closest('.controls,.reader-header,.progress-wrap,.ctrl-btn,.wpm-controls')) return;
  reader.toggle();
  setPlayButton(reader.playing);
  if (reader.playing) NoSleep.enable(); else NoSleep.disable();
});

$('skip-back-btn').addEventListener('click', () => { reader.skip(-1); });
$('skip-fwd-btn').addEventListener('click',  () => { reader.skip(1); });

$('prev-sentence-btn').addEventListener('click', () => {
  reader.stop(); setPlayButton(false);
  reader.cursor = reader.sentenceBoundary(-1);
  renderWord(reader.cursor, reader.book);
  updateProgress(reader.cursor, reader.book, reader.wpm);
  reader.scheduleSave();
});

$('next-sentence-btn').addEventListener('click', () => {
  reader.stop(); setPlayButton(false);
  reader.cursor = reader.sentenceBoundary(1);
  renderWord(reader.cursor, reader.book);
  updateProgress(reader.cursor, reader.book, reader.wpm);
  reader.scheduleSave();
});

$('wpm-slider').addEventListener('input', () => {
  const v = +$('wpm-slider').value;
  reader.setWPM(v);
  setWPM(v);
  updateProgress(reader.cursor, reader.book, v);
  reader.scheduleSave();
});

$('back-btn').addEventListener('click', async () => {
  reader.stop(); setPlayButton(false); NoSleep.disable();
  await reader.persist();
  showScreen('upload');
  await refreshLibrary();
});

function handleProgressScrub(e) {
  if (!reader.book) return;
  const r = $('progress-track').getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
  reader.jumpTo(pct);
  setPlayButton(false);
}

$('progress-track').addEventListener('click', handleProgressScrub);
$('progress-track').addEventListener('touchstart', e => { e.preventDefault(); handleProgressScrub(e); }, { passive: false });

// ── KEYBOARD ───────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if ($('upload-screen').classList.contains('hidden')) {
    if (e.code === 'Space') { e.preventDefault(); reader.toggle(); setPlayButton(reader.playing); if (reader.playing) NoSleep.enable(); else NoSleep.disable(); }
    if (e.code === 'ArrowLeft')  { reader.stop(); setPlayButton(false); reader.step(-1); }
    if (e.code === 'ArrowRight') { reader.stop(); setPlayButton(false); reader.step(1); }
  }
});

// ── PERSISTENCE ON EXIT ────────────────────────────────────────────────────
document.addEventListener('visibilitychange', () => { if (document.hidden) { reader.stop(); setPlayButton(false); reader.persist(); } });
window.addEventListener('pagehide', () => { reader.stop(); setPlayButton(false); reader.persist(); });
window.addEventListener('beforeunload', () => { reader.persist(); });

// ── THEMES ─────────────────────────────────────────────────────────────────
function buildSwatches() {
  const container = $('theme-presets');
  container.innerHTML = THEMES.map(t => `
    <div class="theme-swatch" data-id="${t.id}" style="background:${t.bg}; border-color:${t.border}">
      <div class="swatch-preview" style="background:${t.surface}; color:${t.accent2}">
        <span style="color:${t.text}">Aa</span><span style="color:${t.accent2}">•</span>
      </div>
      <div class="swatch-name" style="color:${t.muted}">${escHtml(t.name)}</div>
    </div>
  `).join('');
  container.querySelectorAll('.theme-swatch').forEach(el => {
    el.addEventListener('click', () => {
      const t = THEMES.find(x => x.id === el.dataset.id);
      if (t) {
        applyTheme(t);
        saveTheme(t);
        $('cp-bg').value = t.bg;
        $('cp-text').value = t.text;
        $('cp-accent').value = t.accent;
        $('cp-accent2').value = t.accent2;
      }
    });
  });
}

$('theme-btn').addEventListener('click', () => $('theme-modal').classList.remove('hidden'));
$('theme-close-btn').addEventListener('click', () => $('theme-modal').classList.add('hidden'));
$('theme-modal').addEventListener('click', e => {
  if (e.target === $('theme-modal')) $('theme-modal').classList.add('hidden');
});

$('theme-apply-btn').addEventListener('click', () => {
  const bg = $('cp-bg').value;
  const text = $('cp-text').value;
  const accent = $('cp-accent').value;
  const accent2 = $('cp-accent2').value;
  const t = buildCustomTheme(bg, text, accent, accent2);
  applyTheme(t);
  saveTheme(t);
  $('theme-modal').classList.add('hidden');
});

// ── INIT ───────────────────────────────────────────────────────────────────
buildSwatches();
loadSavedTheme();
refreshLibrary();
checkStorage();
