import { getSetting, setSetting } from './db.js';

export const THEMES = [
  { id:'midnight', name:'Midnight',   bg:'#0d0d0f', surface:'#16161a', surface2:'#1e1e24', border:'#2a2a35', accent:'#e8ff5a', accent2:'#ff6b35', text:'#f0efe8', muted:'#7a7a8a', dim:'#3a3a4a' },
  { id:'paper',    name:'Paper',      bg:'#f5f0e8', surface:'#ede8de', surface2:'#e4ddd2', border:'#cec8bc', accent:'#c44b2b', accent2:'#8b3a1e', text:'#2c2418', muted:'#7a6e60', dim:'#b0a898' },
  { id:'forest',   name:'Forest',     bg:'#0e1a12', surface:'#152019', surface2:'#1c2b20', border:'#2a3d2e', accent:'#6fcf7a', accent2:'#a8e063', text:'#dff0e2', muted:'#6a8a6e', dim:'#2e4030' },
  { id:'slate',    name:'Slate',      bg:'#0f1318', surface:'#171d24', surface2:'#1e2630', border:'#2c3540', accent:'#7eb8f7', accent2:'#4a9eff', text:'#e2eaf5', muted:'#6a7d92', dim:'#2a3545' },
  { id:'dusk',     name:'Dusk',       bg:'#1a1025', surface:'#221630', surface2:'#2c1d3e', border:'#3d2a52', accent:'#d4a8ff', accent2:'#b06aff', text:'#f0e8ff', muted:'#8a6aaa', dim:'#3a2550' },
  { id:'sepia',    name:'Sepia',      bg:'#2b1f14', surface:'#362618', surface2:'#40301e', border:'#5a4028', accent:'#f0c070', accent2:'#e8903a', text:'#f5e8cc', muted:'#a08060', dim:'#4a3020' },
  { id:'ash',      name:'Ash',        bg:'#1a1a1a', surface:'#222222', surface2:'#2c2c2c', border:'#3a3a3a', accent:'#ffffff', accent2:'#c0c0c0', text:'#e8e8e8', muted:'#707070', dim:'#3a3a3a' },
  { id:'ocean',    name:'Ocean',      bg:'#051520', surface:'#081e2c', surface2:'#0d2638', border:'#163548', accent:'#00e5cc', accent2:'#00b4d8', text:'#d0f0f8', muted:'#4a8090', dim:'#102838' },
  { id:'rose',     name:'Rose',       bg:'#1a0d10', surface:'#241318', surface2:'#2e1820', border:'#42222c', accent:'#ff9fb0', accent2:'#ff607a', text:'#fce8ec', muted:'#a06070', dim:'#3a1820' },
];

const THEME_KEY = 'theme_v1';

export function applyTheme(t) {
  const r = document.documentElement.style;
  r.setProperty('--bg',       t.bg);
  r.setProperty('--surface',  t.surface);
  r.setProperty('--surface2', t.surface2);
  r.setProperty('--border',   t.border);
  r.setProperty('--accent',   t.accent);
  r.setProperty('--accent2',  t.accent2);
  r.setProperty('--text',     t.text);
  r.setProperty('--text-muted', t.muted);
  r.setProperty('--text-dim', t.dim);
  document.querySelectorAll('.theme-swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.id === (t.id || 'custom'));
  });
}

export async function saveTheme(t) {
  await setSetting(THEME_KEY, JSON.stringify(t));
}

export async function loadSavedTheme() {
  try {
    const raw = await getSetting(THEME_KEY);
    if (raw) applyTheme(JSON.parse(raw));
  } catch (_) {}
}

export function blend(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((n >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (n & 0xff) + amount));
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function buildCustomTheme(bg, text, accent, accent2) {
  const isDark = parseInt(bg.slice(1), 16) < 0x808080 * 3;
  const step = isDark ? 10 : -10;
  return {
    id: 'custom', name: 'Custom', bg,
    surface: blend(bg, step), surface2: blend(bg, step * 2),
    border: blend(bg, step * 4), accent, accent2, text,
    muted: blend(text, -60), dim: blend(bg, step * 3)
  };
}
