// Makes the pictures, songs and voices of tools/gemini-list.json with Google's Gemini API and puts them in assets-in/.
//   node tools/gemini.mjs list                 every prompt, whether it is there already, and the estimated price
//   node tools/gemini.mjs prompts [id|type]    the plain prompts, to paste into the Gemini app or AI Studio by hand
//   node tools/gemini.mjs make <id|type|all>   shows the number and the estimated cost, sends nothing
//   node tools/gemini.mjs make <id|type|all> --yes   does it. Finished files are skipped, so it can be run again after a stop. --again makes them anew.
//   node tools/gemini.mjs make <id> --dry      shows the request without sending it; needs no key
// The key: environment variable GEMINI_API_KEY, or one line in tools/gemini.key.txt (git ignores it). It goes to Google's address below and nowhere else.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), IN = process.env.ASSETS_IN || path.join(here, '..', 'assets-in'), D = JSON.parse(fs.readFileSync(path.join(here, 'gemini-list.json'), 'utf8')), URL_ = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const EXT = { picture: ['.jpg', '.jpeg', '.png', '.webp'], music: ['.mp3', '.wav', '.ogg', '.m4a'], voice: ['.wav', '.mp3', '.ogg', '.m4a'] }, MIME = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav' };
const price = (a) => D.usd[a.model + (a.size ? ' ' + a.size : '')] ?? 0, have = (a) => EXT[a.type].map((e) => path.join(IN, a.id + e)).find((f) => fs.existsSync(f)), usd = (v) => '$' + v.toFixed(v < 0.1 ? 4 : 2), args = process.argv.slice(2), on = (f) => args.includes(f), [cmd, what] = args.filter((x) => !x.startsWith('--'));
/** The request as the documentation of 2026-12-27 describes it. */
export function body(a) {
  if (a.type === 'picture') return { model: a.model, input: [{ type: 'text', text: a.prompt }], response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: a.aspect, image_size: a.size } };
  if (a.type === 'music') return { model: a.model, input: a.prompt };
  return { model: a.model, input: [{ type: 'user_input', content: [{ type: 'text', text: a.prompt, annotations: [{ type: 'speech_metadata', style: a.style }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: a.voice }] } };
}
function key() { const f = path.join(here, 'gemini.key.txt'), k = (process.env.GEMINI_API_KEY || (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')).trim(); if (!k) { console.log('No key found. Make one at https://aistudio.google.com/api-keys and put it alone in tools/gemini.key.txt. Do not send it to anybody, not in a chat either.'); process.exit(1); } if (/\s/.test(k)) { console.log('tools/gemini.key.txt must hold the key alone, on one line.'); process.exit(1); } return k; }
const nap = (s) => new Promise((r) => setTimeout(r, s * 1000 * +(process.env.NAP || 1)));
class Stop extends Error {}
async function make(a, k) {
  for (let n = 0; ; n++) {
    let r, t = ''; try { r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json', 'api-revision': '2026-05-20', 'x-goog-api-key': k }, body: JSON.stringify(body(a)), signal: AbortSignal.timeout(300000) }); t = await r.text(); } catch (e) { /* A paid request that got no answer may still be billed, so it is not sent again by itself. */ throw new Stop('No answer from Google: ' + (e.cause?.code || e.name) + '. Look at your usage page before you run it again.'); }
    if (r.ok) { const j = JSON.parse(t), want = a.type === 'picture' ? 'image' : 'audio', c = (j.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []).filter((x) => x.type === want && x.data).pop(); if (!c) throw new Error('no ' + want + ' came back (the safety filter may have refused it); change the prompt'); const ext = MIME[(c.mime_type || '').split(';')[0]] || EXT[a.type][0], f = path.join(IN, a.id + ext); fs.writeFileSync(f + '.part', Buffer.from(c.data, 'base64')); const old = have(a); if (old) fs.rmSync(old); fs.renameSync(f + '.part', f); return f; }
    let m = t; try { m = JSON.parse(t).error?.message || t; } catch { /* plain text */ } m = String(m).replaceAll(k, '(key)').slice(0, 300);
    if (r.status === 401 || r.status === 403 || (r.status === 400 && /api key/i.test(m))) throw new Stop('Google refused the key or the project: ' + m); if (r.status === 402) throw new Stop('Billing: ' + m);
    if (![429, 500, 502, 503, 504].includes(r.status)) throw new Error(r.status + ' ' + m); if (n === 4) throw new Stop('Still busy or over the limit after five tries: ' + m + '\nRun the same command later; finished files are kept.');
    const w = Math.min(120, +r.headers.get('retry-after') || 8 * 2 ** n); console.log(`  ${r.status}, waiting ${w} s`); await nap(w);
  }
}
const pick = (w) => { const l = w === 'all' || !w ? D.items : D.items.filter((a) => a.id === w || a.type === w); if (!l.length) { console.log('Nothing is called ' + w + '. See: node tools/gemini.mjs list'); process.exit(1); } return l; };
if (cmd === 'list') { for (const a of D.items) console.log(`${have(a) ? 'done ' : '     '} ${a.id.padEnd(22)} ${a.type.padEnd(8)} ${usd(price(a)).padEnd(8)} ${a.use}`); const l = D.items.filter((a) => !have(a)); console.log(`\n${D.items.length} files, ${l.length} missing, about ${usd(l.reduce((s, a) => s + price(a), 0))} at the paid prices of ${D.checked}.`); }
else if (cmd === 'prompts') for (const a of pick(what)) console.log(`## ${a.id}   (${a.type}${a.aspect ? ', ' + a.aspect : ''}${a.voice ? `, ${a.lang}, voice ${a.voice}, style: ${a.style}` : ''})\n${a.prompt}\n`);
else if (cmd === 'make' && what) {
  const all = pick(what), l = on('--again') ? all : all.filter((a) => !have(a)); if (on('--dry')) { for (const a of all) console.log(`POST ${URL_}\n# saves assets-in/${a.id}.*\n${JSON.stringify(body(a), null, 1)}\n`); process.exit(0); }
  console.log(`${l.length} to make, ${all.length - l.length} already there. About ${usd(l.reduce((s, a) => s + price(a), 0))} at the paid prices of ${D.checked}. Google's bill counts, not this estimate.`); if (!l.length) process.exit(0); if (!on('--yes')) { console.log('Nothing was sent. Add --yes to do it.'); process.exit(0); }
  const k = key(); fs.mkdirSync(IN, { recursive: true }); let bad = 0, spent = 0; for (const [i, a] of l.entries()) { console.log(`${i + 1}/${l.length} ${a.id}`); try { console.log('  ' + path.basename(await make(a, k))); spent += price(a); } catch (e) { bad++; console.log('  NOT MADE: ' + e.message); if (e instanceof Stop) break; } } console.log(`Made ${l.filter(have).length} of ${l.length}, about ${usd(spent)}. Next: node tools/import.cjs`); process.exitCode = bad ? 1 : 0;
} else console.log('Use: list | prompts [id|type] | make <id|type|all> [--yes] [--dry] [--again]');
