import * as GROUND from '../ground-paths.ts';
import { glow, put, treeLine, type Scene, type SceneLayer } from '../scene-kit.ts';

/** Chân trời: núi, rồi hai hàng thông gần như tan vào sương. */
const HORIZON: SceneLayer = {
  depth: 'far',
  anchor: 'right',
  items: [
    glow('glow-cool', [1180, 560], { size: 4.8, stretch: 1.6 }),
    ...put('haze', 'mountains', [[-120, 236, 1.12]]),
    ...treeLine('mist', ['pine-slim', 'pine-tall'], {
      from: -20,
      to: 1640,
      count: 24,
      y: 668,
      size: 0.4,
      seed: 11,
    }),
    ...treeLine('haze', ['pine-slim', 'pine-tall', 'pine-slim'], {
      from: -30,
      to: 1070,
      count: 13,
      y: 690,
      size: 0.6,
      seed: 7,
    }),
    ...treeLine('haze', ['pine-tall', 'pine-slim'], {
      from: 1290,
      to: 1650,
      count: 6,
      y: 690,
      size: 0.66,
      seed: 29,
    }),
    { path: GROUND.DEEP_GROUND_BACK, tone: 'haze' },
  ],
};

/** Giữa rừng: thân cây cao quá khung, lối mòn chui vào màn sương. */
const DEPTHS: SceneLayer = {
  depth: 'middle',
  anchor: 'right',
  items: [
    ...put('far', 'trunk', [
      [250, 730, 0.9, 0.42],
      [560, 726, 0.84, -0.36],
      [900, 724, 0.92, 0.44],
      [1010, 712, 0.84, -0.32],
      [1330, 712, 0.86, 0.36],
      [1452, 722, 0.94, -0.46],
    ]),
    glow('mist', [800, 690], { size: 0.8, stretch: 11 }),
    { path: GROUND.DEEP_GROUND_MIDDLE, tone: 'far' },
    ...treeLine('far', ['pine-tall', 'pine-slim', 'pine-wide'], {
      from: 20,
      to: 1010,
      count: 10,
      y: 742,
      size: 0.72,
      seed: 41,
    }),
    ...treeLine('far', ['pine-slim', 'pine-tall'], {
      from: 1340,
      to: 1640,
      count: 5,
      y: 742,
      size: 0.78,
      seed: 5,
    }),
    { path: GROUND.DEEP_GROUND, tone: 'middle' },
    { path: GROUND.DEEP_TRAIL, tone: 'trail' },
    glow('mist', [1180, 664], { size: 0.42, stretch: 8 }),
    glow('mist', [1150, 712], { size: 0.3, stretch: 9 }),
    glow('glow-warm', [1214, 652], { size: 0.5 }),
    ...put('near', 'lantern', [[1206, 678, 0.2]]),
  ],
};

/** Hàng cây gần lối mòn, đủ tối để thấy lớp sương phía sau. */
const TRAILSIDE: SceneLayer = {
  depth: 'middle',
  anchor: 'right',
  items: [
    ...treeLine('middle', ['pine-tall', 'pine-wide'], {
      from: 60,
      to: 880,
      count: 7,
      y: 806,
      size: 0.66,
      seed: 17,
    }),
    ...put('near', 'pine-tall', [
      [936, 816, 0.8],
      [1452, 822, 0.92, -1],
    ]),
    ...put('near', 'pine-slim', [
      [852, 826, 0.62],
      [1384, 808, 0.56],
    ]),
    ...put('near', 'pine-wide', [[1536, 830, 0.86]]),
    ...put('near', 'fern', [
      [1000, 842, 0.8],
      [1400, 838, 0.8],
      [890, 850, 0.7],
    ]),
    ...put('near', 'grass', [
      [1050, 838, 0.7],
      [1348, 822, 0.8],
    ]),
  ],
};

const RIGHT_EDGE: SceneLayer = {
  depth: 'near',
  anchor: 'right',
  items: [
    ...put('near', 'trunk', [[1570, 914, 1.1, -1]]),
    ...put('near', 'fern', [
      [1510, 912, 1.5],
      [1420, 916, 1],
    ]),
    ...put('near', 'bush', [[1610, 912, 1.4]]),
  ],
};

const LEFT_EDGE: SceneLayer = {
  depth: 'near',
  anchor: 'left',
  items: [
    ...put('near', 'trunk', [[96, 914, 1.05]]),
    ...put('near', 'pine-tall', [[-40, 930, 1]]),
    ...put('near', 'pine-wide', [[262, 936, 0.74]]),
    ...put('near', 'bush', [[70, 908, 1.4]]),
    ...put('near', 'fern', [[356, 914, 1]]),
  ],
};

/** Rừng sâu: nhiều lớp cây chìm dần trong sương, núi mờ, lối đi khuất vào xa. */
export const SERIES: Scene = {
  name: 'series',
  layers: [HORIZON, DEPTHS, TRAILSIDE, RIGHT_EDGE, LEFT_EDGE],
  fireflies: [
    [76, 78, 5.1],
    [81, 70, 4.4],
    [69, 84, 3.8],
    [92, 78, 5.7],
    [62, 70, 4.9],
    [72, 68, 4.1],
    [87, 88, 3.6],
    [47, 80, 5.3],
    [30, 74, 4.6],
  ],
};
