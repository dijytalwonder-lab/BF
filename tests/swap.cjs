// Safe small edit of a shared source file: node tests/swap.cjs edits.json, where edits = [[file, oldText, newText], ...]. Every oldText must occur exactly once; nothing is written otherwise.
const fs = require('fs'), path = require('path'), L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), F = {}, root = path.join(__dirname, '..');
for (const [f, a, b] of L) { const s = (F[f] ??= fs.readFileSync(path.join(root, f), 'utf8')), n = s.split(a).length - 1; if (n !== 1) { console.log('STOP', f, n + ' matches for', a.slice(0, 120)); process.exit(1); } F[f] = s.replace(a, () => b); }
for (const f in F) fs.writeFileSync(path.join(root, f), F[f]); console.log('ok', L.length);
