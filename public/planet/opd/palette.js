// Every vertex stores a palette index instead of a colour, so any material can be retuned
// live from the debug panel without rebuilding a single mesh.
//
// Dominant colours, 60 / 30 / 10:
//   60  spring greens (meadow, foliage)   30  warm ivory walls + lavender streets
//   10  teal for the care pathway, with coral, violet and honey as stage accents

// Surface patterns, evaluated in the shader at screen resolution so they never blur.
export const PATTERN = { plain: 0, plaster: 1, siding: 2, shingle: 3, glass: 4, wood: 5, metal: 6, water: 7, leaf: 8, fabric: 9, brick: 10, asphalt: 11, ground: 12, skin: 13, tile: 14, blinkA: 15, blinkB: 16, lampOn: 17, petal: 18, signalR: 19, signalA: 20, signalG: 21, bark: 22, screen: 23 };

// name: [hex, roughness, metallic, emissive, pattern, family]
const T = PATTERN;
export const MATERIALS = {
  white: ['fbfaf5', .55, 0, 0, T.plain, 'Neutrals'],
  ivory: ['f7efdf', .78, 0, 0, T.plaster, 'Buildings'],
  cream: ['efe3cc', .8, 0, 0, T.plaster, 'Buildings'],
  sand: ['e2d2b4', .85, 0, 0, T.plaster, 'Buildings'],
  mint: ['cfe9df', .75, 0, 0, T.plaster, 'Buildings'],
  sky: ['bfe0ee', .75, 0, 0, T.plaster, 'Buildings'],
  peach: ['f8c9a6', .8, 0, 0, T.plaster, 'Buildings'],
  butter: ['f9dc8c', .8, 0, 0, T.plaster, 'Buildings'],
  rose: ['f2aca0', .8, 0, 0, T.plaster, 'Buildings'],
  lilac: ['c9bde8', .78, 0, 0, T.plaster, 'Buildings'],
  brick: ['d9785c', .85, 0, 0, T.brick, 'Buildings'],
  siding: ['e2866b', .8, 0, 0, T.siding, 'Buildings'],
  sidingBlue: ['8fbfd6', .8, 0, 0, T.siding, 'Buildings'],
  roofRed: ['d8604f', .72, 0, 0, T.shingle, 'Roofs'],
  roofTeal: ['2fa396', .6, 0, 0, T.shingle, 'Roofs'],
  roofViolet: ['8d7bd4', .6, 0, 0, T.shingle, 'Roofs'],
  roofBrown: ['94614a', .75, 0, 0, T.shingle, 'Roofs'],
  roofGrey: ['b9bcc6', .85, 0, 0, T.tile, 'Roofs'],
  glass: ['5fa9c9', .08, .0, 0, T.glass, 'Glass'],
  glassDark: ['35566e', .08, 0, 0, T.glass, 'Glass'],
  glassCar: ['2f4a5f', .06, 0, 0, T.plain, 'Glass'],
  teal: ['17a398', .45, 0, 0, T.plain, 'Accents'],
  tealDark: ['0f766e', .5, 0, 0, T.plain, 'Accents'],
  blue: ['3b82d6', .45, 0, 0, T.plain, 'Accents'],
  violet: ['8b6fe0', .45, 0, 0, T.plain, 'Accents'],
  coral: ['f0705a', .45, 0, 0, T.plain, 'Accents'],
  honey: ['f7b52c', .45, 0, 0, T.plain, 'Accents'],
  green: ['4fb865', .45, 0, 0, T.plain, 'Accents'],
  pink: ['f58fb0', .5, 0, 0, T.plain, 'Accents'],
  red: ['e2453c', .4, 0, 0, T.plain, 'Accents'],
  navy: ['2c3e5c', .55, 0, 0, T.plain, 'Neutrals'],
  charcoal: ['3a3f4b', .65, 0, 0, T.plain, 'Neutrals'],
  black: ['23262e', .6, 0, 0, T.plain, 'Neutrals'],
  tyre: ['2b2d35', .88, 0, 0, T.plain, 'Neutrals'],
  grey: ['a9adb8', .7, 0, 0, T.plain, 'Neutrals'],
  steel: ['c9ced6', .3, .85, 0, T.metal, 'Metals'],
  brass: ['e0b45a', .3, .85, 0, T.metal, 'Metals'],
  pole: ['eef0f2', .4, .1, 0, T.plain, 'Metals'],
  wood: ['c78d58', .75, 0, 0, T.wood, 'Wood'],
  woodLight: ['e3b680', .75, 0, 0, T.wood, 'Wood'],
  woodDark: ['8a5a3c', .8, 0, 0, T.wood, 'Wood'],
  bark: ['96694a', .9, 0, 0, T.bark, 'Wood'],
  barkLight: ['b98d63', .9, 0, 0, T.bark, 'Wood'],
  leafA: ['58b947', .8, 0, 0, T.leaf, 'Foliage'],
  leafB: ['74cc4e', .8, 0, 0, T.leaf, 'Foliage'],
  leafC: ['3f9f4b', .82, 0, 0, T.leaf, 'Foliage'],
  leafCore: ['2f7f45', .9, 0, 0, T.leaf, 'Foliage'],
  limeA: ['a3d94c', .8, 0, 0, T.leaf, 'Foliage'],
  limeB: ['c3e65c', .8, 0, 0, T.leaf, 'Foliage'],
  limeCore: ['6fae3e', .9, 0, 0, T.leaf, 'Foliage'],
  pineA: ['2f8f62', .84, 0, 0, T.leaf, 'Foliage'],
  pineB: ['46a86c', .84, 0, 0, T.leaf, 'Foliage'],
  pineCore: ['1f6b51', .9, 0, 0, T.leaf, 'Foliage'],
  blossomA: ['f9b6cb', .8, 0, 0, T.leaf, 'Foliage'],
  blossomB: ['fdd6e0', .8, 0, 0, T.leaf, 'Foliage'],
  blossomCore: ['ee9db8', .9, 0, 0, T.leaf, 'Foliage'],
  palmA: ['5fbf55', .7, 0, 0, T.leaf, 'Foliage'],
  palmB: ['86d05c', .7, 0, 0, T.leaf, 'Foliage'],
  hedge: ['4aa850', .85, 0, 0, T.leaf, 'Foliage'],
  bladeA: ['84cc56', .85, 0, 0, T.leaf, 'Foliage'],
  bladeB: ['b0e26c', .85, 0, 0, T.leaf, 'Foliage'],
  flowerWhite: ['fffdf2', .7, 0, 0, T.petal, 'Flowers'],
  flowerPink: ['ff8fb1', .7, 0, 0, T.petal, 'Flowers'],
  flowerYellow: ['ffd23f', .7, 0, 0, T.petal, 'Flowers'],
  flowerViolet: ['a98bf0', .7, 0, 0, T.petal, 'Flowers'],
  soil: ['8a6449', .95, 0, 0, T.plain, 'Ground'],
  rock: ['b4b6bd', .9, 0, 0, T.plaster, 'Ground'],
  rockDark: ['969aa6', .9, 0, 0, T.plaster, 'Ground'],
  ground: ['9cd673', .95, 0, 0, T.ground, 'Ground'],
  asphalt: ['8a8ca6', .9, 0, 0, T.asphalt, 'Ground'],
  marking: ['fdf8ec', .7, 0, 0, T.plain, 'Ground'],
  markingYellow: ['ffd066', .7, 0, 0, T.plain, 'Ground'],
  markingTeal: ['5cc9bd', .7, 0, 0, T.plain, 'Ground'],
  kerb: ['f3ecdf', .8, 0, 0, T.plain, 'Ground'],
  water: ['4cc0d6', .05, 0, 0, T.water, 'Ground'],
  lampGlow: ['fff0c4', .5, 0, 1, T.lampOn, 'Lights'],
  headlight: ['fff7dc', .2, 0, .5, T.lampOn, 'Lights'],
  taillight: ['e8322f', .3, 0, .4, T.lampOn, 'Lights'],
  sirenRed: ['ff3b30', .3, 0, 1, T.blinkA, 'Lights'],
  sirenBlue: ['2f7bff', .3, 0, 1, T.blinkB, 'Lights'],
  signalRed: ['ff4a3d', .4, 0, 1, T.signalR, 'Lights'],
  signalAmber: ['ffb627', .4, 0, 1, T.signalA, 'Lights'],
  signalGreen: ['3ddc74', .4, 0, 1, T.signalG, 'Lights'],
  screen: ['2bc4b4', .3, 0, .7, T.screen, 'Lights'],
  eye: ['2a2430', .25, 0, 0, T.plain, 'People'],
  blush: ['f59a8c', .7, 0, 0, T.skin, 'People'],
  // Outfit wardrobe, picked per person.
  skin1: ['ffdcc2', .6, 0, 0, T.skin, 'People'], skin2: ['f5c19b', .6, 0, 0, T.skin, 'People'],
  skin3: ['dd9d70', .6, 0, 0, T.skin, 'People'], skin4: ['b8764c', .6, 0, 0, T.skin, 'People'],
  skin5: ['8c5636', .6, 0, 0, T.skin, 'People'], skin6: ['63402e', .6, 0, 0, T.skin, 'People'],
  hair1: ['2b2028', .55, 0, 0, T.plain, 'People'], hair2: ['4a2f27', .55, 0, 0, T.plain, 'People'],
  hair3: ['8a5230', .55, 0, 0, T.plain, 'People'], hair4: ['d69a4c', .55, 0, 0, T.plain, 'People'],
  hair5: ['c9ccd6', .55, 0, 0, T.plain, 'People'], hair6: ['b8432f', .55, 0, 0, T.plain, 'People'],
  cloth1: ['ff7b61', .85, 0, 0, T.fabric, 'Clothes'], cloth2: ['ffc145', .85, 0, 0, T.fabric, 'Clothes'],
  cloth3: ['26b3a5', .85, 0, 0, T.fabric, 'Clothes'], cloth4: ['4c8fe8', .85, 0, 0, T.fabric, 'Clothes'],
  cloth5: ['9a7bea', .85, 0, 0, T.fabric, 'Clothes'], cloth6: ['ff93b8', .85, 0, 0, T.fabric, 'Clothes'],
  cloth7: ['fdf6e8', .85, 0, 0, T.fabric, 'Clothes'], cloth8: ['5bbf6a', .85, 0, 0, T.fabric, 'Clothes'],
  pants1: ['3d5a8c', .88, 0, 0, T.fabric, 'Clothes'], pants2: ['384056', .88, 0, 0, T.fabric, 'Clothes'],
  pants3: ['d9b98a', .88, 0, 0, T.fabric, 'Clothes'], pants4: ['7b6fa8', .88, 0, 0, T.fabric, 'Clothes'],
  pants5: ['efe6d6', .88, 0, 0, T.fabric, 'Clothes'], pants6: ['4f7f74', .88, 0, 0, T.fabric, 'Clothes'],
  shoe1: ['fdfbf6', .6, 0, 0, T.plain, 'Clothes'], shoe2: ['3b3340', .6, 0, 0, T.plain, 'Clothes'],
  shoe3: ['f0705a', .6, 0, 0, T.plain, 'Clothes'],
  car1: ['f25f4c', .22, .0, 0, T.plain, 'Cars'], car2: ['ffc233', .22, 0, 0, T.plain, 'Cars'],
  car3: ['46a6e8', .22, 0, 0, T.plain, 'Cars'], car4: ['34b89a', .22, 0, 0, T.plain, 'Cars'],
  car5: ['faf7f0', .22, 0, 0, T.plain, 'Cars'], car6: ['8f86e0', .22, 0, 0, T.plain, 'Cars'],
  car7: ['ff9a56', .22, 0, 0, T.plain, 'Cars'], car8: ['4d566b', .22, 0, 0, T.plain, 'Cars'],
};
export const NAMES = Object.keys(MATERIALS);
const INDEX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const P = name => { const i = INDEX[name]; if (i === undefined) throw new Error('No material ' + name); return i; };

// Vertex palette values from 240 up are slots, filled in per person or per car.
export const SLOT = { skin: 240, hair: 241, top: 242, bottom: 243, shoe: 244, accent: 245 };

const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
export const hexLinear = hex => [0, 2, 4].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255));

// Two rows of RGBA32F: linear colour + emissive, then roughness, metallic, pattern.
export function paletteTexels(materials = MATERIALS) {
  const out = new Float32Array(256 * 2 * 4);
  NAMES.forEach((name, i) => {
    const [hex, rough, metal, emissive, pattern] = materials[name];
    out.set([...hexLinear(hex), emissive], i * 4);
    out.set([rough, metal, pattern, 0], (256 + i) * 4);
  });
  return out;
}
