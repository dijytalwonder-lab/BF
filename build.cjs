// Bundles src/ into one double-clickable file: dist/play.html. Libraries are borrowed from the EternalGuardian project.
const fs = require('fs'), path = require('path'), P = 'C:/New game/EternalGuardian/node_modules/';
const r = require(P + 'esbuild').buildSync({ entryPoints: [path.join(__dirname, 'src/game.js')], bundle: true, minify: true, write: false, nodePaths: [P], target: 'es2021', loader: { '.bin': 'binary', '.mp3': 'binary', '.webp': 'dataurl', '.jpg': 'dataurl' }, logLevel: 'warning' });
const out = path.join(__dirname, 'dist', process.env.OUT || 'play.html'); /* OUT=name.tmp.html builds a private copy for a test */
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(out, fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace('/*BUNDLE*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')));
console.log(out, fs.statSync(out).size);
