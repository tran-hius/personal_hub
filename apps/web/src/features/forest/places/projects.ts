import * as GROUND from '../ground-paths.ts';
import { glow, put, type Scene } from '../scene-kit.ts';

/** Xưởng nhỏ trong rừng: bàn gỗ, sổ phác thảo, bản đồ, ống nhòm. */
export const PROJECTS: Scene = {
  name: 'projects',
  hasLamps: true,
  layers: [
    {
      depth: 'far',
      anchor: 'right',
      items: [
        glow('glow-cool', [1240, 600], { size: 4.4, stretch: 1.6 }),
        ...put('haze', 'mountains', [[-60, 330, 1.05]]),
        ...put('far', 'pine-slim', [
          [840, 760, 0.62],
          [930, 756, 0.5],
          [1090, 750, 0.72],
          [1550, 760, 0.8],
        ]),
        ...put('far', 'round-tree', [[1010, 764, 1.7]]),
      ],
    },
    {
      depth: 'middle',
      anchor: 'right',
      items: [
        ...put('middle', 'pine-tall', [
          [1170, 768, 0.92],
          [1530, 772, 1],
        ]),
        { path: GROUND.WORKSHOP_GROUND, tone: 'near' },
        glow('glow-warm', [1290, 800], { size: 1.2, stretch: 3 }),
        ...put('near', 'workshop', [[1270, 800, 0.88]]),
        ...put('near', 'grass', [
          [1070, 806, 1],
          [1560, 812, 1.1],
        ]),
      ],
    },
    {
      depth: 'near',
      anchor: 'left',
      items: [
        ...put('near', 'pine-wide', [[-20, 930, 1.25, -1]]),
        ...put('near', 'pine-slim', [[96, 920, 0.8]]),
        ...put('near', 'fern', [
          [150, 906, 1.2],
          [250, 912, 0.9],
        ]),
      ],
    },
  ],
  fireflies: [
    [70, 72, 4.1],
    [97, 62, 5.2],
  ],
};
