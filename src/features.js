// All features that plug in through mods.js. Order = order of the buttons in the garage.
import { Custom } from './custom.js';
import { Wardrobe } from './wardrobe.js';
import { Photo } from './photo.js';
import { Fares } from './fares.js';
import { Rank } from './rank.js';
import { Finds } from './finds.js';
import { Stunts } from './stunts.js';
import { Events } from './events.js';
import { Fight } from './fight.js';
import { Crew } from './crew.js';
import { Empire } from './empire.js';
import { Play } from './play/play.js';
import { Films } from './films.js';
import { Metro } from './play/metro.js';
import { Radio } from './radio.js';
export const LIST = [Radio, Films, Metro, Play, Crew, Empire, Custom, Wardrobe, Fares, Photo, Fight, Stunts, Events, Rank, Finds];
