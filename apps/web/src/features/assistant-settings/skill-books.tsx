import type { WriterSkill } from '@personal-hub/shared';

/** Kệ sách trong `desk-back.svg`: mặt kệ ở y 150, sách nằm trong khoảng x này. */
const SHELF = { left: 776, right: 992, top: 150 };
const COLORS = ['#a13d31', '#235072', '#1d5a4c', '#a9772f', '#6b4532', '#22395a', '#8b2f26'];
const WIDEST = 19;
const GAP = 2;

/** Cùng một kỹ năng thì cuốn sách luôn cao như nhau. */
const hashOf = (text: string) =>
  [...text].reduce((hash, letter) => (hash * 31 + (letter.codePointAt(0) ?? 0)) % 9973, 7);

type BookProps = { skill: WriterSkill; color: string | undefined; x: number; width: number };

function Book({ skill, color, x, width }: BookProps) {
  const hash = hashOf(skill.id);
  const height = 62 + (hash % 5) * 7;
  const top = SHELF.top - height;
  const corner = Math.min(3, width / 3);
  return (
    <g className="skill-book" data-on={skill.isEnabled}>
      <path
        fill={color}
        d={`M${x} ${SHELF.top}V${top + corner}Q${x} ${top} ${x + corner} ${top}H${x + width - corner}Q${x + width} ${top} ${x + width} ${top + corner}V${SHELF.top}Z`}
      />
      <path
        fill="#e8b659"
        d={`M${x} ${top + 12}h${width}v3h${-width}ZM${x} ${SHELF.top - 14}h${width}v3h${-width}Z`}
      />
      <path
        fill="#fff"
        opacity=".16"
        d={`M${x + width - corner} ${top + 1}h${corner / 2}V${SHELF.top}h${-corner / 2}Z`}
      />
    </g>
  );
}

/** Sách của cùng một plugin thì cùng màu bìa, như một bộ. */
function colorOf({ plugin }: WriterSkill, index: number) {
  return COLORS[(plugin === null ? index : hashOf(plugin)) % COLORS.length];
}

/** Mỗi kỹ năng là một cuốn sách trên kệ. Kỹ năng đang tắt thì cuốn sách mờ đi. */
export function SkillBooks({ skills }: { skills: WriterSkill[] }) {
  const room = SHELF.right - SHELF.left;
  const step = Math.min(WIDEST + GAP, room / Math.max(1, skills.length));
  const gap = Math.min(GAP, step / 4);
  return skills.map((skill, index) => (
    <Book
      key={skill.id}
      skill={skill}
      color={colorOf(skill, index)}
      x={SHELF.left + index * step}
      width={step - gap}
    />
  ));
}
