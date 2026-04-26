export function tokenize(t) {
  const raw = t.split(/\s+/).map(w => w.trim()).filter(Boolean);
  const out = [];
  for (const token of raw) {
    for (const p of splitToken(token)) if (p) out.push(p);
  }
  return out;
}

function splitToken(token) {
  if (/https?:|www\.|@|^\d+\.\d+$|^\.{2,}$/.test(token)) return [token];
  const splits = [];
  for (const m of token.matchAll(/(?<=[a-zA-Z])(-)(?=[a-zA-Z])|(?<=[a-z]{2,})(\.)(?=[A-Z][a-z])/g)) {
    splits.push(m.index + 1);
  }
  if (!splits.length) return [token];
  const parts = [];
  let prev = 0;
  for (const pos of splits) { parts.push(token.slice(prev, pos)); prev = pos; }
  parts.push(token.slice(prev));
  return parts.filter(Boolean);
}
