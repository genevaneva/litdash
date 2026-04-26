import { saveProgress } from './db.js';

export class Reader {
  constructor({ onRender, onFinished, onSaveIndicator }) {
    this.book = null;
    this.cursor = 0;
    this.wpm = 300;
    this.playing = false;
    this.timer = null;
    this.saveDebounce = null;
    this.onRender = onRender;
    this.onFinished = onFinished;
    this.onSaveIndicator = onSaveIndicator;
  }

  loadBook(book, progress = null) {
    this.book = book;
    this.cursor = 0;
    this.wpm = 300;
    if (progress) {
      this.cursor = Math.min(progress.cursor, book.words.length - 1);
      if (progress.wpm) this.wpm = progress.wpm;
    }
  }

  setWPM(v) { this.wpm = v; }

  start() {
    if (!this.book) return;
    if (this.cursor >= this.book.words.length) this.cursor = 0;
    this.playing = true;
    this.tick();
  }

  stop() {
    this.playing = false;
    clearTimeout(this.timer);
  }

  toggle() {
    this.playing ? this.stop() : this.start();
  }

  step(dir) {
    this.stop();
    this.cursor = Math.max(0, Math.min(this.book.words.length - 1, this.cursor + dir));
    this.render();
  }

  skip(dir) {
    this.stop();
    this.cursor = Math.max(0, Math.min(this.book.words.length - 1, this.cursor + dir * 10));
    this.render();
    this.scheduleSave();
  }

  jumpTo(pct) {
    this.stop();
    this.cursor = Math.floor(pct * this.book.words.length);
    this.render();
    this.scheduleSave();
  }

  sentenceBoundary(dir) {
    const w = this.book.words;
    let i = this.cursor + (dir > 0 ? 1 : -2);
    while (i > 0 && i < w.length) {
      if (/[.!?]$/.test(w[i])) return i + 1;
      i += dir;
    }
    return dir > 0 ? w.length - 1 : 0;
  }

  tick() {
    if (!this.playing) return;
    const words = this.book.words;
    if (this.cursor >= words.length) {
      this.stop();
      if (this.onFinished) this.onFinished();
      this.persist();
      return;
    }
    this.render();
    const word = words[this.cursor];
    const isSentenceEnd = /[.!?]$/.test(word);
    this.cursor++;
    if (this.cursor % 50 === 0) this.scheduleSave();
    this.timer = setTimeout(() => this.tick(), this.delay(word));
  }

  delay(word) {
    let d = 60000 / this.wpm;
    if (/[.!?]$/.test(word)) d *= 1.8;
    if (/[,;:]$/.test(word)) d *= 1.3;
    if (word.length <= 2) d *= 0.7;
    if (word.length >= 8) d *= 1.15;
    return d;
  }

  render() {
    if (this.onRender) this.onRender(this.cursor, this.book);
  }

  persist() {
    if (!this.book) return;
    saveProgress(this.book.id, this.cursor, this.wpm);
  }

  scheduleSave() {
    clearTimeout(this.saveDebounce);
    this.saveDebounce = setTimeout(() => {
      this.persist();
      if (this.onSaveIndicator) this.onSaveIndicator();
    }, 1500);
  }

  getOrpIndex(word) {
    const l = word.replace(/[^a-zA-Z]/g, '').length;
    if (l <= 1) return 0;
    if (l <= 5) return 1;
    if (l <= 9) return 2;
    if (l <= 13) return 3;
    return 4;
  }

  getProgress() {
    return this.book ? { cursor: this.cursor, wpm: this.wpm } : null;
  }
}
