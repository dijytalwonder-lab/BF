// The stories of the invented cities: three chapters each, built from the same pieces as Bengaluru's. Sharath looks for his sister Anu through five of them (cities.js, TALE); Mysuru stands alone. Every person and gang is invented.
import { V, dist2 } from './util.js';
import { PLACES, ZONES } from './city.js';
import { CITY } from './cities.js';
import { onRoad } from './ground.js';
const W = CITY.names, title = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()), zone = (i) => ZONES[Math.min(i, ZONES.length - 1)], two = [['goon', 'goon', 'gunman'], ['goon', 'gunman', 'goon', 'goon']], three = [...two, ['goon', 'gunman', 'goon', 'goon']];
/** The pavement nearest to a landmark, or a street when the city has none of that kind. */
const mark = (kind) => { const l = CITY.landmarks.find((q) => q.kind === kind); if (!l) return zone(1).p; const q = onRoad(l.x, l.z), s = Math.sign((l.x - q.x) * -q.fz + (l.z - q.z) * q.fx) || 1, o = q.r.w / 2 + 1.3; return V(q.x - q.fz * s * o, 0, q.z + q.fx * s * o); };
/** The building blocks. rew = how many steps to go back when the player falls. */
const kit = (M) => {
  const G = M.G, say = (l) => l && G.say(l[0] === 'YOU' ? G.me() : l[0], l[1], l[2] || 6), K = {
    talk: (line, text = `See ${title(W.cafeWho)} at ${W.cafe}`) => ({ text, at: () => PLACES.shop, on: () => { G.flags.shop = false; say(line); }, done: () => G.flags.shop }),
    stash: (line, pay = 0) => ({ text: `Hide the cash at ${W.garage}`, at: () => PLACES.safe, on: () => { G.S.hot += pay; if (pay) G.ui.toast(`+₹${pay.toLocaleString('en-IN')}`); G.flags.stashed = false; say(line); }, done: () => { if (G.flags.stashed) M.carry = false; return G.flags.stashed; } }),
    go: (text, p, line, r = 26) => ({ text, at: () => p, on: () => say(line), done: () => M.near(p, r) }),
    collect: (z, n, line) => ({ text: () => `Collect from the shops on ${z.n}  ${Math.min(n, G.got || 0)}/${n}`, at: () => M.nextShop(z.id), on: () => { G.got = 0; for (const [i, s] of PLACES.shops.entries()) if (s.z === z.id) delete G.S.due[i]; if (!G.S.turf.includes(z.id)) M.take(z.id); say(line); }, done: () => G.got >= n || !M.nextShop(z.id) }),
    /** Go to a street, then fight for it. */
    street: (z, groups, l1, l2) => [K.go(`Go to ${z.n}`, z.p, l1), { text: `Take ${z.n}`, at: () => z.p, on: () => { M.won = false; say(l2); M.hold(z.n, z.p, groups, () => { M.won = true; M.take(z.id); }); }, done: () => M.won, rew: 1 }],
    beat: (text, p, kinds, line, name, pay = 0) => ({ text: () => `${text}  ${M.foes.length} left`, at: () => M.foes.find((f) => f.boss)?.p || M.foes[0]?.p, on: () => { M.gang(p(), kinds, { r0: 3, r: 12, name }); say(line); }, done: () => { if (M.foes.length) return false; if (pay) { G.S.hot += pay; G.ui.toast(`+₹${pay.toLocaleString('en-IN')}`); } return true; }, rew: 1 }),
    bank: (l1, l2, l3, pay) => [
      { text: `Go to ${W.bank}`, at: () => PLACES.bankDoor, on: () => say(l1), done: () => !!G.inside },
      { text: 'Open the vault', at: () => PLACES.vault, on: () => say(l2), use: (add) => add(PLACES.vault, 3.2, 'Open the vault', 0, () => M.crack(pay)), rew: 1 },
      { text: 'Get out of the bank', at: () => PLACES.bankOut, on: () => { G.addHeat(Math.max(0, 2.4 - G.heat)); M.carry = true; G.sound.alarm(); say(l3); }, done: () => !G.inside, rew: 2, loot: pay },
      { text: () => (G.level > 0 ? 'Lose the police. Stay out of their sight' : `Go to ${W.garage}`), at: () => (G.level > 0 ? null : PLACES.safe), done: () => G.level === 0 }],
    chase: (a, b, l1, l2, l3, pay) => [
      { text: 'Get a vehicle', at: () => G.heroCar.p, on: () => say(l1), done: () => !!G.car && G.car.kind !== 'boat' },
      { text: () => `Wreck the jeep. Ram it or shoot it  ${Math.ceil(Math.max(0, M.car?.hp ?? 0))}`, at: () => M.car?.p, on: () => { M.drop(); M.car = M.jeep(a, b, 9); M.car.hp = M.dent || 75; M.dent = 0; say(l2); }, run: () => { if (M.car?.ai?.done && M.car.hp > 0) { G.ui.toast('THE JEEP GOT THROUGH. IT WILL COME AGAIN'); M.dent = M.car.hp; M.drop(); M.step--; M.next(); } }, done: () => M.car && M.car.hp <= 0, rew: 1 },
      { text: () => `Beat the men from the jeep  ${M.foes.length} left`, at: () => M.foes[0]?.p, on: () => { M.gang(M.car.p.clone(), ['goon', 'goon', 'gunman'], { r0: 3, r: 9 }); M.drop(); say(l3); }, done: () => { if (M.foes.length) return false; G.S.hot += pay; G.ui.toast(`+₹${pay.toLocaleString('en-IN')}`); return true; }, rew: 2 }],
    /** People talking, one line after the other, while the player stands there. */
    scene: (text, p, lines, r = 9) => { let t = 0, i = -1; return { text, at: p, on: () => { t = 0; i = -1; }, done: () => { if (i < 0) { if (!M.near(p(), r) || M.foes.length) return false; i = 0; t = 0; } t -= G.fight?.dt || 1 / 60; if (t > 0) return false; if (i >= lines.length) return true; const l = lines[i++]; t = l[2] || 5; say(l); return false; } }; },
    metro: (mode, text, line) => ({ text, at: () => PLACES.metro?.p, on: () => { G.flags.metro = false; say(line); }, done: () => G.flags.metro === mode || !PLACES.metro, metro: mode }),
    last: () => ({ text: '', on: () => { M.carry = false; G.chap = 3; G.save(); G.menu('end'); G.ui.end(); }, done: () => false }) };
  return K;
};
const isle = () => PLACES.isles.find((q) => q.dock), done = (l) => l.flat().map((s, i) => (s.rew === undefined ? s : { ...s, back: Math.max(0, i - s.rew) }));
/** Out by boat, clear the island, take the box, come back. */
const voyage = (M, first, there, goods, home, pay) => { const G = M.G, q = isle(); if (!q || !PLACES.dock) return []; return [
  ...M.sailTo(q, `Sail to ${q.n}`, () => G.say(...first)),
  { text: () => `Clear ${q.n}  ${M.foes.length} left`, at: () => M.foes[0]?.p, on: () => { M.gang(q.p, ['goon', 'goon', 'gunman'], { r0: 3, r: q.r * 0.7 }); G.say(...there); }, done: () => !M.foes.length, back: 0 },
  { text: `Take ${goods}`, at: () => q.p, on: () => { M.got = false; }, use: (add) => add(q.p, 3.4, `Take ${goods}`, 1, () => { M.got = true; G.S.hot += pay; M.carry = true; G.sound.cash(); G.ui.toast(`+₹${pay.toLocaleString('en-IN')}`); }), done: () => M.got, back: 0 },
  { text: 'Go back to the shore', at: () => PLACES.dock.end, on: () => G.say(...home), done: () => { if (!M.ashore()) return false; G.bring(G.pl.p); M.carry = false; return true; } }]; };
const C = W.cafeWho, H = W.garageWho, D = W.boss;
export const ARCS = {
  hp: {
    titles: ['ONE LAST LOAD', 'THE PHOTOGRAPH', 'WHITE OUT', 'FREE ROAM'],
    end: ['हिमाचल', 'DOWN THE MOUNTAIN', 'On the back of the photograph somebody has written one word: Calcutta. You have been cold for thirteen years. The night train is warm.'],
    chapters: [
      (M) => { const K = kit(M), G = M.G; return done([
        K.talk(['TASHI AMMA', 'You are thin. Sit. So it is true, you are leaving the lorries? One last load for Seb Thakur, and then a clean life. Everybody says that sentence, son. You are the first I believe.', 10]),
        K.go(`Bring the papers to ${W.hq}`, PLACES.hq.p, [H, 'Drive softly, bhai. On this snow the brakes are only an opinion. The apples go to the Snow Line store. Do not open the boxes. I opened one once.', 9], 20),
        K.beat('Beat the men at the store', () => PLACES.hq.p, ['goon', 'goon', 'goon'], ['STORE MAN', 'You opened a box! There are no apples in that box!', 5]),
        K.scene('Look into the broken box', () => PLACES.hq.p, [['YOU', 'Gold. Under the apples. And an old register of names. Children’s names.', 5], ['YOU', '“Anu, fourteen, Bangalore, 1971. Sings.” That is my sister. That is her silver bell in the photograph.', 7], ['YOU', 'Thirteen years I drove for the men who took her.', 5]]),
        K.stash([H, 'Bhai, your face. No, do not tell me. Put the money in the wall and drink something hot.', 6], 900)]); },
      (M) => { const K = kit(M); return done([
        K.collect(zone(1), 2, ['TASHI AMMA', 'I was cook in the Thakur’s big house. Every child slept one night there and then went down the mountain. The shops in Lower Bazaar saw it all. They pay him to forget. Make them remember.', 10]),
        ...K.bank([`TASHI AMMA`, `One shopkeeper talked. The old registers are in the ${W.bank}. Page after page. Bring me 1971.`, 7], [H, 'Needle on the gold, bhai. If your fingers freeze to the dial, count that as style.', 6], [H, 'Out! The police here have only one jeep, but it has chains on the wheels!', 5], 3800),
        K.stash(['TASHI AMMA', 'Page forty. “The girl who sings, sent down with the winter lorry.” He keeps the other half with him. His lorry leaves tonight, so his guards leave too.', 8]),
        ...K.chase(zone(3).p, zone(4).p, [H, 'His jeep takes the papers to the fire. Cut it off before it finds a stove!', 6], [H, 'Green jeep! It slides worse than you do. Use that.', 5], ['JEEP DRIVER', 'I only wanted to see snow!', 4], 1800)]); },
      (M) => { const K = kit(M), gate = mark('pagoda'); return done([
        ...K.street(zone(2), two, ['TASHI AMMA', 'He has closed Lakkar Bazaar. Nobody sells, nobody walks. Open it, son. These people carry wood on their backs. They have carried enough.', 9], ['STORE MAN', 'Seb Thakur owns the snow too!', 4]),
        K.go('Go to the old wooden temple', gate, [D, 'You want your sister? Come up to the old temple. Come alone. Everybody does, in the end.', 7], 26),
        K.beat(`Beat ${title(D)}`, () => gate, ['boss', 'gunman', 'goon', 'goon'], [D, 'I moved four hundred children down this mountain. You expect me to remember one?', 6], D, 4500),
        K.scene('Ask him where she is', () => gate, [[D, 'The one who sang. Yes. The Moonlight company wanted a girl who sings. In Calcutta.', 6], ['YOU', 'Is she alive?', 3], [D, 'She bit my hand. That sort lives.', 5]], 14),
        K.talk(['TASHI AMMA', 'Calcutta! Take the shawl. Take the bread. Do not argue with an old woman, your train is leaving.', 7], `Say goodbye at ${W.cafe}`),
        K.last()]); }] },
  kol: {
    titles: ['THE GIRL WHO SANG', 'THE FIRST TRAIN', 'LAST ACT', 'FREE ROAM'],
    end: ['কলকাতা', 'CURTAIN', 'She was here for three years. She sang behind the stage, because the star could not. Then a shipping man from Bombay bought the contract, voice and all.'],
    chapters: [
      (M) => { const K = kit(M); return done([
        K.talk(['MASHIMA', 'Bangalore, by way of the mountains, for a sister! Eat first. In Calcutta nobody finds anybody on an empty stomach. The Moonlight Jatra Company? Lower your voice. Then raise it, they will think you are normal.', 10]),
        K.collect(zone(4), 2, ['GOPAL DA', 'The booksellers of College Street print his posters and his other papers also. They pay him for the honour. Ask them nicely, or ask them twice.', 8]),
        ...K.street(zone(1), two, ['MASHIMA', `Neel Babu’s ticket men own ${zone(1).n}. Take it from them, and the whole market will start to gossip. That is how we find her.`, 8], ['TICKET MAN', 'No ticket, no teeth!', 4]),
        K.stash(['GOPAL DA', 'A ticket seller says there was a girl from the south. She sang from behind the curtain. They called her Rupa. It means silver.', 8], 1000)]); },
      (M) => { const K = kit(M); return done([
        K.metro('first', 'Go down to the new metro station', ['GOPAL DA', 'Listen. The metro opens this week, the first in India. My cousin is the motorman, and tonight he has a fever and a wife. Neel Babu’s cashier rides on the test train. Drive it, dada. It is only a taxi with no steering.', 11]),
        K.beat('Catch the cashier’s men', () => PLACES.metro.p, ['goon', 'gunman', 'goon', 'goon'], ['CASHIER', 'You stopped on the line! Exactly on the line! Who are you?', 5]),
        ...K.bank(['MASHIMA', `The cashier had a key. ${W.bank}, on Theatre Road. The contracts of all his singers lie there.`, 7], [H, 'Needle on the gold, dada. My cousin says it is like stopping a train.', 5], [H, 'Run! The police are coming, and they are arguing about which way!', 5], 4200),
        K.stash(['MASHIMA', '“Rupa, singer, property of the company.” Property! And a paper with a ship on it. He knows who took her. Ask him on his own stage.', 8])]); },
      (M) => { const K = kit(M), dome = mark('memorial'); return done([
        ...K.chase(zone(0).p, zone(3).p, [H, 'He is burning the costumes and sending away the money. One jeep, down Park Street!', 6], [H, 'There! Honk all you like, dada. Nobody will know it is for him.', 5], ['TICKET MAN', 'The show must go oooon!', 4], 2400),
        ...K.street(zone(3), three, ['MASHIMA', `${zone(3).n} is full of his men tonight. Clear it. Then he has only the park to run to.`, 7], ['TICKET MAN', 'Second bell! Take your seats!', 4]),
        K.go('Go to the white palace in the park', dome, [D, 'At last, an audience. Come to the marble steps. I always wanted to die in front of a good building.', 7], 30),
        K.beat(`Beat ${title(D)}`, () => dome, ['boss', 'gunman', 'goon', 'goon'], [D, 'She had a voice like cold water. I put it behind a curtain. That was my crime, not the rest.', 7], D, 5500),
        K.scene('Ask him who took her', () => dome, [[D, 'Seth Toofani. Neptune Shipping. Bombay. He started a record company and wanted a voice for it.', 6], [D, 'She left something. The other bell. She said her brother would come for it. I laughed.', 7], ['YOU', 'Now there are two bells.', 4]], 14),
        K.talk(['MASHIMA', 'Two bells! Then she knew you would come. I have packed fish for three days. The Bombay Mail leaves in one hour, so in three.', 8], `Say goodbye at ${W.cafe}`),
        K.last()]); }] },
  mys: {
    titles: ['TEN THOUSAND BULBS', 'THE SANDALWOOD ACCOUNT', 'LIGHTS OUT', 'FREE ROAM'],
    end: ['ಮೈಸೂರು', 'EVERY BULB', 'The palace is lit again, all of it, even the bulb over the cook’s toilet. The city sleeps badly and is grateful.'],
    chapters: [
      (M) => { const K = kit(M), G = M.G; return done([
        K.talk([H, 'Welcome to Mysuru, guru. Slow down. Here even the murders wait until after lunch. Somebody at the café knew Maama.', 7]),
        K.collect(zone(0), 2, [C, 'Every shop pays for the palace bulbs. Ten thousand bulbs. Half of them are dark, and nobody asks where the money sits. Ask.', 8]),
        K.beat('Beat the bulb inspectors', () => G.pl.p, ['goon', 'goon', 'goon'], ['BULB INSPECTOR', `${title(D)} collects the light tax here. Who are you? You are not even wearing a coat.`, 6]),
        ...K.street(zone(1), two, [C, `Take ${zone(1).n}. Be polite about it. This is Mysuru.`, 5], ['DARK COAT', 'Sir, kindly lie down. We will beat you in order.', 5]),
        K.stash([H, 'I counted the bulbs once, for a bet. I lost count, the bet and a wife.', 6], 900)]); },
      (M) => { const K = kit(M); return done([
        ...K.bank([C, `The bulb money sleeps in ${W.bank}, under the name of a sandalwood soap. Wake it.`, 7], [H, 'Stop the needle on the gold, guru. Breathe through the mouth. The vault smells of soap.', 6], [H, 'Run, guru! The alarm here is so polite that it says sorry between rings.', 5], 4500),
        K.stash([C, 'There is a receipt in the bag. One jeep, every night, from the market to the shop with his name on it.', 7]),
        ...K.chase(zone(2).p, PLACES.hq.car, [H, 'His jeep leaves now. It carries the good bulbs, wrapped in silk like brides.', 6], [H, 'There! Green jeep. Mind the glass.', 4], ['JEEP DRIVER', 'Forty watts each! Do you know what you have done?', 4], 2600)]); },
      (M) => { const K = kit(M), gate = mark('palace'); return done([
        K.go('Go to the palace gate', gate, [C, 'He has cut the last wire. The palace is dark for the first time since the old king. People are standing in the rain, looking at nothing.', 9], 30),
        K.beat('Clear the palace gate', () => gate, ['goon', 'gunman', 'goon', 'goon'], ['DARK COAT', 'The palace is closed. The city is closed. You are closed.', 5]),
        ...K.street(zone(3), three, [C, `His last street is ${zone(3).n}. Take it, and he has nowhere to stand but his own shop.`, 7], ['DARK COAT', 'Mind the flower beds, please.', 4]),
        K.go(`Face ${title(D)} at ${W.hq}`, PLACES.hq.p, [D, 'You people love light so much. Have you seen the bill?', 6], 24),
        K.beat(`Beat ${title(D)}`, () => PLACES.hq.p, ['boss', 'gunman', 'goon'], [D, 'In the dark, everybody is equal. I only charge for it.', 6], D, 6000),
        K.talk([C, 'Come. Somebody has found the main switch. Bring your ears too, the whole city is going to shout.', 7], `Go back to ${W.cafe}`),
        K.last()]); }] },
  mlr: {
    titles: ['LOW TIDE', 'FISH DO NOT TALK', 'HIGH TIDE', 'FREE ROAM'],
    end: ['ಮಂಗಳೂರು', 'HOME', 'There is a small tea shop on the beach road now. Two silver bells hang over the door. When the wind comes from the sea, they ring together.'],
    chapters: [
      (M) => { const K = kit(M), light = mark('lighthouse'); return done([
        K.talk([H, 'Mangaluru, guru. Everything here is wet, salted or for sale. So you are the brother. Your sister is already here, asking questions in uniform. Go and eat first. Business after fish.', 10]),
        K.go('Go to the lighthouse', light, [C, 'The lamp on the hill blinks twice when the police boat is asleep. My cousin was the lampman. He has stopped blinking. Go and see.', 9], 28),
        K.beat('Beat the wreckers', () => light, ['goon', 'goon', 'goon', 'goon'], ['WRECKER', `${title(D)} says the light is off tonight. Ships can use their imagination.`, 6]),
        K.collect(zone(0), 2, [C, 'He is alive. Two teeth fewer, and he sings better. Now collect what the bazaar owes. They hide it under the prawns.', 8]),
        K.stash(['ANU', 'The lampman says a black car came to the harbour in 1971, with a girl in it. The driver was thin then. Now he owns the ice. Hide the money, thamma. I did not see it.', 9], 1100)]); },
      (M) => { const K = kit(M); return done([
        voyage(M, [C, 'Gold comes in on the night boats. They drop it on the island, inside fish. Big fish. Take a boat and count the fish.', 8], ['ISLAND GUARD', 'We are fishermen. Look, I have a net. I do not know how it works.', 6], 'the heavy fish', [H, 'You robbed a fish. Maama would have framed it.', 5], 4200),
        ...K.street(zone(1), two, [C, `Now they are awake. They are coming down ${zone(1).n}, and they are not singing.`, 6], ['HARBOUR MAN', 'That was my fish! I had named it!', 4]),
        K.stash([H, 'Gold inside a fish inside a sack inside my wall. If it rots I am leaving the country.', 6], 700)]); },
      (M) => { const K = kit(M), quay = CITY.landmarks.some((l) => l.kind === 'ship') ? mark('ship') : mark('crane'); return done([
        ...K.chase(zone(2).p, zone(0).p, [H, `${title(D)} is moving everything tonight, before the tide turns. One jeep. Very low on its springs.`, 7], [H, 'That one! It drives like a fridge.', 4], ['JEEP DRIVER', 'I only drive! I do not even like fish!', 4], 2800),
        ...K.street(zone(3), three, ['ANU', `He knows both of us are here now. Take ${zone(3).n}, thamma. Without it he cannot reach his own boats.`, 7], ['HARBOUR MAN', 'The tide is on our side!', 4]),
        K.go('Go down to the harbour', quay, [D, 'I remember that road. Rain, a hole, a small boy lying in the mud. I even slowed down to look.', 7], 28),
        K.beat(`Beat ${title(D)}`, () => quay, ['boss', 'gunman', 'goon', 'goon'], [D, 'I drove past you once. I should have driven over you.', 5], D, 6500),
        K.scene('Stand with your sister', () => quay, [['ANU', 'Do not kill him. I have waited thirteen years to write this report.', 6], ['ANU', 'Do you still have a limp when it rains?', 4], ['YOU', 'Only on bad roads.', 4]], 16),
        K.talk([C, 'The lamp on the hill is blinking again. He is blinking a song, the idiot. And listen, the small shop on the beach road is empty. It needs a man who gets up early. Come and eat, both of you.', 10], `Go back to ${W.cafe}`),
        K.last()]); }] },
  bom: {
    titles: ['THE LAST LOCAL', 'A DEPOSIT', 'THE GATE', 'FREE ROAM'],
    end: ['बंबई', 'FIRST LOCAL', 'The first train left at 4.15. Nobody had to pay for the air. She was free since 1975, and she was free in Bangalore, one street from the road where you fell.'],
    chapters: [
      (M) => { const K = kit(M); return done([
        K.talk([H, 'Bombay, guru! Keep one hand on your wallet and one on your kidney. A singer from the south, for Seth Toofani’s records? Ask Roshan Aunty at the café. She has buried three of his husbands. No, wait. Three of her own.', 10]),
        ...K.street(zone(0), two, [C, `Everybody pays ${title(D)} here. For the footpath, for the shade, for standing. Yesterday he charged a dead man rent. Take ${zone(0).n}.`, 9], ['RENT MAN', 'You are standing on ten rupees. Now twenty.', 5]),
        ...K.chase(zone(1).p, zone(2).p, [H, 'His rent goes round in a jeep. Let us make it go round faster.', 5], [H, 'Green jeep! Hit it like the rent is due!', 4], ['RENT MAN', 'This will be added to your bill!', 4], 2400),
        K.stash([H, 'Bombay money. Look, it is tired already.', 5])]); },
      (M) => { const K = kit(M), stn = mark('station'); return done([
        K.go('Go to the railway station', stn, [C, 'A clerk from the bank misses the last train every night, on purpose. He likes to be asked things. Find him before they do.', 8], 28),
        K.beat('Save the clerk', () => stn, ['goon', 'gunman', 'goon', 'goon'], ['BANK CLERK', 'Locker nine! It is locker nine! Please, I have a season ticket!', 5]),
        ...K.bank([C, `${W.bank}. He keeps the whole rent of the city there, sorted by how much people cried.`, 7], [H, 'Needle on the gold, guru. The clerk says it sticks. The clerk says many things.', 6], [H, 'Out, out! In Bombay the police come quickly. They live in the next lane and it is raining.', 6], 5500),
        K.stash([C, 'A singer, yes! She sang on his records for one winter. The voice is on half the radios of this city, and no name is on the label. Then she was gone. He writes everything in his rent books, that man. Even people.', 8])]); },
      (M) => { const K = kit(M), gate = mark('gateway'); return done([
        voyage(M, [C, 'He has put the rent books on a rock in the harbour, so that nobody can burn them. Take a boat. Take matches.', 7], ['RENT MAN', 'This rock is private. The water is also private.', 5], 'the rent books', ['RENT BOOK', '“Singer, one. Let go for forty thousand, to an old man from Bangalore. He wound his watch while he counted the money. She called him Maama.”', 9], 3600),
        ...K.street(zone(3), three, [C, `The whole city has heard. ${zone(3).n} has stopped paying. He is sending everybody he has.`, 7], ['RENT MAN', 'Final notice! Final notice!', 4]),
        K.go('Go to the Gateway', gate, [D, 'I built this city’s fear one rupee at a time. Come to the Gateway. Bring exact change.', 7], 28),
        K.beat(`Beat ${title(D)}`, () => gate, ['boss', 'gunman', 'gunman', 'goon'], [D, 'Do you know what a square foot costs here? You are bleeding on four of them.', 6], D, 8000),
        K.talk([C, 'So somebody bought her only to set her free! In Bangalore. Your own town, you donkey, and you walked round the whole country. Drink. Then go home.', 9], `Go back to ${W.cafe}`),
        K.last()]); }] } };
export const ARC = ARCS[CITY.id] || null;
