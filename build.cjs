// Bundles src/ into one double-clickable file: dist/play.html. Libraries are borrowed from the EternalGuardian project.
const fs = require('fs'), path = require('path'), P = 'C:/New game/EternalGuardian/node_modules/';
const r = require(P + 'esbuild').buildSync({ entryPoints: [path.join(__dirname, 'src/game.js')], bundle: true, minify: true, write: false, nodePaths: [P], target: 'es2021', loader: { '.bin': 'binary' }, logLevel: 'warning' });
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/play.html'), fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace('/*BUNDLE*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')));
console.log('dist/play.html', fs.statSync(path.join(__dirname, 'dist/play.html')).size);
