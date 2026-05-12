// Test stamps
// Arbor: tree, river, silence, moon, wind
// Noctis: star, rain, shadow, echo
// Chroma: 빨강, 파랑, 노랑
export const stamps = [
  {
    id: 'stamp-001',
    x: 1800,
    y: 1200,
    clue: '뿌리는 깊고, 가지는 하늘을 향한다.',
    hash: 'dc9c5edb8b2d479e697b4b0b8ab874f32b325138598ce9e7b759eb8292110622',
  },
  {
    id: 'stamp-002',
    x: 2200,
    y: 1500,
    clue: '산에서 시작해 바다에서 끝난다. 멈춘 적이 없다.',
    hash: '5f5a8ed8f139be6df7cf8f4a91d3e4649961a98c82fd521c18d6f292b031a319',
  },
  {
    id: 'stamp-003',
    x: 1500,
    y: 1800,
    clue: '소리가 사라진 뒤에야 비로소 들린다.',
    hash: 'e6c18fdbe59783dfefef3595cd288bcb7ce912d36854b5e8faaef31235d9031b',
  },
  {
    id: 'stamp-004',
    x: 2500,
    y: 1100,
    clue: '해가 지면 나타나고, 해가 뜨면 사라진다.',
    hash: '9e78b43ea00edcac8299e0cc8df7f6f913078171335f733a21d5d911b6999132',
  },
  {
    id: 'stamp-005',
    x: 2000,
    y: 1900,
    clue: '보이지 않지만, 나뭇잎이 흔들리면 그것이 있다는 증거.',
    hash: '9b58e68145a79ca0e19957f3e5c88fd92ff2e28a7bd09ed30ee365fc4f9aafe0',
  },
  {
    id: 'stamp-006',
    x: 600,
    y: 500,
    clue: '밤하늘에 수없이 많으나, 하나를 가리키면 소원을 들어준다고 한다.',
    hash: '525eca1d5089dbdcbb6700d910c5e0bc23fbaa23ee026c0e224c2b45490e5f29',
  },
  {
    id: 'stamp-007',
    x: 900,
    y: 300,
    clue: '하늘에서 내려와 땅에 닿으면 사라진다.',
    hash: '319b44c570a417ff3444896cd4aa77f052b6781773fc2f9aa1f1180ac745005c',
  },
  {
    id: 'stamp-008',
    x: 400,
    y: 800,
    clue: '빛이 있어야만 태어나지만, 빛 자체는 아니다.',
    hash: '0bb09d80600eec3eb9d7793a6f859bedde2a2d83899b70bd78e961ed674b32f4',
  },
  {
    id: 'stamp-009',
    x: 1100,
    y: 700,
    clue: '말하면 되돌아온다. 하지만 똑같지는 않다.',
    hash: '092c79e8f80e559e404bcf660c48f3522b67aba9ff1484b0367e1a4ddef7431d',
  },
  {
    id: 'stamp-010',
    x: 1600,
    y: 400,
    clue: '이것은 무슨 색일까요?',
    image: import.meta.env.BASE_URL + 'hints/stamp-010.svg',
    hash: '91515f9862243a0c4e9f5b593515dbb3fedce3f8347814e73795cce98d70b9f7',
  },
  {
    id: 'stamp-011',
    x: 1900,
    y: 550,
    clue: '이것은 무슨 색일까요?',
    image: import.meta.env.BASE_URL + 'hints/stamp-011.svg',
    hash: '5751d675c232e47a836a3625e9701b742a81735f269223f7f910f5e35a46446c',
  },
  {
    id: 'stamp-012',
    x: 2200,
    y: 350,
    clue: '이것은 무슨 색일까요?',
    image: import.meta.env.BASE_URL + 'hints/stamp-012.svg',
    hash: 'abfa58fa6970af91e0a0350c37c888370d88e9e136bb4d567c67cfc497a767ae',
  },
];

// Constellation definitions
export const constellations = [
  {
    id: 'const-001',
    name: 'Arbor',
    stamps: [0, 1, 2, 3, 4],
    lines: [[0, 1], [1, 4], [4, 2], [2, 0], [1, 3]],
    art: 'M2000,1100 C1920,1150 1850,1250 1800,1300 C1750,1350 1700,1400 1680,1480 C1650,1560 1620,1650 1600,1720 C1580,1790 1560,1850 1580,1900 L1950,1900 L1950,1750 C1960,1700 1980,1600 2000,1500 C2020,1600 2040,1700 2050,1750 L2050,1900 L2420,1900 C2440,1850 2420,1790 2400,1720 C2380,1650 2350,1560 2320,1480 C2300,1400 2250,1350 2200,1300 C2150,1250 2080,1150 2000,1100 Z',
  },
  {
    id: 'const-002',
    name: 'Noctis',
    stamps: [5, 6, 7, 8],
    lines: [[5, 6], [6, 8], [8, 7], [7, 5]],
    art: 'M750,300 C820,350 900,420 900,500 C900,580 850,650 800,700 C750,750 650,780 550,750 C450,720 400,650 400,580 C400,500 450,420 520,380 C590,340 680,300 750,300 Z M750,400 C720,430 680,470 680,520 C680,570 720,600 750,620 C780,600 820,570 820,520 C820,470 780,430 750,400 Z',
  },
  {
    id: 'const-003',
    name: 'Chroma',
    stamps: [9, 10, 11],
    lines: [[9, 10], [10, 11], [11, 9]],
    art: 'M1600,400 C1650,350 1750,320 1900,350 C1950,360 2050,380 2100,400 C2150,420 2200,380 2200,350 L2200,350 C2180,400 2150,450 2100,480 C2000,530 1900,550 1800,520 C1700,490 1620,450 1600,400 Z',
  },
];

export function getConstellationBBox(c, padding = 100) {
  const xs = c.stamps.map(i => stamps[i].x);
  const ys = c.stamps.map(i => stamps[i].y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  let bw = (Math.max(...xs) - Math.min(...xs)) + padding * 2;
  let bh = (Math.max(...ys) - Math.min(...ys)) + padding * 2;
  const ratio = 4 / 3;
  if (bw / bh > ratio) {
    bh = bw / ratio;
  } else {
    bw = bh * ratio;
  }
  const radius = Math.sqrt((bw / 2) ** 2 + (bh / 2) ** 2);
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy, radius };
}

