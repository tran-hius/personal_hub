import { TREE } from './tree-paths.ts';

type FoliageProps = { paths: string[]; className: string };

/** Một lớp lá, lay cùng nhau khi có gió. */
const Foliage = ({ paths, className }: FoliageProps) => (
  <g className={`foliage ${className}`}>
    {paths.map((path) => (
      <path key={path.slice(0, 24)} d={path} />
    ))}
  </g>
);

/** Cây cổ thụ: lá phía sau, cành, thân, rồi các lớp lá phía trước. Khoảng hở giữa các chùm để lộ cành và trời. */
export const Tree = () => (
  <g className="tree">
    <g className="tree-canopy">
      <Foliage paths={TREE.farLeaves} className="foliage-far" />
    </g>
    <g className="tree-branches">
      {TREE.branches.map((path) => (
        <path key={path.slice(0, 24)} d={path} />
      ))}
    </g>
    <g className="tree-trunk">
      <path d={TREE.trunk} />
      <path className="tree-bark" d={TREE.bark} />
    </g>
    <g className="tree-canopy">
      <Foliage paths={TREE.middleLeaves} className="foliage-middle" />
      <Foliage paths={TREE.nearLeaves} className="foliage-near" />
      <Foliage paths={TREE.litLeaves} className="foliage-lit" />
      <Foliage paths={TREE.tufts} className="foliage-near" />
    </g>
  </g>
);
