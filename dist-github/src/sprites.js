/* ==========================================================
   BLUNTIFY — 16-Bit Pixel-Art Sprite Library & Hoard Engine
   Hand-crafted matrix sprites -> crisp shape-rendering SVGs
   ========================================================== */

/** Render a character-matrix pixel art into an inline crisp SVG */
export function renderMatrix(grid, palette, size = 48, className = '') {
  const h = grid.length;
  const w = grid[0].length;
  const rects = [];
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    let x = 0;
    while (x < w) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) { x++; continue; }
      let run = 1;
      while (x + run < w && row[x + run] === ch) run++;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${color}"/>`);
      x += run;
    }
  }
  return `<svg class="px-sprite ${className}" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}

const INK = '#2B1710';

/** Popular tobacco brands in Spain — stylized recognizable 16-bit packs */
export const SPAIN_BRANDS = [
  { id: 'marlboro-red',   name: 'Marlboro Red',   body: '#F8F3EA', top: '#D62828', mid: '#F4A261', accent: '#FFFFFF', motif: 'roof',    init: 'M' },
  { id: 'marlboro-gold',  name: 'Marlboro Gold',  body: '#FBF7EE', top: '#D4A024', mid: '#F6E08B', accent: '#FFFFFF', motif: 'roof',    init: 'M' },
  { id: 'lucky-strike',   name: 'Lucky Strike',   body: '#F4ECDC', top: '#D93025', mid: '#2B1710', accent: '#FFFFFF', motif: 'circle',  init: 'L' },
  { id: 'camel-yellow',   name: 'Camel Yellow',   body: '#F2B830', top: '#C77B14', mid: '#6E3B16', accent: '#FFF1B8', motif: 'pyramid', init: 'C' },
  { id: 'camel-blue',     name: 'Camel Blue',     body: '#2C6CB0', top: '#1A4478', mid: '#F2C14E', accent: '#DCEBFF', motif: 'pyramid', init: 'C' },
  { id: 'chesterfield',   name: 'Chesterfield',   body: '#F6F1E6', top: '#1E3A6E', mid: '#D63E3E', accent: '#D4A53C', motif: 'band',    init: 'C' },
  { id: 'winston-red',    name: 'Winston Red',    body: '#F7F3EA', top: '#C92A2A', mid: '#E3B23C', accent: '#1E3A6E', motif: 'wing',    init: 'W' },
  { id: 'winston-blue',   name: 'Winston Blue',   body: '#F5F7FA', top: '#2458A6', mid: '#C5CED9', accent: '#E3B23C', motif: 'wing',    init: 'W' },
  { id: 'lm-red',         name: 'L&M Red',        body: '#F6F1E7', top: '#C9302C', mid: '#1E437A', accent: '#E9C46A', motif: 'crest',   init: 'L' },
  { id: 'fortuna',        name: 'Fortuna',        body: '#C8292F', top: '#991B1E', mid: '#F7F0E2', accent: '#F2C14E', motif: 'stripe',  init: 'F' },
  { id: 'ducados',        name: 'Ducados',        body: '#1A3461', top: '#102140', mid: '#E8EDF5', accent: '#D8A938', motif: 'band',    init: 'D' },
  { id: 'nobel',          name: 'Nobel',          body: '#F4ECDC', top: '#224478', mid: '#D4A642', accent: '#B83434', motif: 'shield',  init: 'N' },
  { id: 'pall-mall',      name: 'Pall Mall',      body: '#A41E2E', top: '#781420', mid: '#E3B23C', accent: '#FFF2CC', motif: 'crest',   init: 'P' },
  { id: 'philip-morris',  name: 'Philip Morris',  body: '#223E7A', top: '#162952', mid: '#DCE4F0', accent: '#D9AE43', motif: 'stripe',  init: 'P' },
  { id: 'pueblo',         name: 'Pueblo',         body: '#C9985A', top: '#D96B27', mid: '#3B6EA5', accent: '#FFF0C2', motif: 'sun',     init: 'P' },
  { id: 'custom',         name: 'Otra Marca',     body: '#F4D35E', top: '#EE6C4D', mid: '#63B995', accent: '#9B5DE5', motif: 'mystery', init: '?' },
];

export function getBrandById(id) {
  return SPAIN_BRANDS.find((b) => b.id === id) || SPAIN_BRANDS[SPAIN_BRANDS.length - 1];
}

/** 16x18 pixel tobacco pack tailored to each Spanish brand */
export function tobaccoPack(brandId, size = 44, className = '') {
  const b = getBrandById(brandId);
  const p = {
    '.': null,
    'O': INK,
    'B': b.body,
    'T': b.top,
    'M': b.mid,
    'A': b.accent,
    'S': '#D9CFC1',
    'H': '#FFFFFF',
  };

  let grid;
  switch (b.motif) {
    case 'roof':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTTTAAAATTTO.',
        '.OTTOOOOOOTTO.',
        '.OTTTBBBBTTTO.',
        '.OTTBBBBBTTTO.',
        '.OTBBBBBBBBTO.',
        '.OBBMMMMMMBBO.',
        '.OBBBBBBBBBBO.',
        '.OBBHBBBBBBBO.',
        '.OBBHMHMMBBBO.',
        '.OBBBBBBBBBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'circle':
      grid = [
        '..OOOOOOOOOO..',
        '.OOBBBBBBBBOO.',
        '.OBBHHHHBBBBO.',
        '.OBBMMMMBBBBO.',
        '.OBBBTTTTBBBO.',
        '.OBBTTTTTTBBO.',
        '.OBTTAAAATTBO.',
        '.OBTTAAAATTBO.',
        '.OBBTTTTTTBBO.',
        '.OBBBTTTTBBBO.',
        '.OBBBMMMMBBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '.OBBAAAAABBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'pyramid':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTBBBBBBBBTO.',
        '.OBBAAAAAAHBO.',
        '.OBBAAAAABBBO.',
        '.OBBBMMMBBBBO.',
        '.OBBMMMMMBBBO.',
        '.OBMMMMMMMBBO.',
        '.OBMMAAAMMBBO.',
        '.OMMMMMMMMMMO.',
        '.OBBBBBBBBBBO.',
        '.OOTTTTTTTTOO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'wing':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTTTTTTTTTHO.',
        '.OTTTAAAATTTO.',
        '.OTTTTTTTTTTO.',
        '.OOMMMMMMMMOO.',
        '.OBBAAAAABBBO.',
        '.OBBBBBBBBBBO.',
        '.OBBTTTTTBBBO.',
        '.OBBBAAABBBBO.',
        '.OBBBBBBBBBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '.OOBBBBBBBBOO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'stripe':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OBBBBBBBMMMO.',
        '.OBBBBBBMMMBO.',
        '.OBBBAAAMBBBO.',
        '.OBBMMAAABBBO.',
        '.OBMMMAAABBBO.',
        '.OMMMBBBBBBBO.',
        '.OMMBBBBBBBBO.',
        '.OBBBBBAAABBO.',
        '.OBBBBBBBBBBO.',
        '.OOTTTTTTTTOO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'shield':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTBBBBBBBBTO.',
        '.OBBBMMMMBBBO.',
        '.OBBMTTTTMBBO.',
        '.OBBMTAATMBBO.',
        '.OBBMTTTTMBBO.',
        '.OBBBMTTMBBBO.',
        '.OBBBBMMBBBBO.',
        '.OBBBBBBBBBBO.',
        '.OBBMMMMMMBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '.OOTTTTTTTTOO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'sun':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTBBBAAABBTO.',
        '.OTBBAAAAABTO.',
        '.OTBBBAAABBTO.',
        '.OOMMMMMMMMOO.',
        '.OAAAMMMMAAAO.',
        '.OBBBBBBBBBBO.',
        '.OBBTTTTTBBBO.',
        '.OBBBAAABBBBO.',
        '.OOMMMMMMMMOO.',
        '.OBBBBBBBBBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'mystery':
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTTTMMMMTTTO.',
        '.OTMMMMAAAATO.',
        '.OMMAAHHHAAAO.',
        '.OMMABBBHAAAO.',
        '.OMMBBHHBAAAO.',
        '.OMMMBHBBBBMO.',
        '.OMMMBBBBBBMO.',
        '.OTTTBHHBTTTO.',
        '.OTTTBBBBTTTO.',
        '.OAAAAMMMAAAO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ];
      break;
    case 'crest':
    default:
      grid = [
        '..OOOOOOOOOO..',
        '.OOTTTTTTTTOO.',
        '.OTTTTTTTTTHO.',
        '.OTTTMMMMTTTO.',
        '.OTTTMAAMTTTO.',
        '.OOMMMMMMMMOO.',
        '.OBBAAAAABBBO.',
        '.OBBTTTTTBBBO.',
        '.OBBBBBBBBBBO.',
        '.OBBMMMMMMBBO.',
        '.OBBBBBBBBBBO.',
        '.OSSSSSSBBBBO.',
        '.OBBBBBBBBBBO.',
        '.OOTTTTTTTTOO.',
        '..OOOOOOOOOO..',
      ];
  }
  return renderMatrix(grid, p, size, className);
}

/** Header Hippie Bluntify Emblem */
export function brandLogo(size = 28, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'Y': '#FFE066',
    'A': '#F4A261',
    'R': '#E75480',
    'G': '#43B36C',
    'E': '#257D4A',
    'M': '#94E89B',
    'H': '#FFFFFF',
  };
  const g = [
    '....OOOOOO....',
    '..OOYYYYYYOO..',
    '.OYAAAAAAAAYO.',
    '.OYAAOOOOAAYO.',
    'OYAORRRRRROAYO',
    'OYORRMMMRRROYO',
    'OYORMMGMMGRRYO',
    'OYOMGGMGMMGMYO',
    'OYOOGGEEGGGOYO',
    '.OYOOGGGGOOYO.',
    '.OYAAORROAAYO.',
    '..OOYYOOYYOO..',
    '...OOHHHHOO...',
    '....OOOOOO....',
  ];
  return renderMatrix(g, p, size, className);
}

/** Money / Bill Stack Icon (Gastos) */
export function moneyStackIcon(size = 48, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'G': '#45A863',
    'D': '#2C7543',
    'L': '#8BE08E',
    'Y': '#F7D14E',
    'B': '#C78A16',
    'C': '#FFF3B0',
    'S': '#E8F7EA',
  };
  const g = [
    '..............',
    '.....OOOOOO...',
    '...OOGGLLGGOO.',
    '..OGGLGYYGLGGO',
    '.OGGGGYCCYGGGO',
    'OOGGGGLYYLGGGO',
    'ODDDDDYYYYDDDO',
    'OLLLLLBBBBLLLO',
    'OGGGGGYYYYGGGO',
    'ODDDDDYYYYDDDO',
    'OLLLLLBBBBLLLO',
    'OGGGGGYYYYGGGO',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ];
  return renderMatrix(g, p, size, className);
}

/** Given-Away Cigarette (Cigarros Regalados) */
export function cigarroRegalado(size = 48, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'F': '#E69F4C',
    'D': '#BC7429',
    'W': '#FAF4E8',
    'S': '#E2D8C8',
    'E': '#FF6B3D',
    'Y': '#FFE066',
    'G': '#CFC8BE',
    'H': '#F26A8D',
    'P': '#FFB3C6',
  };
  const g = [
    '..........OHHO',
    '.........OHPPH',
    '..........OHHO',
    '.........GG.O.',
    '........G..G..',
    '.........GG...',
    '............O.',
    '...........OEO',
    '.........OOWYO',
    '.......OOWWWEO',
    '.....OOWWWSSOO',
    '...OOFDWWSSOO.',
    '.OOFFDFFSOO...',
    '.OODFFOOO.....',
    '..OOOO........',
  ];
  // pad rows evenly to 14
  const norm = g.map((r) => r.padEnd(14, '.').slice(0, 14));
  return renderMatrix(norm, p, size, className);
}

/** 16-bit Rolling Paper Booklet (Papelas de Fumar) */
export function papelasBooklet(size = 48, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'C': '#6FA355',
    'D': '#4A7536',
    'L': '#A2D47D',
    'Y': '#F5CF56',
    'W': '#FFFDF6',
    'S': '#E8E2D2',
    'T': '#D97B48',
  };
  const g = [
    '....OOOOOOO...',
    '...OWWWWWWWOO.',
    '..OWWSWWWWWSWO',
    '..OWWWWWWWWSWO',
    '.OOOOOSSSSSSOO',
    '.OCLLLLLLLLLCO',
    '.OCCTTTTTTTCCO',
    '.OCCYYYYYYYCCO',
    '.OCCCCCCCCCCCO',
    '.OCDDYYYYYDDCO',
    '.OCCDDDDDDDCCO',
    '.ODDDDDDDDDDDO',
    '..OOOOOOOOOOO.',
    '..............',
  ];
  return renderMatrix(g, p, size, className);
}

/** 16-bit Joint / Porro Fumado */
export function porroFumado(size = 48, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'W': '#FAF5E8',
    'S': '#DFD5C2',
    'G': '#6EC47F',
    'K': '#C99A60',
    'D': '#966B3B',
    'E': '#FF6A38',
    'Y': '#FFE066',
    'M': '#DCD7CE',
    'H': '#FFFFFF',
  };
  const g = [
    '..........MM..',
    '.........M.HM.',
    '..........MM..',
    '.........M....',
    '...........O..',
    '..........OEO.',
    '........OOWYO.',
    '......OOWWGWEO',
    '.....OWWWGGSO.',
    '...OOWWWSSOO..',
    '..OOKWSSOO....',
    '.OOKKDSO......',
    '.OODKOO.......',
    '..OOO.........',
  ];
  return renderMatrix(g, p, size, className);
}

/** 16-bit GOLDEN BLUNT (Dinero Gastado en Porros) */
export function goldenBlunt(size = 50, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'G': '#F4BE2A',
    'L': '#FFF29C',
    'D': '#B37A09',
    'B': '#7A4F05',
    'R': '#E84A5F',
    'Y': '#FFE96B',
    'W': '#FFFFFF',
  };
  const g = [
    '....W......Y..',
    '...WWW....YYY.',
    '....W......Y..',
    '...........O..',
    '.........OORO.',
    '.......OOLLYO.',
    '......OOGGLRO.',
    '....OOLLGGBO..',
    '...OGGLLGDOO..',
    '..OOGGGDDOO...',
    '.OBBGGDDOO..W.',
    '.OBBDDOO...WWW',
    '..OOOO......W.',
    '..............',
  ];
  return renderMatrix(g, p, size, className);
}

/** 16-bit Marijuana Leaf Heart (ESPECIALES) */
export function marijuanaHeart(size = 50, className = '') {
  const p = {
    '.': null,
    'O': INK,
    'R': '#E64D80',
    'P': '#FF9AB8',
    'D': '#A82E58',
    'G': '#39A861',
    'M': '#8EE88E',
    'E': '#1F6B3C',
  };
  const g = [
    '..OOO...OOO...',
    '.OPRRO.ORRRO..',
    'OPPRRROORRRRO.',
    'OPPRRRMRRRRRO.',
    'ORRRGMMMGRRRO.',
    'ORRMGGMGGMRRO.',
    '.ORGGMGGMGGO..',
    '.ORRGGGGGRRO..',
    '..ORREGERRO...',
    '...ORREERO....',
    '....OORRO.....',
    '.....ORO......',
    '......O.......',
    '..............',
  ];
  return renderMatrix(g, p, size, className);
}

/** 16-bit Lighter / Mechero with Flickering Flame */
export function lighterIcon(variant = 'default', size = 48, className = '') {
  const bodyColors = {
    default:  { B: '#EE6C3B', L: '#FFAE70', D: '#A83F1D' },
    robados:  { B: '#D94375', L: '#FF9BB8', D: '#8C2147' },
    perdidos: { B: '#B8916A', L: '#E6C9A8', D: '#785A3E' },
  };
  const bc = bodyColors[variant] || bodyColors.default;
  const p = {
    '.': null,
    'O': INK,
    'F': '#FF6B2B',
    'Y': '#FFE066',
    'W': '#FFF9D6',
    'S': '#C7CDD6',
    'H': '#EFF3F8',
    'K': '#7F8A96',
    'B': bc.B,
    'L': bc.L,
    'D': bc.D,
  };
  const g = [
    '......OO......',
    '.....OFOO.....',
    '....OFYYFO....',
    '....OFWYFO....',
    '.....OYYO.....',
    '....OOOOOO....',
    '...OSHSSKOO...',
    '...OSHSSKKO...',
    '...OOOOOOOO...',
    '...OLBBBBDO...',
    '...OLBBBBDO...',
    '...OLBBBBDO...',
    '...OLBBBBDO...',
    '...OODDDDOO...',
    '....OOOOOO....',
  ];
  return renderMatrix(g, p, size, className);
}

/** Custom Vice Pixel Icon Set (for ESPECIALES) */
export const CUSTOM_ICON_KEYS = [
  { key: 'heart-leaf',    label: 'Corazón' },
  { key: 'double-joint',  label: 'Doble Cañón' },
  { key: 'mariachis',     label: 'Mariachis' },
  { key: 'polvos',        label: 'Polvos' },
  { key: 'zip-bags',      label: 'Zip Bags' },
  { key: 'diamante-azul', label: 'Diamante Azul' },
  { key: 'special-k',     label: 'Special K' },
  { key: 'cuadro-lsd',    label: 'Cuadro LSD' },
  { key: 'coffee',        label: 'Café' },
  { key: 'potion',        label: 'Poción' },
  { key: 'mushroom',      label: 'Seta' },
  { key: 'star',          label: 'Estrella' },
  { key: 'crystal',       label: 'Cristal' },
  { key: 'pizza',         label: 'Pizza' },
  { key: 'vinyl',         label: 'Vinilo' },
  { key: 'flame',         label: 'Llama' },
  { key: 'flower',        label: 'Flor' },
  { key: 'coin',          label: 'Moneda' },
  { key: 'moon',          label: 'Luna' },
];

export function customIcon(key, size = 34, className = '') {
  if (key === 'heart-leaf') return marijuanaHeart(size, className);
  const icons = {
    coffee: {
      p: { '.': null, O: INK, W: '#FFF8EA', S: '#D9CDB8', C: '#6E3B23', M: '#DFD8CC' },
      g: [
        '...M..M..M..',
        '....M..M..M.',
        '..OOOOOOOO..',
        '.OCCCCCCCCO.',
        '.OWWWWWWWOOO',
        '.OWWWWWWWOWO',
        '.OWSSSSSSOWO',
        '.OWWWWWWWOOO',
        '..OWSSSSWO..',
        '...OOOOOO...',
        '.OOOOOOOOOO.',
        '..OOOOOOOO..',
      ],
    },
    potion: {
      p: { '.': null, O: INK, G: '#88E8C8', D: '#38A88A', C: '#C9965E', W: '#FFFFFF', R: '#EE6EA8' },
      g: [
        '....OOOO....',
        '....OCCO....',
        '....OCCO....',
        '...OOWWOO...',
        '....O..O....',
        '...OGGGOO...',
        '..OGRWRRGO..',
        '.OGGRRRRRGO.',
        '.OGRRRRRRGO.',
        '.OGDDDDDDGO.',
        '..OOOOOOOO..',
        '............',
      ],
    },
    mushroom: {
      p: { '.': null, O: INK, R: '#DF4848', W: '#FFF6E5', S: '#D9C7AA' },
      g: [
        '....OOOO....',
        '..OORRRROO..',
        '.ORWRRRRWO..',
        '.ORRRRWWRRO.',
        'ORRRWRRRRRRO',
        'OORRRRRRRROO',
        '.OOOOOOOOOO.',
        '...OWWWSO...',
        '...OWWWSO...',
        '...OWSSSO...',
        '...OOOOOO...',
        '............',
      ],
    },
    star: {
      p: { '.': null, O: INK, Y: '#FFD84D', L: '#FFF5A6', D: '#D99416' },
      g: [
        '.....OO.....',
        '....OLLO....',
        '....OYYO....',
        '.OOOYLLLOOO.',
        'OYYYYLLYYYYO',
        '.OYYYYYYYYO.',
        '..OYYDDYYO..',
        '..OYO..OYO..',
        '.OYO....OYO.',
        '.OO......OO.',
        '............',
        '............',
      ],
    },
    crystal: {
      p: { '.': null, O: INK, C: '#87E6F5', L: '#DCFAFF', D: '#3A9CB8', P: '#B47AEA' },
      g: [
        '.....OO.....',
        '....OLLO....',
        '...OLCCCO...',
        '..OLCCCCPO..',
        '..OCCPPDDO..',
        '.OLCCPPDDDO.',
        '..OCCPPDDO..',
        '...OCDDDO...',
        '....ODDO....',
        '.....OO.....',
        '............',
        '............',
      ],
    },
    pizza: {
      p: { '.': null, O: INK, C: '#D99345', Y: '#F7D052', R: '#CC3333', G: '#4C9A48' },
      g: [
        '..OOOOOOOO..',
        '.OCCCCCCCCO.',
        '.OYYYYYYYYO.',
        '..OYRYYGYO..',
        '..OYYYYYYO..',
        '...OYYRYO...',
        '...OYYYYO...',
        '....OGYO....',
        '....OYYO....',
        '.....OO.....',
        '............',
        '............',
      ],
    },
    vinyl: {
      p: { '.': null, O: INK, B: '#2B2330', G: '#4E4159', R: '#EA6D52', Y: '#FFD166' },
      g: [
        '...OOOOOO...',
        '.OOBBBGGGOO.',
        '.OBBBBBBGBO.',
        'OBBGGRRBGGBO',
        'OBBBRYYRBBBO',
        'OBBBRYYRBBBO',
        'OBBGGRRBGGBO',
        '.OBGBBBBBBO.',
        '.OOGGGBBBOO.',
        '...OOOOOO...',
        '............',
        '............',
      ],
    },
    flame: {
      p: { '.': null, O: INK, R: '#EA5328', A: '#FF9E3D', Y: '#FFE56B', W: '#FFFDF0' },
      g: [
        '.....OO.....',
        '....ORRO....',
        '...ORRARO...',
        '..ORAAYYRO..',
        '..ORAYWYRO..',
        '.ORAAYWWYRO.',
        '.ORAAYYYYRO.',
        '.ORRAAAAARO.',
        '..ORRRRRRO..',
        '...OOOOOO...',
        '............',
        '............',
      ],
    },
    flower: {
      p: { '.': null, O: INK, P: '#F48FB1', L: '#FFC1D6', Y: '#FFD54F', G: '#4CA864' },
      g: [
        '...OO..OO...',
        '..OPLOOPOO..',
        '.OPLOOOOPLO.',
        '..OOPYYPOO..',
        '.OPLYYYYPLO.',
        '..OOPYYPOO..',
        '...OOGGOO...',
        '.....OG.....',
        '...OOGGOO...',
        '....OOOO....',
        '............',
        '............',
      ],
    },
    coin: {
      p: { '.': null, O: INK, Y: '#FFD447', L: '#FFF4A8', D: '#C98A12' },
      g: [
        '...OOOOOO...',
        '..OYYYYYYO..',
        '.OYLDDDDLYO.',
        '.OYLDYYDLYO.',
        '.OYLDLYDLYO.',
        '.OYLDLYDLYO.',
        '.OYLDYYDLYO.',
        '.OYLDDDDLYO.',
        '..OYYYYYYO..',
        '...OOOOOO...',
        '............',
        '............',
      ],
    },
    moon: {
      p: { '.': null, O: INK, Y: '#FFE47A', L: '#FFF8CC', D: '#C9A43C' },
      g: [
        '....OOOOO...',
        '..OOLLYYYOO.',
        '.OLLYYDDDO..',
        '.OLYYDO.....',
        'OLYYDO......',
        'OLYYDO...O..',
        '.OLYYDO.OLO.',
        '.OLLYYDO.O..',
        '..OYYYYYOO..',
        '...OOOOOO...',
        '............',
        '............',
      ],
    },
    'double-joint': {
      p: { '.': null, O: INK, W: '#FAF4E8', S: '#DFD4C0', K: '#C99A60', D: '#8C6233', G: '#5CB874', E: '#FF6A38', Y: '#FFE066', M: '#D6D1C8' },
      g: [
        '..........M.M.',
        '.........M.M..',
        '..........M.M.',
        '........OO.OO.',
        '.......OEOOEO.',
        '.....OOWYOOWYO',
        '...OOWWWGOWSEO',
        '..OOWWGWWWWOO.',
        '.OOKKWWSSSOO..',
        '.OOKKDSSOO....',
        '.OODKDOO......',
        '..OOOO........',
      ],
    },
    mariachis: {
      p: { '.': null, O: INK, R: '#E54B4B', Y: '#FFD147', G: '#3FAE6C', B: '#8C5230', L: '#C48448', W: '#FFF8E0', C: '#F28FB1' },
      g: [
        '..OOOO..OOOO..',
        '.ORWYROOGYWRO.',
        'ORYYYGOOGCCYGO',
        'ORGGGYOOWYYYRO',
        'ORRRROOOGGGGRO',
        '.OOWO....OWOO.',
        '..OBO....OBO..',
        '..OLO....OLO..',
        '...OBO..OBO...',
        '...OLO..OLO...',
        '....OO..OO....',
        '..............',
      ],
    },
    polvos: {
      p: { '.': null, O: INK, W: '#FFFFFF', S: '#E8EDF5', D: '#C8D3E3', T: '#605264', P: '#403445', H: '#FFFDF5' },
      g: [
        '......HH......',
        '.....O..O.....',
        '....OOWWOO....',
        '...OOWWWWOO...',
        '..OOWWWSWWOO..',
        '..OWWSSWWSSOO.',
        '.OOWWSSSDWWWO.',
        'OOWWSSSDDDWWOO',
        'OOTTTTTTTTTTOO',
        'OPPPTHHHTPPPPO',
        'OPPPPPPPPPPPPO',
        '.OOOOOOOOOOOO.',
      ],
    },
    'zip-bags': {
      p: { '.': null, O: INK, R: '#D94343', B: '#3C7CC4', G: '#DCEFF7', L: '#FFFFFF', D: '#9DC4D6', S: '#B8D9E8' },
      g: [
        '.OOOOOOO......',
        '.OGGGGGO.OOOOO',
        '.ORRRRRO.OGGGO',
        '.OGGLGGO.OBBBO',
        '.OGGLLGO.OGLGO',
        '.OGGLSGO.OGGSO',
        '.OGSGGGO.OGSGO',
        '.OSSSSSO.OSSSO',
        '..OOOOO..OSSSO',
        '.........OSSSO',
        '..........OOO.',
        '..............',
      ],
    },
    'diamante-azul': {
      p: { '.': null, O: INK, B: '#2B7FE0', D: '#174A91', L: '#6EC2FF', W: '#E0F5FF', S: '#FFFFFF' },
      g: [
        '......OO......',
        '.....OWWO.....',
        '....OWLLWO....',
        '...OWLLLLBO...',
        '..OWLLBBBBBO..',
        '.OWLLBBBBBBDO.',
        'OOWWBBBBBBBDOO',
        '.OBBDDDDDDDDO.',
        '..OBBDDDDDDO..',
        '...OBBDDDDO...',
        '....OBBDDO....',
        '.....OOOO.....',
      ],
    },
    'special-k': {
      p: { '.': null, O: INK, B: '#A96E44', L: '#D99E6E', D: '#6E4022', M: '#452414', W: '#FFF3E0', K: '#2B1710', H: '#F7D052' },
      g: [
        '..OO..OO......',
        '.OMBOOBOO.....',
        '.OMMBBBLOO....',
        '.OMMBBBLLOO...',
        '.OMMBBLKLLOO..',
        '..OMMBBLLLLOO.',
        '..OMBBBLBLWWO.',
        '..OMMBBBBBWWOO',
        '..OMMBBBDDOOO.',
        '...OMBBBDDO...',
        '...OOHHHHOO...',
        '....OOOOOO....',
      ],
    },
    'cuadro-lsd': {
      p: { '.': null, O: INK, W: '#FFF6E8', R: '#EF476F', Y: '#FFD166', G: '#06D6A0', B: '#118AB2', P: '#9B5DE5', A: '#FF924C' },
      g: [
        '.O.O.O.O.O.O..',
        'OOWWWWWWWWWWOO',
        '.OWRRRAAYYGWO.',
        'OOWRRAAYYGGWOO',
        '.OWAAYYGGBBWO.',
        'OOWAYYGGBPPWOO',
        '.OWYYGGBPPWWO.',
        'OOWGGBBPPPRWOO',
        '.OWBPPPRRRAAO.',
        'OOWWWWWWWWWWOO',
        '.O.O.O.O.O.O..',
        '..............',
      ],
    },
  };
  const def = icons[key] || icons.star;
  return renderMatrix(def.g, def.p, size, className);
}

/** Trophy for Spotify Wrapped */
export function trophyIcon(size = 44, className = '') {
  const p = {
    '.': null,
    O: INK,
    Y: '#FFD447',
    L: '#FFF4A8',
    D: '#B87A0D',
    R: '#D64E83',
  };
  const g = [
    '..OOOOOOOOOO..',
    'OOYLLLLLLLLYYO',
    'O.OYLYYYYYYO.O',
    'O.OYYRRRRYYO.O',
    '.OOYYRRRRYYOO.',
    '...OYYYYYYO...',
    '....OODDOO....',
    '.....ODDO.....',
    '....OYYYYO....',
    '...OODDDDOO...',
    '..OOOOOOOOOO..',
  ].map((r) => r.padEnd(14, '.').slice(0, 14));
  return renderMatrix(g, p, size, className);
}

/** Navigation icons (compact 12x12 pixel art) */
export function navIcon(name, size = 22) {
  const sets = {
    home: {
      p: { '.': null, O: INK, R: '#E05843', Y: '#FFE066', W: '#FFF4DF', B: '#8C4B2C' },
      g: [
        '.....OO.....',
        '....ORRO....',
        '..OORRRROO..',
        '.ORRRRRRRRO.',
        'ORRRRRRRRRRO',
        '.OOWWWWWWO..',
        '.OWWBBBWWO..',
        '.OWWBYBWWO..',
        '.OWWBBBWWO..',
        '.OOOOOOOOOO.',
      ],
    },
    log: {
      p: { '.': null, O: INK, C: '#D97B48', W: '#FFF9EE', S: '#D9CBB0', L: '#709F5A' },
      g: [
        '.OOOOOOOOO..',
        'OCCWWWWWWWO.',
        'OCWSSSSSSWO.',
        'OCCWWWWWWWO.',
        'OCWLLLLSWWO.',
        'OCCWWWWWWWO.',
        'OCWSSSSSSWO.',
        'OCCWWWWWWWO.',
        'OCWWWWWWWWO.',
        '.OOOOOOOOO..',
      ],
    },
    wrapped: {
      p: { '.': null, O: INK, Y: '#FFD447', L: '#FFF2A6', D: '#C78512', R: '#E64D80' },
      g: [
        '..OOOOOOOO..',
        'OOYLLLLLYYOO',
        'O.OYLRRLYO.O',
        '.OOYLRRLYOO.',
        '...OYYYYO...',
        '....ODDO....',
        '....ODDO....',
        '...OYYYYO...',
        '..OODDDDOO..',
        '..OOOOOOOO..',
      ],
    },
    especiales: {
      p: { '.': null, O: INK, R: '#E64D80', P: '#FF9AB8', G: '#39A861', M: '#94E89B' },
      g: [
        '.OOO..OOO...',
        'OPRROORRRO..',
        'OPPRMMRRRRO.',
        'ORRGMGGRRRO.',
        '.ORGGGGRRO..',
        '..ORGGGRO...',
        '...ORERO....',
        '....ORO.....',
        '.....O......',
        '............',
      ],
    },
    gear: {
      p: { '.': null, O: INK, S: '#C8B8A2', L: '#FFF4DF', D: '#7F6854' },
      g: [
        '....OOOO....',
        '..OOSSSSOO..',
        '.OSSLOOSSO..',
        'OOSOO..OOSOO',
        'OSSLO..OSDSO',
        'OOSOO..OOSOO',
        '.OSSOODSSO..',
        '..OODDDDOO..',
        '....OOOO....',
        '............',
      ],
    },
  };
  const def = sets[name] || sets.home;
  return renderMatrix(def.g, def.p, size);
}

/* ==========================================================
   DYNAMIC PIXEL-ART BILL HOARD CANVAS ("Horda de Billetes")
   Scales dramatically as cumulative euros increase!
   ========================================================== */
export function getHoardTier(amount) {
  if (amount <= 0) return { tier: 0, label: 'Cofre vacío' };
  if (amount < 15) return { tier: 1, label: 'Primeros billetes' };
  if (amount < 40) return { tier: 2, label: 'Fajo hippie' };
  if (amount < 100) return { tier: 3, label: 'Botín respetable' };
  if (amount < 250) return { tier: 4, label: 'Tesoro del estanco' };
  if (amount < 500) return { tier: 5, label: 'Montaña dorada' };
  return { tier: 6, label: 'Horda Legendaria' };
}

/** Draw crisp pixel hoard onto any canvas element */
export function drawHoardCanvas(canvas, totalEur, opts = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Pixel grid unit
  const px = opts.compact ? 2 : 3;
  const cols = Math.floor(w / px);
  const rows = Math.floor(h / px);

  // Cozy sunset cave backdrop stripes
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#4E2A1E');
  bg.addColorStop(0.7, '#2E1811');
  bg.addColorStop(1, '#1E0F0A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Wooden floor plank
  ctx.fillStyle = '#6E3F24';
  ctx.fillRect(0, h - px * 4, w, px * 4);
  ctx.fillStyle = '#2B1710';
  ctx.fillRect(0, h - px * 4, w, px);
  ctx.fillStyle = '#8C5230';
  ctx.fillRect(0, h - px * 3, w, px);

  const floorY = rows - 4;
  const amount = Math.max(0, Number(totalEur) || 0);
  const t = opts.time || 0;

  // Empty state: dusty floor + waiting sparkle
  if (amount <= 0) {
    // tiny pixel crate
    const cx = Math.floor(cols / 2) - 6;
    const cy = floorY - 6;
    drawRectPx(ctx, cx, cy, 12, 6, '#9B6538', px);
    drawRectPx(ctx, cx + 1, cy + 1, 10, 4, '#C4884E', px);
    drawRectPx(ctx, cx, cy + 2, 12, 1, '#2B1710', px);
    if (!opts.compact) {
      drawSparkle(ctx, Math.floor(cols / 2), floorY - 12 + Math.round(Math.sin(t * 2.5) * 1), '#FFE066', px);
    }
    return;
  }

  // Determine count of bill bundles & loose bills/coins
  // Logarithmic + linear blend so even 5€ looks satisfying and 500€ looks HUGE!
  const bundleCount = Math.min(48, Math.max(1, Math.round(Math.sqrt(amount) * 2.1)));
  const coinCount = Math.min(28, Math.max(2, Math.round(Math.sqrt(amount) * 1.4)));

  // Deterministic pseudo-random seeded by index so pile never flickers randomly
  const rand = (seed) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Build mountain profile centered on canvas
  const center = Math.floor(cols / 2);
  const maxWidth = Math.min(cols - 6, Math.max(14, Math.floor(14 + bundleCount * 1.4)));
  const placed = [];

  for (let i = 0; i < bundleCount; i++) {
    // Pyramid distribution: earlier bundles form wide base, later bundles rise high
    const layer = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
    const layerStart = (layer * (layer + 1)) / 2;
    const inLayer = i - layerStart;
    const maxInLayer = Math.max(1, Math.floor(maxWidth / 9) - Math.floor(layer * 0.55));
    const spread = Math.max(2, maxWidth - layer * 6);

    const bxBase = center - Math.floor(spread / 2) + Math.floor(rand(i + 1) * Math.max(1, spread - 9));
    const bx = Math.max(2, Math.min(cols - 12, bxBase + (inLayer % 2 === 0 ? -1 : 1)));
    const stackRow = Math.floor(i / Math.max(2, maxInLayer));
    const by = Math.max(4, floorY - 4 - stackRow * 3 - (rand(i * 3) > 0.65 ? 1 : 0));

    // Bill color evolves with spending tier (5€ grey-peach, 10€ rose, 20€ sky, 50€ orange, 100€ green, 200€ gold!)
    let color = { top: '#68C276', side: '#3B8A4A', light: '#A5EDAB', band: '#F7D14E' };
    if (i % 7 === 0 && amount >= 20) color = { top: '#E88B4D', side: '#A85624', light: '#FFC594', band: '#FFF2A6' };
    if (i % 5 === 0 && amount >= 50) color = { top: '#5CA5DC', side: '#2D6696', light: '#A8DCFF', band: '#FFE066' };
    if (i % 9 === 0 && amount >= 100) color = { top: '#E2719B', side: '#99375C', light: '#FFB5D0', band: '#FFE87A' };
    if (i % 6 === 0 && amount >= 250) color = { top: '#F5C438', side: '#A8790A', light: '#FFF3A8', band: '#FFFFFF' };

    placed.push({ bx, by, color, i });
  }

  // Sort bottom-to-top so upper bills overlap cleanly
  placed.sort((a, b) => a.by - b.by);
  const topY = placed.length ? Math.min(...placed.map((p) => p.by)) : floorY - 6;

  // Ambient aura glow behind massive hoards
  if (amount >= 100 && !opts.compact) {
    const aura = ctx.createRadialGradient(w / 2, topY * px + 14, 6, w / 2, topY * px + 14, w * 0.42);
    aura.addColorStop(0, 'rgba(255, 224, 102, 0.35)');
    aura.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
  }

  // Draw pixel bill bundles (reverse sort so bottom draws first, top overlaps)
  for (let idx = placed.length - 1; idx >= 0; idx--) {
    const { bx, by, color, i } = placed[idx];
    const bounce = opts.dropAnim && idx < 4 ? Math.round(Math.sin((opts.dropAnim) * Math.PI) * -4) : 0;
    const y = by + bounce;
    // Outline
    drawRectPx(ctx, bx, y, 10, 4, '#2B1710', px);
    // Top face
    drawRectPx(ctx, bx + 1, y, 8, 2, color.top, px);
    // Highlight pixel
    drawRectPx(ctx, bx + 1, y, 3, 1, color.light, px);
    // Side/bottom depth
    drawRectPx(ctx, bx + 1, y + 2, 8, 1, color.side, px);
    // Paper currency band
    drawRectPx(ctx, bx + 4, y, 2, 3, color.band, px);
    // Subtle tiny bill corner edge
    if (i % 3 === 0) drawRectPx(ctx, bx + 9, y + 1, 1, 2, '#2B1710', px);
  }

  // Scattered shining pixel coins
  for (let c = 0; c < coinCount; c++) {
    const cx = Math.max(2, Math.min(cols - 4, center - Math.floor(maxWidth / 2) - 2 + Math.floor(rand(c * 17 + 9) * (maxWidth + 4))));
    const cy = Math.max(topY + 1, floorY - 2 - Math.floor(rand(c * 23 + 3) * Math.max(2, (floorY - topY) * 0.55)));
    drawRectPx(ctx, cx, cy, 3, 3, '#2B1710', px);
    drawRectPx(ctx, cx + 1, cy, 1, 2, '#FFF29C', px);
    drawRectPx(ctx, cx, cy + 1, 2, 1, '#F4BE2A', px);
    drawRectPx(ctx, cx + 1, cy + 2, 1, 1, '#B37A09', px);
  }

  // Crown on top for legendary hoard (>= 400€)
  if (amount >= 400 && !opts.compact) {
    const crX = center - 4;
    const crY = Math.max(2, topY - 5 + Math.round(Math.sin(t * 3) * 0.6));
    const crown = [
      'O..OO..O',
      'OYOOYOYO',
      'OYLYYLYO',
      'OYYYYYYO',
      'OORGGYOO',
      'OOOOOOOO',
    ];
    const cp = { '.': null, O: '#2B1710', Y: '#FFD447', L: '#FFF5A6', R: '#E64D80', G: '#45C474' };
    crown.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const col = cp[row[rx]];
        if (col) drawRectPx(ctx, crX + rx, crY + ry, 1, 1, col, px);
      }
    });
  }

  // Animated twinkling pixel sparkles
  const sparkCount = opts.compact ? 2 : Math.min(7, 2 + Math.floor(amount / 60));
  for (let s = 0; s < sparkCount; s++) {
    const sx = Math.max(3, Math.min(cols - 4, center - Math.floor(maxWidth * 0.48) + Math.floor(rand(s * 31 + 5) * maxWidth * 0.96)));
    const sy = Math.max(3, topY - 2 + Math.floor(rand(s * 41 + 11) * Math.max(5, floorY - topY)));
    const phase = (Math.sin(t * 3.5 + s * 1.9) + 1) / 2;
    if (phase > 0.35) {
      drawSparkle(ctx, sx, sy, s % 2 === 0 ? '#FFF6B8' : '#FFD447', px, phase > 0.72);
    }
  }
}

function drawRectPx(ctx, x, y, w, h, color, px) {
  ctx.fillStyle = color;
  ctx.fillRect(x * px, y * px, w * px, h * px);
}

function drawSparkle(ctx, x, y, color, px, big = false) {
  ctx.fillStyle = color;
  ctx.fillRect(x * px, y * px, px, px);
  if (big) {
    ctx.fillRect((x - 1) * px, y * px, px, px);
    ctx.fillRect((x + 1) * px, y * px, px, px);
    ctx.fillRect(x * px, (y - 1) * px, px, px);
    ctx.fillRect(x * px, (y + 1) * px, px, px);
  }
}
