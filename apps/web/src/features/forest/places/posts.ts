import * as GROUND from '../ground-paths.ts';
import { glow, put, type Scene } from '../scene-kit.ts';

/** Lối đèn lồng: đường mòn uốn lượn, đèn nhỏ dần về phía xa. */
export const POSTS: Scene = {
  name: 'posts',
  hasLamps: true,
  layers: [
    {
      depth: 'far',
      anchor: 'right',
      items: [
        glow('glow-cool', [1150, 600], { size: 4.2, stretch: 1.7 }),
        ...put('haze', 'pine-slim', [
          [700, 660, 0.42],
          [800, 650, 0.5],
          [905, 636, 0.4],
          [985, 624, 0.52],
          [1065, 616, 0.36],
          [1260, 616, 0.4],
          [1340, 626, 0.56],
          [1430, 636, 0.44],
          [1540, 650, 0.58],
        ]),
        { path: GROUND.PATH_GROUND_BACK, tone: 'far' },
      ],
    },
    {
      depth: 'middle',
      anchor: 'right',
      items: [
        ...put('far', 'pine-tall', [
          [860, 716, 0.62],
          [960, 690, 0.5],
          [1330, 664, 0.6, -1],
        ]),
        { path: GROUND.PATH_GROUND, tone: 'middle' },
        { path: GROUND.LANTERN_TRAIL, tone: 'trail' },
        glow('glow-warm', [1149, 604], { size: 0.5 }),
        ...put('near', 'lantern', [[1140, 640, 0.3]]),
        glow('glow-warm', [1066, 622], { size: 0.9 }),
        glow('glow-warm', [1080, 696], { size: 0.7, stretch: 2 }),
        ...put('near', 'lantern', [[1045, 696, 0.6]]),
        glow('glow-warm', [1387, 672], { size: 1.6 }),
        glow('glow-warm', [1350, 792], { size: 1.1, stretch: 2.4 }),
        ...put('near', 'pine-wide', [[1556, 790, 0.92]]),
        ...put('near', 'lantern', [[1352, 792, 1]]),
        ...put('near', 'grass', [
          [1322, 798, 0.9],
          [1010, 706, 0.6],
          [1230, 690, 0.5],
        ]),
      ],
    },
    {
      depth: 'near',
      anchor: 'right',
      items: [
        ...put('near', 'fern', [
          [1500, 902, 1.4],
          [1420, 910, 1],
        ]),
      ],
    },
    {
      depth: 'near',
      anchor: 'left',
      items: [
        ...put('near', 'pine-tall', [[-40, 910, 1.15]]),
        ...put('near', 'bush', [[90, 905, 1.6]]),
        ...put('near', 'fern', [[210, 908, 1.1]]),
      ],
    },
  ],
  fireflies: [
    [72, 62, 4.3],
    [88, 54, 5.6],
    [64, 74, 3.7],
    [94, 70, 4.9],
  ],
};
