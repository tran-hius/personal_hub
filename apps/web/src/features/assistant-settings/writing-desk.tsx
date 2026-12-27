import type { AssistantSettings } from '@personal-hub/shared';
import { plural } from '../../components/plural.ts';
import '../../styles/writing-desk.css';
import back from './desk-back.svg';
import front from './desk-front.svg';
import glow from './desk-glow.svg';
import light from './desk-light.svg';
import { SkillBooks } from './skill-books.tsx';

const Layer = ({ src, name }: { src: string; name: string }) => (
  <img src={src} alt="" width={1200} height={320} className={`desk-layer desk-${name}`} />
);

function statusOf({ service, accounts, skills }: AssistantSettings): string {
  const { keySource, model } = accounts[service];
  if (keySource === null) return 'Add a key to turn the lamp on.';
  const count = skills.filter(({ isEnabled }) => isEnabled).length;
  const books = count === 0 ? '' : `, with ${plural(count, 'skill')} on the shelf`;
  return `Ready to write with ${model}${books}.`;
}

/**
 * Đầu trang: bàn viết của trợ lý. Đèn sáng khi đã có khóa, và mỗi kỹ năng là một cuốn sách trên kệ,
 * nên nhìn cảnh là biết trợ lý đang có gì. Chữ bên cạnh nói lại đúng điều đó.
 */
export const WritingDesk = ({ settings }: { settings: AssistantSettings }) => (
  <header
    className="writing-desk"
    data-lit={settings.accounts[settings.service].keySource !== null}
  >
    <div aria-hidden="true">
      <Layer src={back} name="back" />
      <Layer src={glow} name="glow" />
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMaxYMid slice"
        className="desk-layer desk-books"
      >
        <SkillBooks skills={settings.skills} />
      </svg>
      <Layer src={front} name="front" />
      <Layer src={light} name="light" />
    </div>
    <div className="desk-words">
      <h1 className="text-3xl sm:text-4xl">AI writer</h1>
      <p role="status">{statusOf(settings)}</p>
    </div>
  </header>
);
