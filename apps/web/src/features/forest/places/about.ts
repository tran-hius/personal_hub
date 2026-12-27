import * as GROUND from '../ground-paths.ts';
import { glow, put, type Scene } from '../scene-kit.ts';

/** Khoảng trống đọc sách: cây đứng thành vòng, giữa để thoáng cho cậu bé. */
export const ABOUT: Scene = {
  name: 'about',
  layers: [
    {
      depth: 'far',
      anchor: 'center',
      items: [
        glow('glow-cool', [800, 600], { size: 4.4, stretch: 1.9 }),
        ...put('haze', 'pine-slim', [
          [330, 660, 0.56],
          [420, 668, 0.44],
          [510, 676, 0.34],
          [1090, 676, 0.36],
          [1180, 668, 0.46],
          [1270, 660, 0.58],
        ]),
        { path: GROUND.CLEARING_GROUND_BACK, tone: 'far' },
      ],
    },
    {
      depth: 'middle',
      anchor: 'left',
      items: [
        ...put('middle', 'pine-tall', [[250, 790, 0.86]]),
        ...put('middle', 'pine-wide', [[70, 800, 1.1, -1]]),
      ],
    },
    {
      depth: 'middle',
      anchor: 'right',
      items: [
        ...put('middle', 'pine-tall', [[1360, 790, 0.9, -1]]),
        ...put('middle', 'pine-wide', [[1540, 800, 1.1]]),
      ],
    },
    { depth: 'middle', anchor: 'center', items: [{ path: GROUND.CLEARING_GROUND, tone: 'near' }] },
    {
      depth: 'near',
      anchor: 'left',
      items: [
        ...put('near', 'pine-wide', [[-30, 930, 1.3]]),
        ...put('near', 'fern', [
          [120, 906, 1.3],
          [215, 914, 0.9],
        ]),
      ],
    },
    {
      depth: 'near',
      anchor: 'right',
      items: [
        ...put('near', 'pine-wide', [[1640, 930, 1.35, -1]]),
        ...put('near', 'bush', [[1490, 908, 1.4]]),
      ],
    },
  ],
  fireflies: [
    [16, 70, 4.6],
    [84, 64, 5.3],
    [79, 80, 3.8],
  ],
};
