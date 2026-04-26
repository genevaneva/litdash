export const $ = id => document.getElementById(id);

export function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function fmtTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function showScreen(name) {
  document.querySelectorAll('.screen').forEach(el => {
    el.classList.toggle('hidden', el.id !== `${name}-screen`);
  });
}

export function renderLibrary(books, progressMap, onOpen, onDelete) {
  const section = $('lib-section');
  const list = $('lib-list');
  if (!books.length) { section.style.display = 'none'; return; }
  section.style.display = 'block';
  list.innerHTML = books.map((b, i) => {
    const p = progressMap[b.id];
    const pct = p ? Math.round(p.cursor / Math.max(b.wordCount || b.words?.length || 1, 1) * 100) : 0;
    const ico = b.title?.toLowerCase().endsWith('.pdf') ? '📄' : b.title === 'Pasted Text' ? '📝' : '📖';
    return `<div class="lib-item" data-idx="${i}">
      <span class="lib-icon">${ico}</span>
      <div class="lib-info">
        <div class="lib-title">${escHtml(b.title)}</div>
        <div class="lib-meta">${(b.wordCount || b.words?.length || 0).toLocaleString()} words · ${pct}% read</div>
        <div class="lib-progress"><div class="lib-progress-fill" style="width:${pct}%"></div></div>
      </div>
      <span class="lib-del" data-del="${i}">✕</span>
    </div>`;
  }).join('');

  list.querySelectorAll('.lib-item').forEach(el => {
    el.addEventListener('click', e => {
      const d = e.target.closest('.lib-del');
      if (d) {
        onDelete(+d.dataset.del);
      } else {
        onOpen(+el.dataset.idx);
      }
    });
  });
}

export function renderWord(cursor, book) {
  if (!book || !book.words.length) return;
  const words = book.words;
  const word = words[cursor] || '';

  const idx = getOrpIndex(word);
  $('orp-before').textContent = word.slice(0, idx);
  $('orp-pivot').textContent  = word[idx] || '';
  $('orp-after').textContent  = word.slice(idx + 1);

  const fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--word-size'));
  const cw = fs * 0.58;
  $('orp-line').style.left = `calc(50% + ${(idx - word.length / 2 + 0.5) * cw}px)`;

  $('sentence-dot').classList.toggle('visible', /[.!?]$/.test(word));

  const ctx = words.slice(Math.max(0, cursor - 4), cursor + 5);
  const rel = Math.min(cursor, 4);
  $('context-strip').innerHTML = ctx.map((w, i) =>
    i === rel ? `<span class="ctx-current">${escHtml(w)}</span>` : escHtml(w)
  ).join(' ');

  $('word-count-chip').textContent = `${(cursor + 1).toLocaleString()} / ${words.length.toLocaleString()}`;
}

export function updateProgress(cursor, book, wpm) {
  if (!book) return;
  const len = book.words.length;
  $('progress-fill').style.width = (len ? cursor / len * 100 : 0) + '%';
  $('prog-elapsed').textContent   = fmtTime(Math.round(cursor / wpm * 60));
  $('prog-remaining').textContent = '-' + fmtTime(Math.round((len - cursor) / wpm * 60));
}

export function getOrpIndex(word) {
  const l = word.replace(/[^a-zA-Z]/g, '').length;
  if (l <= 1) return 0;
  if (l <= 5) return 1;
  if (l <= 9) return 2;
  if (l <= 13) return 3;
  return 4;
}

export function flashSentence() {
  const el = $('flash-overlay');
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 80);
}

export function showSaveIndicator() {
  const el = $('save-indicator');
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1400);
}

export function buildThemeSwatches(onSelect) {
  const container = $('theme-presets');
  container.innerHTML = ''; // swatches injected by app.js with theme data
}

export function setUploadState(text) {
  $('upload-title').textContent = text;
}

export function setPlayButton(playing) {
  $('play-btn').textContent = playing ? '⏸' : '▶';
}

export function setWPM(val) {
  $('wpm-slider').value = val;
  const txt = val + ' wpm';
  $('wpm-val').textContent = txt;
  $('wpm-header').textContent = txt;
}

export function setBookTitle(title) {
  $('book-title-header').textContent = title;
}
