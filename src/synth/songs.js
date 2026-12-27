// Made by art/music/make.py. All pieces are written for this game. len = seconds of one round; the file holds a little more at both ends, so the loop has no seam.
import raatri1 from '../snd/m-raatri1.mp3';
import raatri2 from '../snd/m-raatri2.mp3';
import raatri3 from '../snd/m-raatri3.mp3';
import disco1 from '../snd/m-disco1.mp3';
import disco2 from '../snd/m-disco2.mp3';
import disco3 from '../snd/m-disco3.mp3';
import talkies1 from '../snd/m-talkies1.mp3';
import talkies2 from '../snd/m-talkies2.mp3';
import rock1 from '../snd/m-rock1.mp3';
import rock2 from '../snd/m-rock2.mp3';
import bells1 from '../snd/m-bells1.mp3';
import bells2 from '../snd/m-bells2.mp3';
import calm from '../snd/m-calm.mp3';
import sneak from '../snd/m-sneak.mp3';
import tense from '../snd/m-tense.mp3';
import chase from '../snd/m-chase.mp3';
import fight from '../snd/m-fight.mp3';
import boss from '../snd/m-boss.mp3';
import win from '../snd/m-win.mp3';
import title from '../snd/m-title.mp3';
export const SONGS = {
  raatri1: { data: raatri1, len: 53.33334, rate: 16000, t: "Midnight Veena", s: 'raatri' },
  raatri2: { data: raatri2, len: 50.0, rate: 16000, t: "Rain on Stone", s: 'raatri' },
  raatri3: { data: raatri3, len: 50.90909, rate: 16000, t: "Deep Lamp", s: 'raatri' },
  disco1: { data: disco1, len: 49.65519, rate: 16000, t: "Neon Rain", s: 'disco' },
  disco2: { data: disco2, len: 47.21312, rate: 16000, t: "Last Taxi, First Class", s: 'disco' },
  disco3: { data: disco3, len: 52.36362, rate: 16000, t: "Roller Skates at Midnight", s: 'disco' },
  talkies1: { data: talkies1, len: 54.54547, rate: 16000, t: "One Umbrella", s: 'talkies' },
  talkies2: { data: talkies2, len: 53.33334, rate: 16000, t: "A Letter from the Night Bus", s: 'talkies' },
  rock1: { data: rock1, len: 48.69566, rate: 16000, t: "Kerosene", s: 'rock' },
  rock2: { data: rock2, len: 45.71428, rate: 16000, t: "Spark Plug Boogie", s: 'rock' },
  bells1: { data: bells1, len: 54.54547, rate: 16000, t: "Four O’Clock Bells", s: 'bells' },
  bells2: { data: bells2, len: 51.92306, rate: 16000, t: "Lamp Before Dawn", s: 'bells' },
  calm: { data: calm, len: 36.92306, rate: 24000, t: "", s: '' },
  sneak: { data: sneak, len: 18.46153, rate: 24000, t: "", s: '' },
  tense: { data: tense, len: 18.46153, rate: 24000, t: "", s: '' },
  chase: { data: chase, len: 18.46153, rate: 24000, t: "", s: '' },
  fight: { data: fight, len: 18.46153, rate: 24000, t: "", s: '' },
  boss: { data: boss, len: 18.46153, rate: 24000, t: "", s: '' },
  win: { data: win, len: 8.07694, rate: 24000, t: "sting", s: '' },
  title: { data: title, len: 43.63638, rate: 24000, t: "", s: '' },
};
