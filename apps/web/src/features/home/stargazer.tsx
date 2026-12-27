import { Scarf } from './scarf.tsx';
import { GRASS } from './tree-paths.ts';
import { Tree } from './tree.tsx';

/** Ngồi tựa gốc cây, co gối, ngước nhìn lên trời. Hai nét sáng mảnh tách dáng người khỏi nền tối. */
const Boy = () => (
  <g className="boy-silhouette">
    <path d="M1150 121C1152 108 1158 98 1164 90C1167 83 1173 78 1180 78C1188 79 1193 86 1195 96C1197 106 1197 115 1198 122Z" />
    <path className="boy-limb" strokeWidth="9.5" d="M1172 116L1146 97L1138 117L1130 119" />
    <path className="boy-limb" strokeWidth="9" d="M1174 117L1155 103L1150 118L1142 120" />
    <path className="boy-limb" strokeWidth="5.4" d="M1174 88L1164 102L1149 97" />
    <path d="M1173 82L1174 68L1185 68L1187 82Z" />
    <g transform="rotate(26 1180 64)">
      <path d="M1169 65L1166.4 67.8L1169 68.8C1169 72 1171 75.4 1175 75.4C1182 76 1189 72 1190 65C1191 57 1186 52 1179.6 52C1173 52 1169 57 1169 65Z" />
      <path d="M1168.6 60C1168 53 1174 48.6 1180 49L1183 46.6L1184 49.6L1188.6 48.8L1188.4 52.4L1192.6 54L1190.8 57L1193.6 61L1190.8 63L1191.8 68L1187 71L1184 62L1177 58Z" />
    </g>
    <path
      className="boy-rim"
      d="M1156 101C1160.5 98 1163 93.5 1165 90.4C1162.4 95.6 1160.4 99.6 1156 101ZM1143.4 95.6C1141.4 100.4 1138.4 107.4 1135.4 114.6C1136.6 107.6 1139.6 99.6 1143.4 95.6Z"
    />
  </g>
);

/** Cậu bé ngắm sao bên gốc cây. Khung vẽ là một góc của lớp đồi gần, để chỉ vẽ lại đúng góc đó khi có gió. */
export const Stargazer = ({ isWindy }: { isWindy: boolean }) => (
  <div className="ridge ridge-near stargazer">
    <svg viewBox="1080 -100 270 235">
      <g className="tree-size">
        <Tree />
      </g>
      <Boy />
      <Scarf isWindy={isWindy} />
      <g className="environment">
        <path d={GRASS} />
      </g>
    </svg>
  </div>
);
