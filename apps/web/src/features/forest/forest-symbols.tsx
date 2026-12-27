import { FAR_RIDGE } from '../home/landscape-paths.ts';
import { SIDE_PEAKS, TALL_PEAK } from '../home/mountain-paths.ts';
import {
  BIRCH_TREE,
  BUSH,
  FERN,
  GRASS_TUFT,
  PINE_SLIM,
  PINE_TALL,
  PINE_WIDE,
  ROUND_TREE,
  TRUNK,
  TRUNK_RIM,
} from './plant-paths.ts';
import { Workshop } from './workshop.tsx';

type LeafyProps = { id: string; tree: typeof ROUND_TREE };

const Leafy = ({ id, tree }: LeafyProps) => (
  <g id={id}>
    <path className="leaf-back" d={tree.back} />
    <path d={tree.wood} />
    <path className="leaf-front" d={tree.front} />
    <path className="leaf-lit" d={tree.lit} />
  </g>
);

/** Đèn lồng treo trên cọc uốn cong, gốc cọc ở (0, 0). */
const Lantern = () => (
  <g id="lantern">
    <path d="M-4 4C-3 -60 -4 -118 1 -150C5 -176 34 -178 37 -156L33 -154C30 -168 10 -167 7 -146C3 -112 4 -58 5 4Z" />
    <path d="M34 -158L36 -158L36 -146L34 -146ZM24 -136C26 -144 31 -147 35 -147C39 -147 44 -144 46 -136ZM23 -104H47L45 -98H25Z" />
    <path className="lamp-pane" d="M26 -135H44L46 -105H24Z" />
    <path
      className="lamp-flame"
      d="M35 -127C39 -120 40 -116 38 -111C37 -108 33 -108 32 -111C30 -116 32 -121 35 -127Z"
    />
    <path d="M25 -136H27L25 -104H23ZM43 -136H45L47 -104H45ZM34.3 -136H35.700V-126H34.300Z" />
  </g>
);

const Glows = () => (
  <>
    <radialGradient id="glow-warm-fill">
      <stop className="glow-warm-core" />
      <stop className="glow-warm-body" offset="0.35" />
      <stop className="glow-warm-edge" offset="1" />
    </radialGradient>
    <radialGradient id="glow-cool-fill">
      <stop className="glow-cool-core" />
      <stop className="glow-cool-body" offset="0.5" />
      <stop className="glow-cool-edge" offset="1" />
    </radialGradient>
    <radialGradient id="mist-fill">
      <stop className="mist-core" />
      <stop className="mist-edge" offset="1" />
    </radialGradient>
    <linearGradient id="trail-fade" x2="0" y2="1">
      <stop className="trail-far" />
      <stop className="trail-middle" offset="0.22" />
      <stop className="trail-close" offset="0.6" />
      <stop className="trail-close" offset="1" />
    </linearGradient>
    <circle id="mist" r="100" fill="url(#mist-fill)" />
    <circle id="glow-warm" r="100" fill="url(#glow-warm-fill)" />
    <circle id="glow-cool" r="100" fill="url(#glow-cool-fill)" />
  </>
);

/** Kho hình dùng chung. Mỗi hình chỉ có một bản trong trang, các cảnh gọi lại bằng `<use>`. */
export const ForestSymbols = () => (
  <svg width="0" height="0" className="absolute">
    <defs>
      <Glows />
      <path id="pine-tall" d={PINE_TALL} />
      <path id="pine-wide" d={PINE_WIDE} />
      <path id="pine-slim" d={PINE_SLIM} />
      <g id="trunk">
        <path d={TRUNK} />
        <path className="trunk-rim" d={TRUNK_RIM} />
      </g>
      <Leafy id="round-tree" tree={ROUND_TREE} />
      <Leafy id="birch" tree={BIRCH_TREE} />
      <path id="bush" d={BUSH} />
      <path id="fern" d={FERN} />
      <path id="grass" d={GRASS_TUFT} />
      <Lantern />
      <g id="mountains">
        <path className="peak-far" d={TALL_PEAK} />
        <path className="peak-close" d={SIDE_PEAKS} />
        <path d={FAR_RIDGE} />
      </g>
      <Workshop />
    </defs>
  </svg>
);
