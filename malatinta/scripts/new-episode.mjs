#!/usr/bin/env node
// Uso: npm run new-episode -- EP001 "titulo-corto" "prompt del episodio"
import fs from 'node:fs';
import path from 'node:path';
const [id, slug, ...rest] = process.argv.slice(2);
if (!/^EP\d{3}$/.test(id ?? '') || !slug) { console.error('Uso: npm run new-episode -- EP001 "titulo-corto" "prompt"'); process.exit(2); }
const dir = path.join('episodes', `${id}-${slug.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
if (fs.existsSync(dir)) { console.error(`Ya existe ${dir}`); process.exit(1); }
fs.mkdirSync(dir, {recursive: true});
fs.mkdirSync(path.join('public/episodes', id), {recursive: true});
for (const f of fs.readdirSync('templates/episode')) {
  const t = fs.readFileSync(path.join('templates/episode', f), 'utf8')
    .replaceAll('{{ID}}', id).replaceAll('{{TITLE}}', slug).replaceAll('{{PROMPT}}', rest.join(' ') || '(pendiente)');
  fs.writeFileSync(path.join(dir, f), t);
}
console.log(`Episodio creado en ${dir}\nRecursos del episodio → public/episodes/${id}/`);
