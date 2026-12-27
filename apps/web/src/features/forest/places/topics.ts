import * as GROUND from '../ground-paths.ts';
import { glow, put, type Scene } from '../scene-kit.ts';

/** Lùm cây thì thầm: ba nhóm cây khác nhau trên khoảng rừng thưa. */
export const TOPICS: Scene = {
  name: 'topics',
  layers: [
    {
      depth: 'far',
      anchor: 'right',
      items: [
        glow('glow-cool', [1080, 540], { size: 5, stretch: 1.7 }),
        ...put('haze', 'round-tree', [
          [640, 670, 1.3],
          [860, 650, 1.1],
          [1230, 656, 1.2],
        ]),
        ...put('haze', 'pine-slim', [
          [540, 670, 0.4],
          [1590, 636, 0.5],
          [1650, 640, 0.42],
        ]),
        { path: GROUND.GROVE_GROUND_BACK, tone: 'far' },
      ],
    },
    {
      depth: 'middle',
      anchor: 'right',
      items: [
        { path: GROUND.GROVE_GROUND, tone: 'middle' },
        ...put('middle', 'birch', [
          [706, 790, 1.9],
          [768, 800, 2.2, -1],
          [828, 786, 1.7],
        ]),
        ...put('near', 'round-tree', [
          [1010, 796, 2.5],
          [1140, 780, 1.9, -1],
        ]),
        ...put('near', 'pine-tall', [
          [1330, 790, 0.72],
          [1420, 806, 0.92],
          [1520, 790, 0.68],
        ]),
        glow('glow-cool', [1240, 800], { size: 1.2, stretch: 4 }),
        ...put('near', 'grass', [
          [900, 806, 1],
          [1230, 800, 0.9],
          [1290, 812, 1.2],
        ]),
      ],
    },
    {
      depth: 'near',
      anchor: 'left',
      items: [
        ...put('near', 'birch', [
          [-10, 910, 4.2],
          [96, 916, 3.2, -1],
        ]),
        ...put('near', 'bush', [[40, 908, 1.5]]),
      ],
    },
    {
      depth: 'near',
      anchor: 'right',
      items: [
        ...put('near', 'fern', [
          [1560, 908, 1.4],
          [1470, 914, 1],
        ]),
      ],
    },
  ],
  fireflies: [
    [66, 66, 4.8],
    [78, 78, 3.9],
    [91, 60, 5.4],
  ],
};
