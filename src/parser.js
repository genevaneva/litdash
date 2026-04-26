export async function parseFile(file) {
  const n = file.name.toLowerCase();
  if (n.endsWith('.pdf')) return parsePDF(file);
  if (n.endsWith('.epub')) return parseEPUB(file);
  return file.text();
}

async function parsePDF(file) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i);
    const ct = await pg.getTextContent();
    out.push(ct.items.map(x => x.str).join(' '));
  }
  return out.join('\n');
}

async function parseEPUB(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const opfPath = Object.keys(zip.files).find(n => n.endsWith('.opf'));
  let order = [];
  if (opfPath) {
    const opf = new DOMParser().parseFromString(await zip.files[opfPath].async('text'), 'application/xml');
    const items = [...opf.querySelectorAll('manifest item')];
    const base = opfPath.includes('/') ? opfPath.split('/').slice(0, -1).join('/') + '/' : '';
    for (const ref of opf.querySelectorAll('spine itemref')) {
      const it = items.find(x => x.getAttribute('id') === ref.getAttribute('idref'));
      if (it) {
        const p = base + it.getAttribute('href');
        if (zip.files[p]) order.push(p);
      }
    }
  }
  if (!order.length) {
    order = Object.keys(zip.files).filter(n => /\.(x?html?|htm)$/i.test(n));
  }
  const parts = [];
  for (const p of order) {
    const doc = new DOMParser().parseFromString(await zip.files[p].async('text'), 'text/html');
    doc.querySelectorAll('script,style,head').forEach(e => e.remove());
    parts.push((doc.body || doc.documentElement).innerText || '');
  }
  return parts.join('\n');
}
