// The weapons.
/** Damage, seconds between blows, reach, magazine and reload time. push = how hard a blow throws people back, wide = hits everybody in front, cnt = thrown, counted in the save under that name. */
export const ARMS = {
  rod: { n: 'IRON ROD', d: 35, cd: 0.46, reach: 2.45, push: 1.5 }, blade: { n: 'MACHETE', d: 45, cd: 0.42, reach: 2.4, push: 1.2 },
  revolver: { n: 'REVOLVER', d: 52, cd: 0.3, mag: 6, r: 1.8, ammo: 'bullets', far: 60 }, double: { n: 'DOUBLE BARREL', d: 105, cd: 0.42, mag: 2, r: 1.3, ammo: 'shells', far: 19 },
  chain: { n: 'BICYCLE CHAIN', d: 26, cd: 0.38, reach: 3.2, push: 0.8, wide: true }, stick: { n: 'HOCKEY STICK', d: 40, cd: 0.62, reach: 2.75, push: 3, wide: true },
  bottle: { n: 'SODA BOTTLES', d: 34, cd: 0.6, cnt: 'bottles', v: 17 }, bomb: { n: 'COUNTRY BOMBS', d: 140, cd: 0.9, cnt: 'bombs', v: 14 } };
/** The order on the number keys. */
export const ORDER = ['rod', 'blade', 'revolver', 'double', 'chain', 'stick', 'bottle', 'bomb'];
export const SHORT = { rod: 'ROD', blade: 'MACHETE', revolver: 'REVOLVER', double: 'DOUBLE', chain: 'CHAIN', stick: 'HOCKEY', bottle: 'SODA', bomb: 'BOMB' };
