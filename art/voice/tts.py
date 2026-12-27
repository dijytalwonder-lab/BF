# python -I -X utf8 tts.py <edge-tts package dir>: makes one short Kannada voice clip per line of lines.json (online Microsoft voices).
import asyncio, json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, sys.argv[1])
import edge_tts
L = json.load(open(os.path.join(here, 'lines.json'), encoding='utf-8')); V = {'m': 'kn-IN-GaganNeural', 'f': 'kn-IN-SapnaNeural'}
async def one(k, l, gate):
    async with gate:
        for n in range(5):
            try:
                await edge_tts.Communicate(l[1], V[l[0]], rate=l[3], pitch=l[4]).save(os.path.join(here, k + '.raw.tmp.mp3')); return
            except Exception as e:
                print(k, e); await asyncio.sleep(1 + n)
async def main():
    g = asyncio.Semaphore(4); await asyncio.gather(*(one(k, l, g) for k, l in L.items()))
asyncio.run(main())
