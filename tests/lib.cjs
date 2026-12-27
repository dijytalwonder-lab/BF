// Tests give way to everything else on the PC. Speed tests (drive, ab) need the normal priority, so they keep it.
if (!/(drive|ab)\.cjs$/.test(process.argv[1] || '') && !process.env.FULL) try { require('os').setPriority(10); } catch { /* not allowed here: run as usual */ }
// Drives the real play.html in headless Chrome over a pipe: no server, no port, sound muted.
const path = require('path'), pp = require('C:/New game/EternalGuardian/node_modules/puppeteer-core');
exports.open = async (o = {}) => {
  const b = await pp.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', pipe: true, headless: true, args: ['--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(), errs = [];
  await p.setViewport({ width: o.width || 1600, height: o.height || 900, hasTouch: !!o.hasTouch, isMobile: !!o.isMobile }); p.on('console', (m) => { if (/error|warn/i.test(m.type())) errs.push(m.text().slice(0, 500)); }); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.stack));
  if (o.pad) await p.evaluateOnNewDocument(require('./fakepad.cjs'), o.pad, !!o.plain);
  await p.goto(o.page || 'file:///C:/New%20game/BengaluruMafia/dist/' + (process.env.OUT || 'play.html'), { timeout: 90000 }); await p.waitForFunction('window.__RC', { polling: 200, timeout: 60000 }).catch((e) => { console.log(errs); throw e; });
  const js = (f, ...a) => p.evaluate(f, ...a), out = path.join(__dirname, 'shots'); require('fs').mkdirSync(out, { recursive: true });
  /** Fast-forward the world by s seconds without drawing. */
  const sim = (s) => js((s) => { const G = window.__RC; G.manual = true; for (let i = 0; i < s * 60; i++) { G.tick(1 / 60); G.input.end(); G.ui.update(1 / 60); } G.manual = false; G.last = performance.now(); }, s);
  return { b, p, js, sim, errs, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), shot: async (n) => { await p.screenshot({ path: path.join(out, n + '.png') }); } };
};
